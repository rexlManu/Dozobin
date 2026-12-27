import { router, usePage } from '@inertiajs/react';
import { ArrowRight, Plus, QrCode, WarningCircle } from '@phosphor-icons/react';
import { BrowserQRCodeReader } from '@zxing/browser';
import type { IScannerControls } from '@zxing/browser';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppProviders } from '@/components/app-providers';
import { AppShell } from '@/components/app-shell';
import { Countdown } from '@/components/expiry';
import { AccessCode } from '@/components/transfer/device-panel';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useNow } from '@/hooks/use-now';
import { Link } from '@/lib/navigation';
import { isTransferExpired, transferExpiresAt } from '@/lib/transfer-state';
import type { TransferSession } from '@/lib/types';
import { cn } from '@/lib/utils';
import type { SharedPageProps } from '@/types';

const ERROR_COPY = {
    invalid: 'No live session uses that code. Check it on the other device.',
    expired: 'That session tidied itself up, so everything in it is gone.',
} as const;

function ScanDialog({ onCode }: { onCode: (code: string) => void }) {
    const [open, setOpen] = useState(false);
    const [cameraError, setCameraError] = useState<string | null>(null);
    const videoRef = useRef<HTMLVideoElement>(null);

    useEffect(() => {
        if (!open || videoRef.current === null) {
            return;
        }

        const reader = new BrowserQRCodeReader();
        let controls: IScannerControls | null = null;
        let active = true;
        setCameraError(null);

        void reader
            .decodeFromConstraints(
                {
                    video: { facingMode: { ideal: 'environment' } },
                    audio: false,
                },
                videoRef.current,
                (result, _error, scannerControls) => {
                    controls = scannerControls;

                    if (!active || result === undefined) {
                        return;
                    }

                    const raw = result.getText().trim();
                    const routeCode = raw.match(
                        /\/transfer\/([a-z0-9]{8})(?:$|[/?#])/i,
                    )?.[1];
                    const code =
                        routeCode ?? (/^[a-z0-9]{8}$/i.test(raw) ? raw : null);

                    if (code !== null) {
                        scannerControls.stop();
                        setOpen(false);
                        onCode(code.toUpperCase());
                    }
                },
            )
            .then((scannerControls) => {
                controls = scannerControls;
            })
            .catch(() => {
                if (active) {
                    setCameraError(
                        'The camera could not be opened. Check its browser permission, or type the Access Code instead.',
                    );
                }
            });

        return () => {
            active = false;
            controls?.stop();
        };
    }, [onCode, open]);

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button type="button" variant="outline" size="lg">
                    <QrCode /> Scan QR
                </Button>
            </DialogTrigger>
            <DialogContent className="max-w-[24rem]">
                <DialogHeader>
                    <DialogTitle>Scan a QR code</DialogTitle>
                    <DialogDescription>
                        Point the camera at a Dōzobin Transfer Session QR code.
                    </DialogDescription>
                </DialogHeader>
                <div className="relative aspect-square overflow-hidden rounded-xl bg-sunken">
                    <video
                        ref={videoRef}
                        muted
                        playsInline
                        className="size-full object-cover"
                        aria-label="QR code camera preview"
                    />
                    <div className="absolute inset-6 rounded-lg border-2 border-dashed border-lavender/60" />
                </div>
                {cameraError && (
                    <p className="text-[14px] font-bold text-destructive">
                        {cameraError}
                    </p>
                )}
            </DialogContent>
        </Dialog>
    );
}

function TransferLobbyRoute({
    transfer,
}: {
    transfer: TransferSession | null;
}) {
    const now = useNow(30_000);
    const windowMs =
        usePage<SharedPageProps>().props.config.transferWindowHours *
        60 *
        60 *
        1000;

    const [code, setCode] = useState('');
    const [error, setError] = useState<keyof typeof ERROR_COPY | null>(null);

    const attempt = useCallback((raw: string) => {
        const normalized = raw.trim().toUpperCase();
        setCode(normalized);
        router.post(
            '/transfers/join',
            { code: normalized },
            {
                onError: (errors) =>
                    setError(
                        errors.code?.toLowerCase().includes('expired')
                            ? 'expired'
                            : 'invalid',
                    ),
            },
        );
    }, []);

    const live =
        transfer &&
        !isTransferExpired(transfer, windowMs, now) &&
        !transfer.leftLocally;

    return (
        <AppShell
            scene
            head={<h1 className="page-title">Transfer between your devices</h1>}
        >
            <div className="rail">
                <div className="grid rounded-xl border border-border bg-card md:grid-cols-2">
                    {live && (
                        <section
                            aria-label="Open session"
                            className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-border p-5 sm:px-6 sm:py-4 md:col-span-2"
                        >
                            <span className="inline-flex items-center gap-2 font-bold">
                                <span
                                    aria-hidden
                                    className="size-2 rounded-full bg-lavender"
                                />
                                Open on this device
                            </span>
                            <AccessCode code={transfer.code} />
                            <span className="text-[13px] text-muted-foreground">
                                <Countdown
                                    target={transferExpiresAt(
                                        transfer,
                                        windowMs,
                                    )}
                                />{' '}
                                left
                            </span>
                            <Button className="ml-auto max-sm:w-full" asChild>
                                <Link to={`/transfer/${transfer.code}`}>
                                    Open it <ArrowRight />
                                </Link>
                            </Button>
                        </section>
                    )}

                    <section className="flex flex-col gap-2 p-5 sm:p-6">
                        <h2 className="text-[18px] font-bold">
                            Start on this device
                        </h2>
                        <p className="max-w-[44ch] text-muted-foreground">
                            Shows a QR code for the other device. No account
                            needed. Everything is deleted {windowMs / 3_600_000}{' '}
                            hours after the last activity.
                        </p>
                        <div className="mt-auto pt-3">
                            <Button
                                size="lg"
                                variant={live ? 'outline' : 'default'}
                                onClick={() => router.post('/transfers')}
                            >
                                <Plus weight="bold" /> Start a session
                            </Button>
                        </div>
                    </section>

                    <form
                        className="flex flex-col gap-2 border-t border-border p-5 sm:p-6 md:border-t-0 md:border-l"
                        onSubmit={(event) => {
                            event.preventDefault();
                            attempt(code);
                        }}
                    >
                        <h2 className="text-[18px] font-bold">
                            <label htmlFor="access-code">
                                Join with a code
                            </label>
                        </h2>
                        <p
                            id="access-code-note"
                            aria-live="polite"
                            className={cn(
                                'flex items-start gap-1.5',
                                error
                                    ? 'font-bold text-destructive'
                                    : 'text-muted-foreground',
                            )}
                        >
                            {error && (
                                <WarningCircle
                                    weight="fill"
                                    className="mt-1 size-4 shrink-0"
                                />
                            )}
                            {error
                                ? ERROR_COPY[error]
                                : 'Type the 8 letters and digits from the other device.'}
                        </p>
                        <div className="mt-auto flex flex-wrap gap-2 pt-3">
                            <div className="flex flex-1 basis-60 gap-2">
                                <Input
                                    id="access-code"
                                    value={code}
                                    inputMode="text"
                                    autoCapitalize="characters"
                                    autoComplete="off"
                                    spellCheck={false}
                                    maxLength={8}
                                    aria-invalid={error !== null}
                                    aria-describedby="access-code-note"
                                    placeholder="K7MQ2XPD"
                                    className="h-11 flex-1 font-mono text-[18px] tracking-[0.18em] uppercase md:text-[18px]"
                                    onChange={(event) => {
                                        setCode(
                                            event.target.value
                                                .toUpperCase()
                                                .replace(/[^A-Z0-9]/g, ''),
                                        );
                                        setError(null);
                                    }}
                                />
                                <Button
                                    type="submit"
                                    variant="secondary"
                                    size="lg"
                                    disabled={code.length !== 8}
                                >
                                    Join
                                </Button>
                            </div>
                            <ScanDialog onCode={attempt} />
                        </div>
                    </form>
                </div>
            </div>
        </AppShell>
    );
}

export default function TransferLobbyPage({
    transfer,
}: {
    transfer: TransferSession | null;
}) {
    return (
        <AppProviders>
            <TransferLobbyRoute transfer={transfer} />
        </AppProviders>
    );
}
