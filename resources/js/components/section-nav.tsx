import { useEffect, useRef } from 'react';
import { Link } from '@/lib/navigation';
import { cn } from '@/lib/utils';

/** True when `path` is `prefix` itself or a page below it. */
export function isUnder(path: string, prefix: string): boolean {
    return path === prefix || path.startsWith(`${prefix}/`);
}

/**
 * The underlined tabs below a page title, for the sections of Settings and
 * Administration. The row scrolls sideways when it does not fit, with the
 * active tab scrolled into view on load so a phone shows where you are.
 */
export function SectionNav({
    label,
    items,
    path,
}: {
    label: string;
    /** `badge` shows a small count, for example open reports. */
    items: { to: string; match?: string; label: string; badge?: number }[];
    path: string;
}) {
    const row = useRef<HTMLElement>(null);

    useEffect(() => {
        const element = row.current;
        const active = element?.querySelector('[aria-current="page"]');

        if (!element || !active || element.scrollWidth <= element.clientWidth) {
            return;
        }

        const box = active.getBoundingClientRect();
        const frame = element.getBoundingClientRect();
        element.scrollLeft += box.left - frame.left - 16;
    }, []);

    return (
        <nav
            ref={row}
            aria-label={label}
            className="-mx-4 [scrollbar-width:none] overflow-x-auto px-4 sm:mx-0 sm:px-0"
        >
            <div className="flex w-max min-w-full gap-5 border-b border-border">
                {items.map((item) => {
                    const active = isUnder(path, item.match ?? item.to);

                    return (
                        <Link
                            key={item.to}
                            to={item.to}
                            aria-current={active ? 'page' : undefined}
                            className={cn(
                                '-mb-px inline-flex h-11 shrink-0 items-center gap-1.5 border-b-2 text-[14px] font-bold whitespace-nowrap transition-colors focus-visible:-outline-offset-2',
                                active
                                    ? 'border-lavender text-foreground'
                                    : 'border-transparent text-muted-foreground hover:text-foreground',
                            )}
                        >
                            {item.label}
                            {item.badge !== undefined && item.badge > 0 && (
                                <span
                                    aria-label={`${item.badge} open`}
                                    className="rounded-full bg-warn-soft px-1.5 text-[12px] leading-[18px] text-lamp tabular-nums"
                                >
                                    {item.badge}
                                </span>
                            )}
                        </Link>
                    );
                })}
            </div>
        </nav>
    );
}
