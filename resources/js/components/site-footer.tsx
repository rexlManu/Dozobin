import { usePage } from '@inertiajs/react';
import { ArrowUpRight } from '@phosphor-icons/react';
import { useOrigin } from '@/hooks/use-origin';
import { Link } from '@/lib/navigation';
import { cn } from '@/lib/utils';
import type { SharedPageProps } from '@/types';

/** A Share URL path: `/s/<slug>` or `/p/<slug>`. */
const SHARE_PATH = /^\/[sp]\/[A-Za-z0-9]+$/;

/**
 * One quiet line at the end of every page: the legal pages, the takedown form
 * and the source. On a share page, "Report content" carries that page's link.
 */
export function SiteFooter({
    phoneNav = true,
}: {
    /** Leave room for the phone's bottom nav. */
    phoneNav?: boolean;
}) {
    const page = usePage<SharedPageProps>();
    const { name, serverNow, sourceUrl } = page.props;
    const origin = useOrigin('');
    const path = page.url.split('?')[0];
    const report =
        SHARE_PATH.test(path) && origin !== ''
            ? `/takedown?url=${encodeURIComponent(origin + path)}`
            : '/takedown';

    const links = [
        { to: '/terms', label: 'Terms' },
        { to: '/privacy', label: 'Privacy' },
        { to: report, label: 'Report content' },
    ];

    const linkClass = 'transition-colors hover:text-foreground';

    return (
        <footer
            className={cn(
                'border-t border-border bg-background',
                phoneNav && 'pb-20 md:pb-0',
            )}
        >
            <div className="rail flex flex-wrap items-center gap-x-6 gap-y-2.5 py-5 text-[13px] text-muted-foreground">
                <span className="max-sm:w-full">
                    © {new Date(serverNow).getFullYear()} {name}
                </span>
                <nav
                    aria-label="Legal"
                    className="flex flex-wrap gap-x-5 gap-y-2.5"
                >
                    {links.map((link) => (
                        <Link
                            key={link.label}
                            to={link.to}
                            className={linkClass}
                        >
                            {link.label}
                        </Link>
                    ))}
                </nav>
                <a
                    href={sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className={cn(
                        'inline-flex items-center gap-1 sm:ml-auto',
                        linkClass,
                    )}
                >
                    Source code
                    <ArrowUpRight aria-hidden className="size-3.5" />
                </a>
            </div>
        </footer>
    );
}
