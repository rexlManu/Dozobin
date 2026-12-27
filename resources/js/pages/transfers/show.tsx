import { router, usePage } from '@inertiajs/react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { AppProviders } from '@/components/app-providers';
import { AppShell } from '@/components/app-shell';
import { useConfirm } from '@/components/confirm-dialog';
import { DOZO_COLORS, Dozo } from '@/components/dozo';
import { StateNote } from '@/components/state-note';
import { Compose } from '@/components/transfer/compose';
import { AccessCode, DevicePanel } from '@/components/transfer/device-panel';
import { ItemPreview, ItemRow } from '@/components/transfer/item-row';
import { Button } from '@/components/ui/button';
import { useNow } from '@/hooks/use-now';
import { useOrigin } from '@/hooks/use-origin';
import type { LiveStatus } from '@/hooks/use-transfer-live';
import { useTransferLive } from '@/hooks/use-transfer-live';
import { firstApiError, requestJson } from '@/lib/api';
import { downloadSource, downloadText } from '@/lib/download';
import { HOUR } from '@/lib/format';
import { Link } from '@/lib/navigation';
import { isTransferExpired, transferExpiresAt } from '@/lib/transfer-state';
import type { Participant, TransferItem, TransferSession } from '@/lib/types';
import { cn } from '@/lib/utils';
import type { SharedPageProps } from '@/types';

/** The word and color for each state of the connection. */
const LIVE_STATE: Record<LiveStatus, { label: string; tone: string }> = {
    live: { label: 'Live', tone: 'text-mint' },
    connecting: { label: 'Connecting…', tone: 'text-lamp' },
    // Matches the fallback poll in useTransferLive.
    offline: {
        label: 'Updates every 10 seconds',
        tone: 'text-muted-foreground',
    },
};

function TransferSessionRoute({
    transfer,
    realtime,
}: {
    transfer: TransferSession;
    realtime: string | null;
}) {
    const now = useNow(30_000);
    const windowMs =
        usePage<SharedPageProps>().props.config.transferWindowHours * HOUR;
    const { confirm, dialog } = useConfirm();
    const expired = isTransferExpired(transfer, windowMs, now);
    const { status, online } = useTransferLive(
        transfer.code,
        realtime,
        !expired,
    );
    const [preview, setPreview] = useState<TransferItem | null>(null);
    const [sending, setSending] = useState(0);
    // Items on screen at first render stay still; anything that arrives later fades in once.
    const [initialIds] = useState(
        () => new Set(transfer.items.map((item) => item.id)),
    );
    const code = transfer.code;
    // The QR needs the absolute URL, which only the browser knows.
    const origin = useOrigin('');

    const refresh = () => router.reload({ only: ['transfer'] });

    const addFiles = useCallback(
        async (files: File[]) => {
            if (files.length === 0) {
                return;
            }

            setSending((count) => count + files.length);

            try {
                await Promise.all(
                    files.map((file) => {
                        const body = new FormData();
                        body.append('file', file);

                        return requestJson(`/transfers/${code}/items`, {
                            method: 'POST',
                            body,
                        });
                    }),
                );
            } catch (error) {
                toast(firstApiError(error));
            } finally {
                setSending((count) => count - files.length);
                router.reload({ only: ['transfer'] });
            }
        },
        [code],
    );

    // Files dropped anywhere on the page, and screenshots pasted, become items.
    useEffect(() => {
        const over = (event: DragEvent) => event.preventDefault();
        const drop = (event: DragEvent) => {
            event.preventDefault();
            void addFiles(Array.from(event.dataTransfer?.files ?? []));
        };
        const paste = (event: ClipboardEvent) => {
            const target = event.target as HTMLElement | null;

            if (
                target &&
                (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT')
            ) {
                return;
            }

            const images = Array.from(event.clipboardData?.files ?? []).filter(
                (file) => file.type.startsWith('image/'),
            );

            if (images.length === 0) {
                return;
            }

            event.preventDefault();
            const stamp = new Date()
                .toISOString()
                .replace(/[:.]/g, '-')
                .slice(0, 19);
            void addFiles(
                images.map(
                    (file) =>
                        new File([file], `screenshot-${stamp}.png`, {
                            type: file.type,
                        }),
                ),
            );
        };
        window.addEventListener('dragover', over);
        window.addEventListener('drop', drop);
        window.addEventListener('paste', paste);

        return () => {
            window.removeEventListener('dragover', over);
            window.removeEventListener('drop', drop);
            window.removeEventListener('paste', paste);
        };
    }, [addFiles]);

    if (expired) {
        return (
            <AppShell scene>
                <StateNote mood="sleep" title="This session tidied itself up">
                    <p className="text-muted-foreground">
                        Nothing happened in it for {windowMs / HOUR} hours, so
                        every item was deleted. The code{' '}
                        <AccessCode code={code} className="text-foreground" />{' '}
                        no longer works.
                    </p>
                    <Button asChild className="mt-1">
                        <Link to="/transfer">Start a new session</Link>
                    </Button>
                </StateNote>
            </AppShell>
        );
    }

    if (transfer.leftLocally) {
        return (
            <AppShell scene>
                <StateNote mood="sleep" title="You left on this device">
                    <p className="text-muted-foreground">
                        The other devices can keep going. Leaving never ends a
                        session.
                    </p>
                    <div className="mt-1 flex flex-wrap justify-center gap-2">
                        <Button
                            onClick={() => router.visit(`/transfer/${code}`)}
                        >
                            Rejoin {code}
                        </Button>
                        <Button variant="outline" asChild>
                            <Link to="/transfer">Back to Transfer</Link>
                        </Button>
                    </div>
                </StateNote>
            </AppShell>
        );
    }

    const joinUrl = `${origin}/transfer/${code}`;
    const colorOf = (id: string) =>
        DOZO_COLORS[
            Math.max(
                0,
                transfer.participants.findIndex(
                    (participant) => participant.id === id,
                ),
            ) % DOZO_COLORS.length
        ];
    // Presence is only known while live; the device in your hand is always here.
    const isOnline = (participant: Participant) =>
        participant.self || (status === 'live' && online.has(participant.id));
    const participants = transfer.participants.filter(
        (participant) => !participant.left,
    );
    const items = [...transfer.items].sort((a, b) => b.addedAt - a.addedAt);

    const leave = async () => {
        const ok = await confirm({
            title: 'Leave on this device?',
            description:
                'The session keeps running for the other devices. You can rejoin with the same code.',
            confirmLabel: 'Leave',
            cancelLabel: 'Stay',
            tone: 'neutral',
        });

        if (ok) {
            router.delete(`/transfers/${code}/leave`);
        }
    };

    const remove = async (item: TransferItem) => {
        const ok = await confirm({
            title: 'Delete for every device?',
            description: `${item.kind === 'text' ? 'This text' : item.name} disappears from all devices in this session.`,
            confirmLabel: 'Delete',
        });

        if (!ok) {
            return;
        }

        try {
            await requestJson(`/transfers/${code}/items/${item.id}`, {
                method: 'DELETE',
            });
        } catch (error) {
            toast(firstApiError(error));
        }

        refresh();
    };

    const download = (item: TransferItem) => {
        if (item.kind === 'text' && item.body !== undefined) {
            downloadText(item.body, `${item.id}.txt`);
        } else {
            void downloadSource(item.demoSrc, item.name);
        }

        void requestJson(`/transfers/${code}/touch`, {
            method: 'POST',
            body: JSON.stringify({ note: `downloaded ${item.name}` }),
        });
    };

    const sendText = async (body: string) => {
        try {
            await requestJson(`/transfers/${code}/items`, {
                method: 'POST',
                body: JSON.stringify({ body }),
            });
        } catch (error) {
            toast(firstApiError(error));

            return false;
        }

        refresh();

        return true;
    };

    const live = LIVE_STATE[status];

    return (
        <AppShell
            head={
                <div className="flex flex-col gap-x-5 gap-y-1 sm:flex-row sm:items-baseline">
                    <h1 className="page-title">Transfer Session</h1>
                    <p className="flex items-baseline gap-3 text-[13px] text-muted-foreground">
                        <span
                            role="status"
                            className={cn('font-bold', live.tone)}
                        >
                            <span
                                aria-hidden
                                className="mr-1.5 inline-block size-2 rounded-full bg-current"
                            />
                            {live.label}
                        </span>
                        <AccessCode code={code} className="text-[14px]" />
                    </p>
                </div>
            }
        >
            {/*
              One panel that ends just above the window edge (or the phone's
              bottom nav), so the compose bar is always in reach. The fixed
              numbers are the header, the title block and that nav;
              `--banner` is the impersonation line in AppShell.
            */}
            <div className="rail">
                <div className="flex h-[calc(100dvh-15.25rem-var(--banner)-env(safe-area-inset-bottom))] min-h-[23rem] flex-col overflow-hidden rounded-xl border border-border bg-card md:grid md:h-[calc(100dvh-11.25rem-var(--banner))] md:grid-cols-[18rem_minmax(0,1fr)] md:grid-rows-[minmax(0,1fr)]">
                    <DevicePanel
                        participants={participants}
                        colorOf={colorOf}
                        isOnline={isOnline}
                        expiresAt={transferExpiresAt(transfer, windowMs)}
                        windowMs={windowMs}
                        now={now}
                        code={code}
                        joinUrl={joinUrl}
                        onLeave={leave}
                    />

                    <section
                        aria-label="Transfer Items"
                        className="flex min-h-0 min-w-0 flex-1 flex-col"
                    >
                        {/* Reversed, so the newest item sits at the end and the log stays scrolled to it. */}
                        <ul
                            aria-live="polite"
                            className="flex min-h-0 flex-1 scrollbar-slim flex-col-reverse divide-y divide-y-reverse divide-border overflow-auto"
                        >
                            {sending > 0 && (
                                <li className="px-4 py-3.5 text-[13px] font-bold text-lavender md:px-5">
                                    Sending {sending}{' '}
                                    {sending === 1 ? 'file' : 'files'}…
                                </li>
                            )}
                            {items.map((item) => {
                                const sender = transfer.participants.find(
                                    (participant) =>
                                        participant.id === item.addedBy,
                                );

                                return (
                                    <ItemRow
                                        key={item.id}
                                        item={item}
                                        sender={
                                            sender?.self
                                                ? 'You'
                                                : (sender?.label ??
                                                  'A device that left')
                                        }
                                        color={colorOf(item.addedBy)}
                                        fresh={!initialIds.has(item.id)}
                                        now={now}
                                        onPreview={() => setPreview(item)}
                                        onDownload={() => download(item)}
                                        onDelete={() => void remove(item)}
                                    />
                                );
                            })}
                            {items.length === 0 && sending === 0 && (
                                <li className="m-auto grid justify-items-center gap-2 px-6 py-4 text-center text-muted-foreground">
                                    <Dozo
                                        size={64}
                                        mood="calm"
                                        className="max-md:hidden"
                                    />
                                    <p className="max-w-[34ch] text-balance">
                                        Write something or attach a file. It
                                        shows up on every device in this
                                        session.
                                    </p>
                                </li>
                            )}
                        </ul>

                        <Compose
                            onSend={sendText}
                            onFiles={(files) => void addFiles(files)}
                        />
                    </section>
                </div>
            </div>

            <ItemPreview item={preview} onClose={() => setPreview(null)} />
            {dialog}
        </AppShell>
    );
}

export default function TransferSessionPage({
    transfer,
    realtime = null,
}: {
    transfer: TransferSession;
    realtime?: string | null;
}) {
    return (
        <AppProviders>
            <TransferSessionRoute transfer={transfer} realtime={realtime} />
        </AppProviders>
    );
}
