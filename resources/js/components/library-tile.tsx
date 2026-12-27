import {
    ArrowSquareOut,
    CloudSlash,
    DotsThree,
    Play,
    Trash,
} from '@phosphor-icons/react';
import { CopyButton } from '@/components/copy-button';
import { FileGlyph } from '@/components/file-glyph';
import { ProtectedMark, ShareStatus } from '@/components/share-status';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { previewKind } from '@/lib/detect';
import { shareUrl } from '@/lib/format';
import { Link } from '@/lib/navigation';
import { sharePath } from '@/lib/share-display';
import { isShareExpired } from '@/lib/share-state';
import type { Share } from '@/lib/types';
import { cn } from '@/lib/utils';

/**
 * What a tile can actually show. A seeded video only has a poster behind it, so
 * it renders as a still; a real dropped one renders its own first frame.
 */
function Face({ share, broken }: { share: Share; broken: boolean }) {
    // The line below the face says why, so the icon alone is enough here.
    if (broken) {
        return (
            <div className="grid h-full place-items-center text-muted-foreground">
                <CloudSlash className="size-7" />
            </div>
        );
    }

    // A Paste has no thumbnail because a Paste has no cover: its body is the
    // whole thing, so the first lines are the truest preview available.
    if (share.kind === 'paste') {
        return (
            // The bottom strip stays free for the controls that sit on the face.
            <div className="px-3 pt-2.5">
                <pre className="line-clamp-3 font-mono text-[12px] leading-[1.6] whitespace-pre-wrap text-muted-foreground sm:line-clamp-6">
                    {share.body.split('\n').slice(0, 6).join('\n') ||
                        'Empty paste'}
                </pre>
            </div>
        );
    }

    const kind = previewKind(share.mime, share.filename);
    const src = share.objectUrl ?? share.demoSrc;

    if (src && kind === 'image') {
        return (
            <img
                src={src}
                alt=""
                loading="lazy"
                className="size-full bg-[repeating-conic-gradient(var(--accent)_0%_25%,transparent_0%_50%)] bg-[length:14px_14px] object-cover"
            />
        );
    }

    if (src && kind === 'video') {
        return (
            <div className="relative size-full">
                {share.objectUrl ? (
                    <video
                        src={src}
                        muted
                        playsInline
                        preload="metadata"
                        className="size-full object-cover"
                    />
                ) : (
                    <img
                        src={src}
                        alt=""
                        loading="lazy"
                        className="size-full object-cover opacity-70"
                    />
                )}
                <span className="absolute inset-0 grid place-items-center">
                    <span className="flex size-9 items-center justify-center rounded-full bg-background/80 text-foreground">
                        <Play weight="fill" className="size-3.5" />
                    </span>
                </span>
            </div>
        );
    }

    // Nothing renderable. The line below names the format.
    return (
        <div className="grid h-full place-items-center text-muted-foreground">
            <FileGlyph
                mime={share.mime}
                filename={share.filename}
                className="size-7"
            />
        </div>
    );
}

const HOVER_ONLY =
    'opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100';

export function LibraryTile({
    share,
    now,
    label,
    meta,
    selected,
    onSelect,
    onDelete,
}: {
    share: Share;
    now: number;
    label: string;
    meta: string;
    selected: boolean;
    onSelect: (value: boolean) => void;
    onDelete: () => void;
}) {
    const path = sharePath(share);
    const broken = share.state !== 'ready' || isShareExpired(share, now);

    return (
        <li
            className={cn(
                'group relative overflow-hidden rounded-xl border p-2 transition-colors',
                selected
                    ? 'border-lavender/60 bg-lavender-soft'
                    : 'border-border bg-card hover:border-border-strong',
            )}
        >
            <div className="relative">
                <Link
                    to={path}
                    className="block aspect-[4/3] overflow-hidden rounded-lg bg-sunken"
                    aria-label={label}
                >
                    <Face share={share} broken={broken} />
                </Link>

                {/* These stay out of the way until the tile is pointed at,
                    keyboard-focused or selected. A finger cannot hover, so on
                    touch they are always there. */}
                <div
                    className={cn(
                        'absolute bottom-3 left-3 transition-opacity',
                        !selected && HOVER_ONLY,
                    )}
                >
                    <Checkbox
                        checked={selected}
                        onCheckedChange={(value) => onSelect(value === true)}
                        aria-label={`Select ${label}`}
                        className="bg-background/90"
                    />
                </div>
                <div
                    className={cn(
                        'absolute right-1.5 bottom-1.5 transition-opacity',
                        HOVER_ONLY,
                    )}
                >
                    <CopyButton
                        value={shareUrl(share)}
                        variant="ghost"
                        size="icon-sm"
                        label="Copy link"
                        className="bg-background/90"
                    />
                </div>
            </div>

            <div className="px-1.5 pt-1 pb-0.5">
                <div className="flex items-center gap-1.5">
                    <p className="flex min-w-0 flex-1 items-center gap-1.5 font-bold">
                        <span className="truncate">{label}</span>
                        {share.password && <ProtectedMark />}
                    </p>
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button
                                variant="ghost"
                                size="icon-sm"
                                aria-label={`Actions for ${label}`}
                            >
                                <DotsThree weight="bold" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            <DropdownMenuItem asChild>
                                <Link to={path}>
                                    <ArrowSquareOut /> Open share
                                </Link>
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                                variant="destructive"
                                onSelect={onDelete}
                            >
                                <Trash /> Delete
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
                <p className="truncate text-[13px] text-muted-foreground">
                    {meta}
                </p>
                <ShareStatus
                    share={share}
                    now={now}
                    className="text-[13px] whitespace-nowrap"
                />
            </div>
        </li>
    );
}
