import { router, usePage } from '@inertiajs/react';
import {
    ArrowSquareOut,
    DotsThree,
    MagnifyingGlass,
    Trash,
    X,
} from '@phosphor-icons/react';
import { useMemo, useState } from 'react';
import { AppProviders } from '@/components/app-providers';
import { AppShell } from '@/components/app-shell';
import { useConfirm } from '@/components/confirm-dialog';
import { CopyButton } from '@/components/copy-button';
import { Dozo } from '@/components/dozo';
import { LibraryTile } from '@/components/library-tile';
import {
    ProtectedMark,
    ShareIcon,
    ShareStatus,
} from '@/components/share-status';
import { TypeFilter } from '@/components/type-filter';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import type { View } from '@/components/view-switch';
import { ViewSwitch } from '@/components/view-switch';
import { useNow } from '@/hooks/use-now';
import { formatBytes, relativeTime, shareUrl } from '@/lib/format';
import { Link } from '@/lib/navigation';
import type { Category } from '@/lib/share-display';
import {
    shareCategory,
    shareLabel,
    sharePath,
    shareSize,
    typeChip,
} from '@/lib/share-display';
import type { Share } from '@/lib/types';
import { cn } from '@/lib/utils';
import type { SharedPageProps } from '@/types';

type Sort = 'created' | 'size' | 'expires';

/*
  The column head and every row are separate grids, so they share one template
  with fixed tracks. An auto track would be sized by each grid on its own, and
  the columns would drift out from under their labels.
*/
const LIST_GRID =
    'grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 px-3.5 md:grid-cols-[auto_minmax(0,1fr)_5rem_9.5rem_4.25rem] lg:grid-cols-[auto_minmax(0,1fr)_5rem_7.5rem_9.5rem_4.25rem] md:gap-x-4 md:px-4';

function Row({
    share,
    now,
    selected,
    onSelect,
    onDelete,
}: {
    share: Share;
    now: number;
    selected: boolean;
    onSelect: (value: boolean) => void;
    onDelete: () => void;
}) {
    const path = sharePath(share);
    const size = formatBytes(shareSize(share));

    return (
        <li
            className={cn(
                LIST_GRID,
                'py-2.5 transition-colors',
                selected ? 'bg-lavender-soft' : 'hover:bg-sunken/60',
            )}
        >
            <Checkbox
                checked={selected}
                onCheckedChange={(value) => onSelect(value === true)}
                aria-label={`Select ${shareLabel(share)}`}
            />

            <div className="flex min-w-0 items-center gap-3">
                <ShareIcon share={share} now={now} />
                <div className="min-w-0 leading-snug">
                    <p className="flex items-center gap-1.5">
                        <Link
                            to={path}
                            className="truncate font-bold underline-offset-4 hover:underline"
                        >
                            {shareLabel(share)}
                        </Link>
                        {share.password && <ProtectedMark />}
                    </p>
                    <p className="truncate text-[13px] text-muted-foreground max-md:hidden">
                        {typeChip(share)} · {share.views}{' '}
                        {share.views === 1 ? 'view' : 'views'}
                    </p>
                    <div className="flex items-center gap-3 text-[13px] whitespace-nowrap text-muted-foreground md:hidden">
                        <span>{size}</span>
                        <ShareStatus share={share} now={now} />
                    </div>
                </div>
            </div>

            <span className="text-[14px] tabular-nums max-md:hidden">
                {size}
            </span>
            <span className="text-[14px] text-muted-foreground max-lg:hidden">
                {relativeTime(share.createdAt, now)}
            </span>
            <ShareStatus
                share={share}
                now={now}
                className="text-[14px] max-md:hidden"
            />

            <div className="flex items-center gap-1">
                <Tooltip>
                    {/* The span takes the tooltip's own click handler, which would
                        otherwise replace the one that copies. */}
                    <TooltipTrigger asChild>
                        <span className="inline-flex">
                            <CopyButton
                                value={shareUrl(share)}
                                variant="ghost"
                                size="icon-sm"
                                label="Copy link"
                            />
                        </span>
                    </TooltipTrigger>
                    <TooltipContent>Copy link</TooltipContent>
                </Tooltip>
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label="More actions"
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
        </li>
    );
}

function LibraryRoute({ shares }: { shares: Share[] }) {
    const now = useNow(30_000);
    const account = usePage<SharedPageProps>().props.auth.user;
    const { confirm, dialog } = useConfirm();

    const [query, setQuery] = useState('');
    const [types, setTypes] = useState<Category[]>([]);
    const [sort, setSort] = useState<Sort>('created');
    const [view, setView] = useState<View>('list');
    const [selection, setSelection] = useState<string[]>([]);

    const mine = useMemo(
        () => shares.filter((share) => share.ownerId === account?.id),
        [shares, account?.id],
    );

    const searched = useMemo(() => {
        const needle = query.trim().toLowerCase();

        if (!needle) {
            return mine;
        }

        return mine.filter((share) => {
            const haystack =
                share.kind === 'file'
                    ? `${share.filename} ${share.mime}`
                    : `${share.body} ${share.pasteType} ${share.language ?? ''}`;

            return haystack.toLowerCase().includes(needle);
        });
    }, [mine, query]);

    // Counted before the type filter is applied, so toggling a chip never
    // rewrites the numbers on the chips next to it.
    const counts = useMemo(() => {
        const tally: Partial<Record<Category, number>> = {};

        for (const share of searched) {
            const key = shareCategory(share);
            tally[key] = (tally[key] ?? 0) + 1;
        }

        return tally;
    }, [searched]);

    const visible = useMemo(() => {
        const filtered =
            types.length === 0
                ? searched
                : searched.filter((share) =>
                      types.includes(shareCategory(share)),
                  );

        return [...filtered].sort((a, b) => {
            if (sort === 'size') {
                return shareSize(b) - shareSize(a);
            }

            if (sort === 'expires') {
                const left = a.expiresAt ?? Number.POSITIVE_INFINITY;
                const right = b.expiresAt ?? Number.POSITIVE_INFINITY;

                return left - right;
            }

            return b.createdAt - a.createdAt;
        });
    }, [searched, types, sort]);

    const allSelected =
        visible.length > 0 && visible.every((s) => selection.includes(s.id));

    const removeSelected = async () => {
        const ok = await confirm({
            title: `Delete ${selection.length} ${selection.length === 1 ? 'share' : 'shares'}?`,
            description:
                'The URLs stop working straight away. Anyone still holding a link will get the expired page instead.',
            confirmLabel: 'Delete',
        });

        if (!ok) {
            return;
        }

        router.delete('/shares', {
            data: { ids: selection },
            preserveScroll: true,
            onSuccess: () => setSelection([]),
        });
    };

    // One confirmation, whichever view the share was deleted from.
    const removeOne = async (share: Share) => {
        const ok = await confirm({
            title: 'Delete this share?',
            description: (
                <>
                    <span className="text-foreground">{shareLabel(share)}</span>{' '}
                    goes away and its URL stops working. There is no undo.
                </>
            ),
            confirmLabel: 'Delete',
        });

        if (ok) {
            router.delete('/shares', {
                data: { ids: [share.id] },
                preserveScroll: true,
            });
        }
    };

    const toggleOne = (id: string, value: boolean) =>
        setSelection((current) =>
            value ? [...current, id] : current.filter((entry) => entry !== id),
        );

    const selecting = selection.length > 0;

    const selectAll = (
        <Checkbox
            checked={allSelected}
            aria-label="Select everything shown"
            onCheckedChange={(value) =>
                setSelection(value === true ? visible.map((s) => s.id) : [])
            }
        />
    );

    const count = (
        <>
            {visible.length} {visible.length === 1 ? 'share' : 'shares'}
        </>
    );

    const bulkActions = (
        <>
            <span className="font-bold">{selection.length} selected</span>
            <div className="ml-auto flex items-center gap-2">
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelection([])}
                >
                    Clear
                </Button>
                <Button
                    variant="destructive"
                    size="sm"
                    onClick={removeSelected}
                >
                    <Trash /> Delete selected
                </Button>
            </div>
        </>
    );

    return (
        <AppShell
            head={
                <div className="grid justify-items-start gap-1">
                    <h1 className="page-title">Library</h1>
                    {account && (
                        <Link
                            to="/settings/storage"
                            className="text-[14px] text-muted-foreground transition-colors hover:text-foreground"
                        >
                            {mine.length}{' '}
                            {mine.length === 1 ? 'share' : 'shares'} ·{' '}
                            {formatBytes(account.storageUsed)} of{' '}
                            {formatBytes(account.storageLimit)} used
                        </Link>
                    )}
                </div>
            }
        >
            <div className="rail flex flex-col gap-3">
                {/* An empty Library has nothing to search, sort or filter. */}
                {mine.length > 0 && (
                    <>
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                            <div className="relative min-w-0 flex-1">
                                <MagnifyingGlass className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    value={query}
                                    onChange={(event) =>
                                        setQuery(event.target.value)
                                    }
                                    placeholder="Search names and text"
                                    className="px-9"
                                    aria-label="Search the library"
                                />
                                {query && (
                                    <div className="absolute top-1/2 right-1 -translate-y-1/2">
                                        <Button
                                            variant="ghost"
                                            size="icon-sm"
                                            aria-label="Clear search"
                                            onClick={() => setQuery('')}
                                        >
                                            <X />
                                        </Button>
                                    </div>
                                )}
                            </div>

                            <div className="flex items-center gap-2">
                                <Select
                                    value={sort}
                                    onValueChange={(value) =>
                                        setSort(value as Sort)
                                    }
                                >
                                    <SelectTrigger
                                        aria-label="Sort by"
                                        className="w-[11rem] max-sm:w-auto max-sm:flex-1"
                                    >
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="created">
                                            Newest first
                                        </SelectItem>
                                        <SelectItem value="size">
                                            Largest first
                                        </SelectItem>
                                        <SelectItem value="expires">
                                            Expiring soonest
                                        </SelectItem>
                                    </SelectContent>
                                </Select>

                                <ViewSwitch view={view} onView={setView} />
                            </div>
                        </div>

                        <TypeFilter
                            counts={counts}
                            active={types}
                            onChange={setTypes}
                        />
                    </>
                )}

                {visible.length === 0 ? (
                    <div className="grid justify-items-center gap-1.5 rounded-xl border border-border bg-card px-6 py-12 text-center">
                        <Dozo
                            size={64}
                            mood={mine.length === 0 ? 'calm' : 'sleep'}
                            className="mb-2"
                        />
                        <p className="text-[17px] font-bold">
                            {mine.length === 0
                                ? 'Nothing in the Library yet'
                                : 'No shares match that'}
                        </p>
                        <p className="max-w-[42ch] text-muted-foreground">
                            {mine.length === 0
                                ? 'Files and text you send while signed in show up here.'
                                : 'Try a shorter search, or set the filter back to All.'}
                        </p>
                        {mine.length === 0 && (
                            <Button className="mt-3" asChild>
                                <Link to="/">Send something</Link>
                            </Button>
                        )}
                    </div>
                ) : view === 'list' ? (
                    <div className="overflow-hidden rounded-xl border border-border bg-card">
                        {selecting ? (
                            <div className="flex min-h-11 flex-wrap items-center gap-3 border-b border-border bg-lavender-soft px-3.5 py-1 md:min-h-10 md:px-4">
                                {selectAll}
                                {bulkActions}
                            </div>
                        ) : (
                            <div
                                className={cn(
                                    LIST_GRID,
                                    'label-meta min-h-11 border-b border-border md:min-h-10',
                                )}
                            >
                                {selectAll}
                                <span className="max-md:hidden">Name</span>
                                <span className="md:hidden">{count}</span>
                                <span className="max-md:hidden">Size</span>
                                <span className="max-lg:hidden">Sent</span>
                                <span className="max-md:hidden">Expires</span>
                            </div>
                        )}
                        <ul className="divide-y divide-border">
                            {visible.map((share) => (
                                <Row
                                    key={share.id}
                                    share={share}
                                    now={now}
                                    selected={selection.includes(share.id)}
                                    onSelect={(value) =>
                                        toggleOne(share.id, value)
                                    }
                                    onDelete={() => removeOne(share)}
                                />
                            ))}
                        </ul>
                    </div>
                ) : (
                    <>
                        <div
                            className={cn(
                                'flex min-h-11 flex-wrap items-center gap-3 rounded-lg border border-border px-3.5 py-1',
                                selecting ? 'bg-lavender-soft' : 'bg-card',
                            )}
                        >
                            {selectAll}
                            {selecting ? (
                                bulkActions
                            ) : (
                                <span className="label-meta">{count}</span>
                            )}
                        </div>
                        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                            {visible.map((share) => (
                                <LibraryTile
                                    key={share.id}
                                    share={share}
                                    now={now}
                                    label={shareLabel(share)}
                                    meta={`${typeChip(share)} · ${formatBytes(shareSize(share))}`}
                                    selected={selection.includes(share.id)}
                                    onSelect={(value) =>
                                        toggleOne(share.id, value)
                                    }
                                    onDelete={() => removeOne(share)}
                                />
                            ))}
                        </ul>
                    </>
                )}
            </div>
            {dialog}
        </AppShell>
    );
}

export default function LibraryPage({ shares }: { shares: Share[] }) {
    return (
        <AppProviders>
            <LibraryRoute shares={shares} />
        </AppProviders>
    );
}
