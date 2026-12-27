import { Check } from '@phosphor-icons/react';
import type { ReactNode } from 'react';
import { Wordmark } from '@/components/brand';
import { NightCity, NightSky } from '@/components/night-sky';
import type { InstallStepKey } from '@/lib/types';
import { cn } from '@/lib/utils';

const STEPS: { key: InstallStepKey; label: string }[] = [
    { key: 'database', label: 'Database' },
    { key: 'account', label: 'Administrator' },
    { key: 'settings', label: 'Settings' },
];

/** The three installer steps: done in mint, current in lavender. */
function Steps({ current }: { current: InstallStepKey }) {
    const currentIndex = STEPS.findIndex((step) => step.key === current);

    return (
        <ol aria-label="Installation steps" className="flex flex-wrap gap-1.5">
            {STEPS.map((step, index) => {
                const done = index < currentIndex;
                const active = index === currentIndex;

                return (
                    <li
                        key={step.key}
                        aria-current={active ? 'step' : undefined}
                        className={cn(
                            'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[13px] font-bold',
                            active
                                ? 'border-lavender/60 bg-lavender-soft text-foreground'
                                : done
                                  ? 'border-transparent bg-mint-soft text-mint'
                                  : 'border-border text-muted-foreground',
                        )}
                    >
                        {done ? (
                            <Check
                                weight="bold"
                                aria-hidden
                                className="size-3.5"
                            />
                        ) : (
                            <span aria-hidden className="tabular-nums">
                                {index + 1}
                            </span>
                        )}
                        {step.label}
                        {done && <span className="sr-only">(done)</span>}
                    </li>
                );
            })}
        </ol>
    );
}

export function InstallShell({
    step,
    title,
    intro,
    children,
}: {
    step: InstallStepKey;
    title: string;
    intro: string;
    children: ReactNode;
}) {
    return (
        <div className="relative isolate flex min-h-[100dvh] flex-col">
            <NightSky />
            <main className="mx-auto w-full max-w-[44rem] flex-1 px-4 py-8 sm:py-12">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
                    <Wordmark />
                    <Steps current={step} />
                </div>

                <section className="rounded-xl border border-border bg-card p-5 sm:p-7">
                    <h1 className="text-[24px] leading-tight font-bold text-balance">
                        {title}
                    </h1>
                    <p className="mt-1.5 max-w-[60ch] text-muted-foreground">
                        {intro}
                    </p>
                    <div className="mt-6 flex flex-col gap-6">{children}</div>
                </section>
            </main>
            <NightCity />
        </div>
    );
}
