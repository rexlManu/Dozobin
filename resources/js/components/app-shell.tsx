import { router, usePage } from '@inertiajs/react';
import {
    ArrowsLeftRight,
    Eye,
    Gear,
    SignOut,
    Stack,
    UploadSimple,
    Wrench,
} from '@phosphor-icons/react';
import { Wordmark } from '@/components/brand';
import { NightCity, NightSky } from '@/components/night-sky';
import { SiteFooter } from '@/components/site-footer';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useScrolled } from '@/hooks/use-scrolled';
import { initials } from '@/lib/format';
import { Link, NavLink, useLocation, useNavigate } from '@/lib/navigation';
import { cn } from '@/lib/utils';
import type { SharedPageProps } from '@/types';

interface NavItem {
    to: string;
    label: string;
    icon: React.ComponentType<{
        className?: string;
        weight?: 'regular' | 'fill';
    }>;
}

function navItems(role: 'guest' | 'member' | 'admin'): NavItem[] {
    const items: NavItem[] = [{ to: '/', label: 'Send', icon: UploadSimple }];

    if (role !== 'guest') {
        items.push({ to: '/library', label: 'Library', icon: Stack });
    }

    items.push({ to: '/transfer', label: 'Transfer', icon: ArrowsLeftRight });

    if (role === 'admin') {
        items.push({ to: '/admin', label: 'Admin', icon: Wrench });
    }

    return items;
}

function AccountMenu() {
    const account = usePage<SharedPageProps>().props.auth.user;
    const navigate = useNavigate();

    if (!account) {
        return (
            // One bordered control, one plain link. Two buttons side by side was half
            // the reason the header read as a row of loose chips.
            <div className="flex items-center gap-3.5">
                <Link
                    to="/register"
                    className="hidden text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground sm:block"
                >
                    Create account
                </Link>
                <Button variant="outline" size="sm" asChild>
                    <Link to="/signin">Sign in</Link>
                </Button>
            </div>
        );
    }

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <button
                    type="button"
                    aria-label={`Account menu for ${account.name}`}
                    className="flex items-center gap-2 rounded-md py-1 pr-1 pl-1 font-bold transition-colors hover:bg-white/8 aria-expanded:bg-white/8 sm:pr-2.5"
                >
                    <Avatar className="size-7">
                        <AvatarImage src={account.avatarSrc} alt="" />
                        <AvatarFallback className="text-[11px]">
                            {initials(account.name)}
                        </AvatarFallback>
                    </Avatar>
                    <span className="hidden text-[14px] sm:inline">
                        {account.name.split(' ')[0]}
                    </span>
                </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" sideOffset={8} className="w-72">
                <div className="flex items-center gap-3 px-2.5 pt-2 pb-2.5">
                    <Avatar className="size-11">
                        <AvatarImage src={account.avatarSrc} alt="" />
                        <AvatarFallback className="text-[14px]">
                            {initials(account.name)}
                        </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                        <p className="truncate font-bold">{account.name}</p>
                        <p className="truncate text-[13px] text-muted-foreground">
                            {account.email}
                        </p>
                    </div>
                    {account.role === 'admin' && (
                        <span className="rounded-sm bg-sunken px-2 py-0.5 text-[12px] font-bold text-muted-foreground">
                            Admin
                        </span>
                    )}
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => navigate('/library')}>
                    <Stack /> Library
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => navigate('/settings')}>
                    <Gear /> Settings
                </DropdownMenuItem>
                {account.role === 'admin' && (
                    <DropdownMenuItem onSelect={() => navigate('/admin')}>
                        <Wrench /> Administration
                    </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                    className="text-muted-foreground"
                    onSelect={() => {
                        router.post('/logout');
                    }}
                >
                    <SignOut /> Sign out
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

/**
 * One line of a fixed height (`--banner` on the page frame), because pages that
 * fill the window subtract it. Quiet on
 * purpose: it is on screen everywhere at once, and the accent belongs to the
 * one act a page is for.
 */
function ImpersonationBanner() {
    const { user: viewing, impersonator } =
        usePage<SharedPageProps>().props.auth;

    if (!impersonator || !viewing) {
        return null;
    }

    return (
        <div className="relative z-40 shrink-0 bg-sunken">
            <div className="rail flex h-(--banner) items-center gap-3">
                <Eye
                    weight="fill"
                    className="size-4 shrink-0 text-muted-foreground"
                />
                <p className="truncate text-[13px]">
                    Viewing as{' '}
                    <span className="font-medium">{viewing.name}</span>
                </p>
                <p className="truncate text-[12px] text-muted-foreground max-sm:hidden">
                    actions are applied as this account
                </p>
                <Button
                    variant="outline"
                    size="sm"
                    className="ml-auto"
                    onClick={() => {
                        router.delete('/impersonation');
                    }}
                >
                    Return to {impersonator.name.split(' ')[0]}
                </Button>
            </div>
        </div>
    );
}

/**
 * The frame of every page: header, title, body, footer. `scene` puts the
 * painted night behind it and is for pages where somebody arrives (Send, the
 * Transfer lobby, a locked or expired share). Pages for working and reading
 * stay on the plain ground, so nothing competes with the content.
 */
export function AppShell({
    children,
    variant = 'app',
    scene = false,
    head,
}: {
    children: React.ReactNode;
    variant?: 'app' | 'public';
    scene?: boolean;
    /** The page title block, above the body. */
    head?: React.ReactNode;
}) {
    const { user: account, impersonator } =
        usePage<SharedPageProps>().props.auth;
    const role = account?.role ?? 'guest';
    const { pathname } = useLocation();
    const items = navItems(role);
    const showNav = variant === 'app';
    const scrolled = useScrolled();

    return (
        <div
            className={cn(
                'relative isolate flex min-h-[100dvh] flex-col',
                account && impersonator ? '[--banner:3rem]' : '[--banner:0rem]',
            )}
        >
            {scene && <NightSky />}

            <header
                className={cn(
                    'sticky top-0 z-30 border-b transition-colors duration-200',
                    scene && !scrolled
                        ? 'border-transparent'
                        : 'border-border bg-background',
                )}
            >
                <ImpersonationBanner />
                <div className="rail flex h-14 items-center gap-6">
                    <Link to="/" className="rounded-md">
                        <Wordmark />
                    </Link>

                    {showNav && (
                        <nav
                            aria-label="Main"
                            className="hidden items-center gap-1 md:flex"
                        >
                            {items.map((item) => (
                                <NavLink
                                    key={item.to}
                                    to={item.to}
                                    end={item.to === '/'}
                                    className={({ isActive }) =>
                                        cn(
                                            'rounded-md px-3 py-1.5 text-[14px] font-bold transition-colors',
                                            isActive
                                                ? 'bg-lavender-soft text-foreground'
                                                : 'text-muted-foreground hover:text-foreground',
                                        )
                                    }
                                >
                                    {item.label}
                                </NavLink>
                            ))}
                        </nav>
                    )}

                    <div className="ml-auto flex shrink-0 items-center gap-2">
                        {variant === 'public' && (
                            <Button variant="ghost" size="sm" asChild>
                                <Link to="/">Open Dōzobin</Link>
                            </Button>
                        )}
                        {showNav && <AccountMenu />}
                    </div>
                </div>
            </header>

            <main className="flex-1 pt-6 pb-16 sm:pt-9">
                {head && <div className="rail pb-6">{head}</div>}
                {children}
            </main>

            {scene && <NightCity />}
            <SiteFooter phoneNav={showNav} />

            {showNav && (
                <nav className="pb-safe fixed inset-x-0 bottom-0 z-30 grid grid-flow-col gap-1 border-t border-border bg-background px-2 pt-1.5 md:hidden">
                    {items.map((item) => {
                        const active =
                            item.to === '/'
                                ? pathname === '/'
                                : pathname.startsWith(item.to);

                        return (
                            <Link
                                key={item.to}
                                to={item.to}
                                aria-current={active ? 'page' : undefined}
                                className={cn(
                                    'mb-1.5 flex flex-col items-center gap-0.5 rounded-md py-1.5 text-[12px] font-bold transition-colors',
                                    active
                                        ? 'text-lavender'
                                        : 'text-muted-foreground',
                                )}
                            >
                                <item.icon
                                    weight={active ? 'fill' : 'regular'}
                                    className="size-5"
                                />
                                {item.label}
                            </Link>
                        );
                    })}
                </nav>
            )}
        </div>
    );
}
