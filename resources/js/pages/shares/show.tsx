import { router } from '@inertiajs/react';
import {
    DownloadSimple,
    LockKeyOpen,
    ShieldCheck,
} from '@phosphor-icons/react';
import { AppProviders } from '@/components/app-providers';
import { AppShell } from '@/components/app-shell';
import { CopyButton } from '@/components/copy-button';
import { ExpiryLabel } from '@/components/expiry';
import { FilePreview } from '@/components/file-preview';
import { PasswordGate } from '@/components/password-gate';
import { ShareMetaRow } from '@/components/share-meta-row';
import { Button } from '@/components/ui/button';
import { Unavailable } from '@/components/unavailable';
import { useNow } from '@/hooks/use-now';
import { requestJson } from '@/lib/api';
import { mimeLabel, previewKind } from '@/lib/detect';
import { downloadSource } from '@/lib/download';
import { formatBytes, formatDateTime, shareUrl } from '@/lib/format';
import { isShareExpired } from '@/lib/share-state';
import type { FileShare, MalwareScanStatus } from '@/lib/types';

function ShareViewRoute({
    share,
    unlocked,
}: {
    share: FileShare;
    unlocked: boolean;
}) {
    const now = useNow(30_000);

    if (share.state === 'blocked') {
        return (
            <AppShell variant="public" scene>
                <Unavailable
                    reason="blocked"
                    detail={share.malwareScan?.detectionName ?? undefined}
                />
            </AppShell>
        );
    }

    if (isShareExpired(share, now)) {
        return (
            <AppShell variant="public" scene>
                <Unavailable reason="expired" expiredAt={share.expiresAt} />
            </AppShell>
        );
    }

    if (share.password && !unlocked) {
        return (
            <AppShell variant="public" scene>
                <PasswordGate
                    kind="file"
                    expiresAt={share.expiresAt}
                    onUnlock={async (password) => {
                        try {
                            await requestJson(`/shares/${share.id}/unlock`, {
                                method: 'POST',
                                body: JSON.stringify({ password }),
                            });
                            router.reload({ only: ['share', 'unlocked'] });

                            return true;
                        } catch {
                            return false;
                        }
                    }}
                />
            </AppShell>
        );
    }

    if (share.state === 'unavailable') {
        return (
            <AppShell variant="public" scene>
                <Unavailable reason="gone" detail={share.filename} />
            </AppShell>
        );
    }

    return <FileShareBody share={share} />;
}

export default function SharePage({
    share,
    unlocked,
}: {
    share: FileShare;
    unlocked: boolean;
}) {
    return (
        <AppProviders>
            <ShareViewRoute share={share} unlocked={unlocked} />
        </AppProviders>
    );
}

const SAFETY: Partial<
    Record<MalwareScanStatus, { label: string; tone: string }>
> = {
    clean: { label: 'No threat found', tone: 'text-mint' },
    pending: { label: 'Being checked now', tone: 'text-lavender' },
    failed: { label: 'Could not be scanned', tone: 'text-lamp' },
    skipped: { label: 'Not scanned', tone: 'text-muted-foreground' },
};

function FileShareBody({ share }: { share: FileShare }) {
    const source = share.objectUrl ?? share.demoSrc;
    const kind = source ? previewKind(share.mime, share.filename) : 'none';

    const preview = <FilePreview share={share} src={source} kind={kind} />;
    const actions = (
        <div className="grid gap-2">
            <Button
                size="lg"
                onClick={() => downloadSource(source, share.filename)}
            >
                <DownloadSimple weight="bold" /> Download
            </Button>
            <CopyButton value={shareUrl(share)} size="lg" />
        </div>
    );

    return (
        <AppShell
            variant="public"
            head={
                <h1
                    title={share.filename}
                    className="page-title line-clamp-5 [overflow-wrap:anywhere]"
                >
                    {share.filename}
                </h1>
            }
        >
            <div className="rail">
                {kind === 'none' || kind === 'audio' ? (
                    // Nothing tall to look at, so one panel holds everything.
                    <section className="max-w-[52rem] rounded-xl border border-border bg-card">
                        <div className="border-b border-border p-5 sm:p-6">
                            {preview}
                        </div>
                        <div className="grid gap-6 p-5 sm:grid-cols-[minmax(0,1fr)_15rem] sm:p-6">
                            <ShareFacts share={share} />
                            <div className="max-sm:order-first">{actions}</div>
                        </div>
                    </section>
                ) : (
                    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start lg:gap-6">
                        <div className="min-w-0 overflow-hidden rounded-xl border border-border bg-card">
                            {preview}
                        </div>
                        <section className="grid gap-5 rounded-xl border border-border bg-card p-5 lg:sticky lg:top-20">
                            {actions}
                            <ShareFacts share={share} />
                        </section>
                    </div>
                )}
            </div>
        </AppShell>
    );
}

function ShareFacts({ share }: { share: FileShare }) {
    const safety = share.malwareScan?.status
        ? SAFETY[share.malwareScan.status]
        : undefined;

    return (
        <dl className="grid content-start gap-2.5">
            <ShareMetaRow label="Size">{formatBytes(share.size)}</ShareMetaRow>
            <ShareMetaRow label="Type">
                {mimeLabel(share.mime, share.filename)}
            </ShareMetaRow>
            <ShareMetaRow label="Sent">
                {formatDateTime(share.createdAt)}
            </ShareMetaRow>
            <ShareMetaRow label="Expires">
                <ExpiryLabel expiresAt={share.expiresAt} prefix="" />
            </ShareMetaRow>
            {safety && (
                <ShareMetaRow label="Safety">
                    <span
                        className={`inline-flex items-center gap-1.5 ${safety.tone}`}
                    >
                        <ShieldCheck className="size-4" /> {safety.label}
                    </span>
                </ShareMetaRow>
            )}
            {share.password && (
                <ShareMetaRow label="Password">
                    <span className="inline-flex items-center gap-1.5">
                        <LockKeyOpen className="size-4" /> Unlocked here
                    </span>
                </ShareMetaRow>
            )}
        </dl>
    );
}
