import { CloudSlash, LockKey, Prohibit } from '@phosphor-icons/react';
import { ExpiryLabel } from '@/components/expiry';
import { FileGlyph } from '@/components/file-glyph';
import { isShareExpired } from '@/lib/share-state';
import type { Share } from '@/lib/types';
import { cn } from '@/lib/utils';

/**
 * The one phrase a share row says about its condition: when it expires, or why
 * it no longer opens. Used by the Library, its tiles and the uploads explorer.
 */
export function ShareStatus({
    share,
    now,
    className,
}: {
    share: Share;
    now: number;
    className?: string;
}) {
    if (share.state === 'blocked') {
        return (
            <span
                className={cn(
                    'flex items-center gap-1.5 text-destructive',
                    className,
                )}
            >
                <Prohibit className="size-3.5" />
                Blocked
            </span>
        );
    }

    if (share.state === 'unavailable' && !isShareExpired(share, now)) {
        return (
            <span
                className={cn(
                    'flex items-center gap-1.5 text-destructive',
                    className,
                )}
            >
                <CloudSlash className="size-3.5" />
                File missing
            </span>
        );
    }

    return (
        <ExpiryLabel
            expiresAt={share.expiresAt}
            className={cn('flex', className)}
            prefix=""
        />
    );
}

/** The neutral icon tile that leads a share row, crossed out when it no longer opens. */
export function ShareIcon({ share, now }: { share: Share; now: number }) {
    const broken = share.state !== 'ready' || isShareExpired(share, now);

    return (
        <span className="grid size-9 shrink-0 place-items-center rounded-md bg-sunken text-muted-foreground">
            {broken ? (
                <CloudSlash className="size-[18px]" />
            ) : (
                <FileGlyph
                    mime={share.kind === 'file' ? share.mime : 'text/plain'}
                    filename={share.kind === 'file' ? share.filename : 'paste'}
                    className="size-[18px]"
                />
            )}
        </span>
    );
}

/** Marks a Protected Share next to its name. */
export function ProtectedMark() {
    return (
        <LockKey
            role="img"
            aria-label="Password protected"
            className="size-4 shrink-0 text-muted-foreground"
        />
    );
}
