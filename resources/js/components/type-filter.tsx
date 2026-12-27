import type { ReactNode } from 'react';
import { CATEGORY_LABEL, CATEGORY_ORDER } from '@/lib/share-display';
import type { Category } from '@/lib/share-display';
import { cn } from '@/lib/utils';

/**
 * Filters a list of shares by type. More than one can be on, because "the
 * media" is images and video together. Types with nothing in them are left out,
 * unless they are on and have to be turned off again. On a phone the chips stay
 * on one line and scroll sideways.
 */
export function TypeFilter({
    counts,
    active,
    onChange,
    children,
}: {
    /** Taken before this filter applies, so toggling a chip never rewrites the numbers. */
    counts: Partial<Record<Category, number>>;
    active: Category[];
    onChange: (next: Category[]) => void;
    /** Sits after the chips, below them on a phone, for example a button that clears all filters. */
    children?: ReactNode;
}) {
    const chip = (on: boolean) =>
        cn(
            'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md border px-3 text-[14px] font-bold transition-colors focus-visible:-outline-offset-2',
            on
                ? 'border-lavender/60 bg-lavender-soft text-foreground'
                : 'border-border text-muted-foreground hover:border-border-strong hover:text-foreground',
        );

    return (
        <div className="flex flex-wrap items-center gap-1.5">
            <div
                role="group"
                aria-label="Filter by type"
                className="-mx-4 flex max-w-[100vw] [scrollbar-width:none] items-center gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:max-w-full sm:flex-wrap sm:px-0"
            >
                <button
                    type="button"
                    aria-pressed={active.length === 0}
                    onClick={() => onChange([])}
                    className={chip(active.length === 0)}
                >
                    All
                </button>
                {CATEGORY_ORDER.map((key) => {
                    const count = counts[key] ?? 0;
                    const on = active.includes(key);

                    if (count === 0 && !on) {
                        return null;
                    }

                    return (
                        <button
                            key={key}
                            type="button"
                            aria-pressed={on}
                            onClick={() =>
                                onChange(
                                    on
                                        ? active.filter(
                                              (entry) => entry !== key,
                                          )
                                        : [...active, key],
                                )
                            }
                            className={chip(on)}
                        >
                            {CATEGORY_LABEL[key]}
                            <span className="text-[12px] text-muted-foreground tabular-nums">
                                {count}
                            </span>
                        </button>
                    );
                })}
            </div>
            {children}
        </div>
    );
}
