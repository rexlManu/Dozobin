import { router, usePage } from '@inertiajs/react';
import {
    DotsThree,
    MagnifyingGlass,
    ShieldCheck,
    Trash,
    X,
} from '@phosphor-icons/react';
import {
    createColumnHelper,
    getCoreRowModel,
    getFilteredRowModel,
    getPaginationRowModel,
    getSortedRowModel,
    useReactTable,
} from '@tanstack/react-table';
import type { SortingState } from '@tanstack/react-table';
import { useCallback, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Tag } from '@/components/admin-layout';
import type { TagTone } from '@/components/admin-layout';
import { useConfirm } from '@/components/confirm-dialog';
import { DataTable } from '@/components/data-table';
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
import type { View } from '@/components/view-switch';
import { ViewSwitch } from '@/components/view-switch';
import { useNow } from '@/hooks/use-now';
import { formatBytes, relativeTime } from '@/lib/format';
import { Link } from '@/lib/navigation';
import {
    shareCategory,
    shareLabel,
    sharePath,
    shareSize,
    typeChip,
} from '@/lib/share-display';
import type { Category } from '@/lib/share-display';
import { isShareExpired } from '@/lib/share-state';
import type { Account, MalwareScanStatus, Share } from '@/lib/types';
import type { SharedPageProps } from '@/types';

/** The condition of a share, which is a different question from its type. */
type State = 'any' | 'live' | 'expired' | 'blocked' | 'missing' | 'protected';

const STATES: [State, string][] = [
    ['any', 'Any state'],
    ['live', 'Live'],
    ['expired', 'Expired'],
    ['blocked', 'Security blocked'],
    ['missing', 'Missing object'],
    ['protected', 'Password'],
];

const GUEST = '__guest';

function matchesState(share: Share, state: State, now: number): boolean {
    switch (state) {
        case 'live':
            return share.state === 'ready' && !isShareExpired(share, now);
        case 'expired':
            return isShareExpired(share, now);
        case 'missing':
            return share.state === 'unavailable';
        case 'blocked':
            return share.state === 'blocked';
        case 'protected':
            return share.password !== null;
        default:
            return true;
    }
}

const SCAN_LABEL: Record<MalwareScanStatus, string> = {
    pending: 'Pending',
    clean: 'Clean',
    detected: 'Detected',
    failed: 'Failed',
    skipped: 'Skipped',
};

/** Results that ask for attention get a tag. The rest is a plain word. */
const SCAN_TONE: Partial<Record<MalwareScanStatus, TagTone>> = {
    pending: 'lavender',
    detected: 'danger',
    failed: 'lamp',
};

/** Pastes are never scanned, so they show nothing. */
function ScanStatus({ share }: { share: Share }) {
    if (share.kind !== 'file') {
        return null;
    }

    const status = share.malwareScan?.status;
    const tone = status && SCAN_TONE[status];
    const label = status ? SCAN_LABEL[status] : 'Not scanned';
    const detail =
        share.malwareScan?.detectionName ??
        share.malwareScan?.error ??
        'This file has not been queued for scanning.';

    return tone ? (
        <Tag tone={tone} title={detail}>
            {label}
        </Tag>
    ) : (
        <span
            title={detail}
            className="text-[14px] whitespace-nowrap text-muted-foreground"
        >
            {label}
        </span>
    );
}

/**
 * The uploads table, optionally narrowed to one owner.
 *
 * The per-user page is this same component with `ownerId` fixed, rather than a
 * second table with the same columns: an administrator who learns the filters
 * here should not have to learn them again from the other direction.
 */
export function AdminUploadsExplorer({
    shares,
    accountList,
    ownerId,
}: {
    shares: Share[];
    accountList: Account[];
    ownerId?: string;
}) {
    const now = useNow(30_000);
    const accounts = useMemo(
        () =>
            Object.fromEntries(
                accountList.map((account) => [account.id, account]),
            ),
        [accountList],
    );
    const malwareScanningEnabled =
        usePage<SharedPageProps>().props.config.malwareScanningEnabled;
    const { confirm, dialog } = useConfirm();

    const scoped = ownerId !== undefined;

    const [query, setQuery] = useState('');
    const [owner, setOwner] = useState<string>('all');
    const [state, setState] = useState<State>('any');
    const [types, setTypes] = useState<Category[]>([]);
    const [view, setView] = useState<View>('list');
    const [sorting, setSorting] = useState<SortingState>([
        { id: 'createdAt', desc: true },
    ]);
    const [selection, setSelection] = useState<Record<string, boolean>>({});

    const ownerName = useCallback(
        (id: string | null) =>
            id ? (accounts[id]?.name ?? 'Deleted account') : null,
        [accounts],
    );

    /** Owners that actually hold something, so the menu never offers an empty pick. */
    const ownerOptions = useMemo(() => {
        const tally = new Map<string, number>();

        for (const share of shares) {
            tally.set(
                share.ownerId ?? GUEST,
                (tally.get(share.ownerId ?? GUEST) ?? 0) + 1,
            );
        }

        const named = [...tally.entries()]
            .filter(([id]) => id !== GUEST)
            .map(([id, count]) => ({
                id,
                label: accounts[id]?.name ?? 'Deleted account',
                count,
            }))
            .sort((a, b) => b.count - a.count);
        const guests = tally.get(GUEST) ?? 0;

        return guests > 0
            ? [...named, { id: GUEST, label: 'Guest', count: guests }]
            : named;
    }, [shares, accounts]);

    // Owner and state narrow first; the type counts below then describe what is
    // actually on the table rather than what is on the installation.
    const inScope = useMemo(() => {
        const byOwner = scoped
            ? shares.filter((s) => s.ownerId === ownerId)
            : owner === 'all'
              ? shares
              : owner === GUEST
                ? shares.filter((s) => s.ownerId === null)
                : shares.filter((s) => s.ownerId === owner);

        return byOwner.filter((s) => matchesState(s, state, now));
    }, [shares, scoped, ownerId, owner, state, now]);

    const typeCounts = useMemo(() => {
        const tally: Partial<Record<Category, number>> = {};

        for (const share of inScope) {
            const key = shareCategory(share);
            tally[key] = (tally[key] ?? 0) + 1;
        }

        return tally;
    }, [inScope]);

    const data = useMemo(
        () =>
            types.length === 0
                ? inScope
                : inScope.filter((s) => types.includes(shareCategory(s))),
        [inScope, types],
    );

    const removeSelected = useCallback(
        async (ids: string[]) => {
            const ok = await confirm({
                title: `Delete ${ids.length} ${ids.length === 1 ? 'share' : 'shares'}?`,
                description:
                    'The URLs stop working straight away, whoever owns them. Storage is credited back to each owner.',
                confirmLabel: 'Delete',
            });

            if (!ok) {
                return;
            }

            router.delete('/shares', {
                data: { ids },
                preserveScroll: true,
                onSuccess: () => {
                    setSelection({});
                    toast(
                        `${ids.length} ${ids.length === 1 ? 'share' : 'shares'} deleted`,
                    );
                },
            });
        },
        [confirm],
    );

    const queueScan = useCallback((share: Share) => {
        router.post(
            `/admin/uploads/${share.id}/malware-scan`,
            {},
            {
                preserveScroll: true,
                onSuccess: () => toast(`Scan queued for ${shareLabel(share)}`),
                onError: (errors) =>
                    toast(
                        Object.values(errors)[0] ??
                            'The scan could not be queued.',
                    ),
            },
        );
    }, []);

    const canQueueScan = useCallback(
        (share: Share) =>
            malwareScanningEnabled &&
            share.kind === 'file' &&
            share.state === 'ready' &&
            !isShareExpired(share, now) &&
            (share.malwareScan?.status === null ||
                share.malwareScan?.status === undefined ||
                share.malwareScan.status === 'failed'),
        [malwareScanningEnabled, now],
    );

    const columns = useMemo(() => {
        const col = createColumnHelper<Share>();

        return [
            col.display({
                id: 'select',
                header: ({ table }) => (
                    <Checkbox
                        aria-label="Select everything on this page"
                        checked={table.getIsAllPageRowsSelected()}
                        onCheckedChange={(v) =>
                            table.toggleAllPageRowsSelected(v === true)
                        }
                    />
                ),
                cell: ({ row }) => (
                    <Checkbox
                        aria-label={`Select ${shareLabel(row.original)}`}
                        checked={row.getIsSelected()}
                        onCheckedChange={(v) => row.toggleSelected(v === true)}
                    />
                ),
                meta: { className: 'w-8' },
            }),
            col.accessor((s) => shareLabel(s), {
                id: 'label',
                header: 'Share',
                cell: ({ row }) => {
                    const share = row.original;

                    return (
                        <div className="flex min-w-0 items-center gap-3">
                            <ShareIcon share={share} now={now} />
                            <div className="min-w-0 leading-snug">
                                <p className="flex items-center gap-1.5">
                                    <Link
                                        to={sharePath(share)}
                                        className="truncate font-bold underline-offset-4 hover:underline"
                                    >
                                        {shareLabel(share)}
                                    </Link>
                                    {share.password && <ProtectedMark />}
                                </p>
                                <p className="truncate text-[13px] text-muted-foreground">
                                    {typeChip(share)} · {share.views}{' '}
                                    {share.views === 1 ? 'view' : 'views'}
                                </p>
                            </div>
                        </div>
                    );
                },
                // Takes the remaining width and truncates: a table cell only clips
                // when its own width is pinned, which max-w-0 with w-full does.
                meta: { className: 'w-full max-w-0' },
            }),
            // The owner column is the one thing the scoped page already knows, so it
            // spends the width on something else.
            ...(scoped
                ? []
                : [
                      col.accessor(
                          (s: Share) => ownerName(s.ownerId) ?? 'Guest',
                          {
                              id: 'owner',
                              header: 'Owner',
                              cell: ({ row }) => {
                                  const id = row.original.ownerId;

                                  if (!id) {
                                      return (
                                          <span className="text-[14px] text-muted-foreground">
                                              Guest
                                          </span>
                                      );
                                  }

                                  const name = accounts[id]?.name;

                                  if (!name) {
                                      return (
                                          <span className="text-[14px] text-muted-foreground">
                                              Deleted
                                          </span>
                                      );
                                  }

                                  return (
                                      <Link
                                          to={`/admin/users/${id}`}
                                          className="text-[14px] font-bold whitespace-nowrap hover:underline"
                                      >
                                          {name}
                                      </Link>
                                  );
                              },
                          },
                      ),
                  ]),
            col.display({
                id: 'scan',
                header: 'Scan',
                cell: ({ row }) => <ScanStatus share={row.original} />,
                meta: { className: 'hidden lg:table-cell' },
            }),
            col.accessor((s) => shareSize(s), {
                id: 'size',
                header: 'Size',
                cell: (c) => (
                    <span className="text-[14px] whitespace-nowrap tabular-nums">
                        {formatBytes(c.getValue<number>())}
                    </span>
                ),
            }),
            col.accessor('createdAt', {
                header: 'Added',
                cell: (c) => (
                    <span className="text-[14px] whitespace-nowrap text-muted-foreground">
                        {relativeTime(c.getValue(), now)}
                    </span>
                ),
                meta: { className: 'hidden lg:table-cell' },
            }),
            // expiresAt is null for "never", which must sort last rather than first.
            col.accessor((s) => s.expiresAt ?? Number.POSITIVE_INFINITY, {
                id: 'expiresAt',
                header: 'Expires',
                cell: ({ row }) => (
                    <ShareStatus
                        share={row.original}
                        now={now}
                        className="text-[14px] whitespace-nowrap"
                    />
                ),
                meta: { className: 'hidden sm:table-cell' },
            }),
            col.display({
                id: 'actions',
                header: '',
                cell: ({ row }) => (
                    <div className="flex justify-end">
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button
                                    variant="ghost"
                                    size="icon-sm"
                                    aria-label="Share actions"
                                >
                                    <DotsThree weight="bold" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                                <DropdownMenuItem asChild>
                                    <Link to={sharePath(row.original)}>
                                        Open share
                                    </Link>
                                </DropdownMenuItem>
                                {canQueueScan(row.original) && (
                                    <DropdownMenuItem
                                        onSelect={() => queueScan(row.original)}
                                    >
                                        <ShieldCheck />
                                        {row.original.malwareScan?.status ===
                                        'failed'
                                            ? 'Retry scan'
                                            : 'Scan now'}
                                    </DropdownMenuItem>
                                )}
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                    variant="destructive"
                                    onSelect={() =>
                                        void removeSelected([row.original.id])
                                    }
                                >
                                    <Trash /> Delete
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                ),
                meta: { className: 'w-10' },
            }),
        ];
    }, [
        accounts,
        canQueueScan,
        ownerName,
        queueScan,
        removeSelected,
        scoped,
        now,
    ]);

    // React Compiler intentionally leaves TanStack Table's mutable adapter alone.
    // eslint-disable-next-line react-hooks/incompatible-library
    const table = useReactTable({
        data,
        columns,
        state: { sorting, globalFilter: query, rowSelection: selection },
        onSortingChange: setSorting,
        onGlobalFilterChange: setQuery,
        onRowSelectionChange: setSelection,
        getRowId: (row) => row.id,
        globalFilterFn: (row, _id, value) => {
            const needle = String(value).toLowerCase();
            const owner = ownerName(row.original.ownerId) ?? 'guest';

            return (
                shareLabel(row.original).toLowerCase().includes(needle) ||
                owner.toLowerCase().includes(needle)
            );
        },
        // A grid of tiles needs more per page than a list of rows, or the pager
        // does the scrolling that the eye was supposed to do.
        initialState: { pagination: { pageSize: 25 } },
        getCoreRowModel: getCoreRowModel(),
        getSortedRowModel: getSortedRowModel(),
        getFilteredRowModel: getFilteredRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
    });

    const selectedIds = Object.keys(selection).filter((id) => selection[id]);
    const rows = table.getRowModel().rows;
    const narrowed =
        types.length > 0 ||
        state !== 'any' ||
        (!scoped && owner !== 'all') ||
        query !== '';

    return (
        <>
            <DataTable
                table={table}
                unit="share"
                card={(row) => {
                    const share = row.original;
                    const scan = share.malwareScan?.status;
                    const owner = ownerName(share.ownerId);

                    return (
                        <div className="flex items-center gap-3">
                            <Checkbox
                                aria-label={`Select ${shareLabel(share)}`}
                                className="shrink-0"
                                checked={row.getIsSelected()}
                                onCheckedChange={(v) =>
                                    row.toggleSelected(v === true)
                                }
                            />
                            <ShareIcon share={share} now={now} />
                            <div className="min-w-0 flex-1 leading-snug">
                                <p className="flex items-center gap-1.5">
                                    <Link
                                        to={sharePath(share)}
                                        className="truncate font-bold"
                                    >
                                        {shareLabel(share)}
                                    </Link>
                                    {share.password && <ProtectedMark />}
                                </p>
                                <div className="flex items-center gap-2.5 text-[13px] whitespace-nowrap text-muted-foreground">
                                    <ShareStatus
                                        share={share}
                                        now={now}
                                        className="[&_svg]:hidden"
                                    />
                                    <span>{formatBytes(shareSize(share))}</span>
                                    {/* The line has no room for a scan that went fine. */}
                                    {share.kind === 'file' &&
                                        scan !== 'clean' && (
                                            <span
                                                className={
                                                    scan && SCAN_TONE[scan]
                                                        ? 'font-bold'
                                                        : undefined
                                                }
                                            >
                                                {scan
                                                    ? SCAN_LABEL[scan]
                                                    : 'Not scanned'}
                                            </span>
                                        )}
                                    {!scoped &&
                                        (share.ownerId && owner ? (
                                            <Link
                                                to={`/admin/users/${share.ownerId}`}
                                                className="truncate font-bold text-foreground"
                                            >
                                                {owner}
                                            </Link>
                                        ) : (
                                            <span>{owner ?? 'Guest'}</span>
                                        ))}
                                </div>
                            </div>
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button
                                        variant="ghost"
                                        size="icon-sm"
                                        className="shrink-0"
                                        aria-label="Share actions"
                                    >
                                        <DotsThree weight="bold" />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                    <DropdownMenuItem asChild>
                                        <Link to={sharePath(share)}>
                                            Open share
                                        </Link>
                                    </DropdownMenuItem>
                                    {canQueueScan(share) && (
                                        <DropdownMenuItem
                                            onSelect={() => queueScan(share)}
                                        >
                                            <ShieldCheck />
                                            {share.malwareScan?.status ===
                                            'failed'
                                                ? 'Retry scan'
                                                : 'Scan now'}
                                        </DropdownMenuItem>
                                    )}
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem
                                        variant="destructive"
                                        onSelect={() =>
                                            void removeSelected([share.id])
                                        }
                                    >
                                        <Trash /> Delete
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </div>
                    );
                }}
                toolbar={
                    <div className="flex flex-col gap-3">
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                            <div className="relative min-w-0 flex-1">
                                <MagnifyingGlass className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    value={query}
                                    onChange={(e) => setQuery(e.target.value)}
                                    placeholder={
                                        scoped
                                            ? "Search this account's shares"
                                            : 'Search every share on this installation'
                                    }
                                    aria-label="Search uploads"
                                    className="px-9"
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

                            {/* The two filters share the row with the view switch and would
                  overflow a phone at their desktop widths, so they split the
                  space instead and the switch keeps its intrinsic size. */}
                            <div className="flex items-center gap-2 max-sm:w-full">
                                {!scoped && (
                                    <Select
                                        value={owner}
                                        onValueChange={setOwner}
                                    >
                                        <SelectTrigger
                                            aria-label="Filter by owner"
                                            className="w-[11rem] max-sm:w-auto max-sm:min-w-0 max-sm:flex-1"
                                        >
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent position="popper">
                                            <SelectItem value="all">
                                                All owners
                                            </SelectItem>
                                            {ownerOptions.map((option) => (
                                                <SelectItem
                                                    key={option.id}
                                                    value={option.id}
                                                >
                                                    {option.label}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                )}
                                <Select
                                    value={state}
                                    onValueChange={(v) => setState(v as State)}
                                >
                                    <SelectTrigger
                                        aria-label="Filter by state"
                                        className="w-[10rem] max-sm:w-auto max-sm:min-w-0 max-sm:flex-1"
                                    >
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent position="popper">
                                        {STATES.map(([id, label]) => (
                                            <SelectItem key={id} value={id}>
                                                {label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <ViewSwitch view={view} onView={setView} />
                            </div>
                        </div>

                        <TypeFilter
                            counts={typeCounts}
                            active={types}
                            onChange={setTypes}
                        >
                            {narrowed && (
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    className="sm:ml-auto"
                                    onClick={() => {
                                        setTypes([]);
                                        setState('any');
                                        setOwner('all');
                                        setQuery('');
                                    }}
                                >
                                    Clear filters
                                </Button>
                            )}
                        </TypeFilter>
                    </div>
                }
                grid={
                    view === 'grid' ? (
                        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                            {rows.map((row) => (
                                <LibraryTile
                                    key={row.id}
                                    share={row.original}
                                    now={now}
                                    label={shareLabel(row.original)}
                                    meta={`${typeChip(row.original)} · ${formatBytes(shareSize(row.original))}`}
                                    selected={row.getIsSelected()}
                                    onSelect={(value) =>
                                        row.toggleSelected(value)
                                    }
                                    onDelete={() =>
                                        void removeSelected([row.original.id])
                                    }
                                />
                            ))}
                        </ul>
                    ) : undefined
                }
                selectionBar={
                    <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => void removeSelected(selectedIds)}
                    >
                        <Trash /> Delete selected
                    </Button>
                }
                empty={
                    <>
                        <p className="text-[17px] font-bold">
                            {narrowed
                                ? 'Nothing matches that'
                                : 'Nothing shared yet'}
                        </p>
                        <p className="text-muted-foreground">
                            {narrowed
                                ? 'Try a shorter search, or clear the filters.'
                                : 'Uploads show up here as soon as someone shares.'}
                        </p>
                    </>
                }
            />
            {dialog}
        </>
    );
}
