import { CaretDown, QrCode, SignOut } from '@phosphor-icons/react';
import { QRCodeSVG } from 'qrcode.react';
import { useState } from 'react';
import { CopyButton } from '@/components/copy-button';
import { Dozo } from '@/components/dozo';
import { Button } from '@/components/ui/button';
import { HOUR, MINUTE, relativeTime } from '@/lib/format';
import type { Participant } from '@/lib/types';
import { cn } from '@/lib/utils';

/** Below this share of the inactivity window the meter turns to lamplight. */
const RUNNING_OUT = 0.15;

function clockTime(at: number): string {
    return new Date(at).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
    });
}

function remainingText(ms: number): string {
    const hours = Math.floor(ms / HOUR);
    const minutes = Math.floor((ms % HOUR) / MINUTE);

    return hours > 0
        ? `${hours} h ${String(minutes).padStart(2, '0')} min left`
        : `${minutes} min left`;
}

/** The Access Code, split 4 + 4 so it is easy to read across to another device. */
export function AccessCode({
    code,
    className,
}: {
    code: string;
    className?: string;
}) {
    return (
        <span
            aria-label={`Access Code ${code}`}
            className={cn(
                'font-mono tracking-[0.08em] whitespace-nowrap',
                className,
            )}
        >
            {code.slice(0, 4)}
            <span className="ml-[0.4em]">{code.slice(4)}</span>
        </span>
    );
}

/** Everything a new device needs to join: the QR code, the Access Code and the link. */
function AddDevice({ code, joinUrl }: { code: string; joinUrl: string }) {
    return (
        <section
            aria-label="Add a device"
            className="flex items-center gap-4 rounded-lg bg-sunken p-3 md:flex-col md:gap-3 md:p-4"
        >
            <span className="grid size-29 shrink-0 place-items-center rounded-md bg-white md:size-42">
                {joinUrl.startsWith('http') && (
                    <QRCodeSVG
                        value={joinUrl}
                        level="M"
                        bgColor="#ffffff"
                        fgColor="#120f2c"
                        className="size-25 md:size-36"
                    />
                )}
            </span>
            <div className="grid min-w-0 flex-1 gap-2 md:w-full md:justify-items-center">
                <AccessCode code={code} className="text-[22px] leading-tight" />
                <div className="grid w-full gap-1.5 md:grid-cols-2">
                    <CopyButton
                        value={code}
                        size="sm"
                        label="Copy code"
                        className="md:px-2"
                    />
                    <CopyButton
                        value={joinUrl}
                        size="sm"
                        label="Copy link"
                        className="md:px-2"
                    />
                </div>
            </div>
        </section>
    );
}

/**
 * The devices of a Transfer Session, how to add one, and how long it lasts.
 * A column next to the log on desktop. On a phone it folds into one row above
 * the log, and stays open by itself only while this is the single device.
 */
export function DevicePanel({
    participants,
    colorOf,
    isOnline,
    expiresAt,
    windowMs,
    now,
    code,
    joinUrl,
    onLeave,
}: {
    participants: Participant[];
    colorOf: (id: string) => string;
    isOnline: (participant: Participant) => boolean;
    expiresAt: number;
    windowMs: number;
    now: number;
    code: string;
    joinUrl: string;
    onLeave: () => void;
}) {
    // Null until somebody presses the fold; from then on their choice stays.
    const [chosen, setChosen] = useState<boolean | null>(null);
    const open = chosen ?? participants.length <= 1;
    const remaining = Math.max(0, expiresAt - now);
    const ratio = Math.min(1, remaining / windowMs);
    const runningOut = ratio < RUNNING_OUT;

    return (
        <aside
            aria-label="Devices"
            className="flex max-h-[65%] min-h-0 shrink-0 flex-col border-b border-border md:max-h-none md:border-r md:border-b-0"
        >
            <button
                type="button"
                aria-expanded={open}
                aria-controls="transfer-devices"
                onClick={() => setChosen(!open)}
                className="flex h-12 shrink-0 items-center gap-2.5 rounded-t-xl px-4 text-[14px] font-bold focus-visible:-outline-offset-3 md:hidden"
            >
                <span className="flex -space-x-1.5">
                    {participants.slice(0, 4).map((participant) => (
                        <Dozo
                            key={participant.id}
                            size={26}
                            body={colorOf(participant.id)}
                            mood={isOnline(participant) ? 'calm' : 'sleep'}
                        />
                    ))}
                </span>
                {participants.length}{' '}
                {participants.length === 1 ? 'device' : 'devices'}
                <span className="ml-auto inline-flex items-center gap-1.5 text-[13px] text-muted-foreground">
                    <QrCode className="size-4" />
                    {open ? 'Hide' : 'Add a device'}
                    <CaretDown
                        weight="bold"
                        className={cn('size-3', open && 'rotate-180')}
                    />
                </span>
            </button>

            <div
                id="transfer-devices"
                className={cn(
                    'flex min-h-0 flex-1 scrollbar-slim flex-col gap-4 overflow-auto px-4 pt-1 pb-4 md:gap-5 md:p-5',
                    !open && 'max-md:hidden',
                )}
            >
                <ul className="grid gap-3" aria-label="Devices in this session">
                    {participants.map((participant) => {
                        const on = isOnline(participant);

                        return (
                            <li
                                key={participant.id}
                                className="flex items-center gap-3"
                            >
                                <Dozo
                                    size={36}
                                    body={colorOf(participant.id)}
                                    mood={on ? 'calm' : 'sleep'}
                                />
                                <span className="grid min-w-0 flex-1 leading-snug">
                                    <b className="truncate">
                                        {participant.label}
                                    </b>
                                    <span
                                        className={cn(
                                            'text-[13px]',
                                            on && !participant.self
                                                ? 'text-mint'
                                                : 'text-muted-foreground',
                                        )}
                                    >
                                        {participant.self
                                            ? 'This device'
                                            : on
                                              ? 'Here now'
                                              : `Joined ${relativeTime(participant.joinedAt, now)}`}
                                    </span>
                                </span>
                            </li>
                        );
                    })}
                </ul>

                <AddDevice code={code} joinUrl={joinUrl} />

                <div className="grid gap-2 md:mt-auto">
                    <p className="flex items-baseline justify-between gap-2 text-[13px] text-muted-foreground">
                        <span>
                            Tidies up at{' '}
                            <span className="text-foreground">
                                {clockTime(expiresAt)}
                            </span>
                        </span>
                        <span className={cn(runningOut && 'text-lamp')}>
                            {remainingText(remaining)}
                        </span>
                    </p>
                    <span className="block h-1.5 overflow-hidden rounded-full bg-sunken">
                        <span
                            className={cn(
                                'block h-full rounded-full',
                                runningOut ? 'bg-lamp' : 'bg-lavender',
                            )}
                            style={{ width: `${ratio * 100}%` }}
                        />
                    </span>
                    <Button
                        variant="ghost"
                        size="sm"
                        className="-mb-1.5 -ml-3 justify-self-start"
                        onClick={onLeave}
                    >
                        <SignOut /> Leave on this device
                    </Button>
                </div>
            </div>
        </aside>
    );
}
