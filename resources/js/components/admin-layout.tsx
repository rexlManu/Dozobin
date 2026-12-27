import { router, usePage } from '@inertiajs/react';
import { ArrowUpRight, X } from '@phosphor-icons/react';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { AppShell } from '@/components/app-shell';
import { SectionNav } from '@/components/section-nav';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { SharedPageProps } from '@/types';

/** Top-level sections. `match` is the path prefix that marks the tab active. */
const NAV = [
    { to: '/admin/users', match: '/admin/users', label: 'Users' },
    { to: '/admin/invites', match: '/admin/invites', label: 'Invites' },
    { to: '/admin/uploads', match: '/admin/uploads', label: 'Uploads' },
    // "Sessions" rather than "Transfer sessions", because Settings already has
    // a tab by that name. The page heading for screen readers says it in full.
    { to: '/admin/sessions', match: '/admin/sessions', label: 'Sessions' },
    { to: '/admin/reports', match: '/admin/reports', label: 'Reports' },
    {
        to: '/admin/settings/access',
        match: '/admin/settings',
        label: 'Settings',
    },
];

export type TagTone = 'mint' | 'lavender' | 'lamp' | 'danger' | 'muted';

const TAG_TONE: Record<TagTone, string> = {
    mint: 'bg-mint-soft text-mint',
    lavender: 'bg-lavender-soft text-lavender',
    lamp: 'bg-warn-soft text-lamp',
    danger: 'bg-destructive-soft text-destructive',
    muted: 'bg-sunken text-muted-foreground',
};

/**
 * A status said in a word on a tinted fill, so state never rests on color
 * alone. Used by every admin table: account status, invite state, scans.
 */
export function Tag({
    tone,
    title,
    className,
    children,
}: {
    tone: TagTone;
    title?: string;
    className?: string;
    children: ReactNode;
}) {
    return (
        <span
            title={title}
            className={cn(
                'inline-flex items-center gap-1 rounded-sm px-2 py-0.5 text-[12px] font-bold whitespace-nowrap',
                TAG_TONE[tone],
                className,
            )}
        >
            {children}
        </span>
    );
}

/** A meter for "used of allowed": quota on users, uses on invites. */
export function Meter({ ratio, full }: { ratio: number; full: boolean }) {
    return (
        <span className="block h-1.5 w-full overflow-hidden rounded-full bg-sunken">
            <span
                className={cn(
                    'block h-full rounded-full',
                    full ? 'bg-destructive' : 'bg-lavender',
                )}
                style={{ width: `${Math.max(3, ratio * 100)}%` }}
            />
        </span>
    );
}

/**
 * One panel with an optional title row. Everything inside is split by
 * hairlines, so rows bring their own padding (`px-5`) and no border.
 */
export function AdminPanel({
    title,
    count,
    action,
    children,
}: {
    title?: ReactNode;
    /** Shown muted behind the title, for a panel that lists things. */
    count?: number;
    action?: ReactNode;
    children: ReactNode;
}) {
    return (
        <section className="min-w-0 divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
            {title && (
                <div className="flex min-h-13 flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-2.5">
                    <h3 className="text-[17px] font-bold">
                        {title}
                        {count !== undefined && (
                            <span className="ml-1.5 text-muted-foreground tabular-nums">
                                {count}
                            </span>
                        )}
                    </h3>
                    {action}
                </div>
            )}
            {children}
        </section>
    );
}

function UpdateNotice() {
    const update = usePage<SharedPageProps>().props.update;
    const [dismissing, setDismissing] = useState(false);

    if (
        update === null ||
        !update.updateAvailable ||
        update.dismissed ||
        update.latestVersion === null ||
        update.releaseUrl === null
    ) {
        return null;
    }

    return (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg bg-lavender-soft py-2 pr-2 pl-4 text-[14px]">
            <ArrowUpRight
                aria-hidden
                weight="bold"
                className="size-4 shrink-0 text-lavender"
            />
            <p className="min-w-0">
                <span className="font-bold">
                    Dōzobin {update.latestVersion} is out.
                </span>{' '}
                <span className="text-muted-foreground">
                    This server runs {update.currentVersion}.
                </span>
            </p>
            <a
                href={update.releaseUrl}
                target="_blank"
                rel="noreferrer"
                className="font-bold text-lavender underline underline-offset-4"
            >
                View release
            </a>
            <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                disabled={dismissing}
                className="ml-auto"
                aria-label={`Dismiss the ${update.latestVersion} update notice`}
                onClick={() => {
                    setDismissing(true);
                    router.post(
                        '/admin/update-notice/dismiss',
                        { version: update.latestVersion },
                        {
                            preserveScroll: true,
                            onFinish: () => setDismissing(false),
                        },
                    );
                }}
            >
                <X aria-hidden />
            </Button>
        </div>
    );
}

/**
 * Frame for every admin page: the title and section tabs, then the
 * update notice. The nav sits on top rather than in a sidebar so wide
 * tables get the full rail. Settings pages add their own menu
 * (`AdminSettingsFrame`).
 */
export function AdminLayout({ children }: { children: ReactNode }) {
    const path = usePage().url.split('?')[0];
    const openReports = usePage<SharedPageProps>().props.openReports;

    return (
        <AppShell
            head={
                <div className="grid gap-2">
                    <h1 className="page-title">Administration</h1>
                    <SectionNav
                        label="Administration"
                        items={NAV.map((item) =>
                            item.to === '/admin/reports'
                                ? { ...item, badge: openReports ?? 0 }
                                : item,
                        )}
                        path={path}
                    />
                </div>
            }
        >
            <div className="rail grid gap-5">
                <UpdateNotice />

                <div className="flex min-w-0 flex-col gap-5">{children}</div>
            </div>
        </AppShell>
    );
}
