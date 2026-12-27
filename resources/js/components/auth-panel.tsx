import { Wordmark } from '@/components/brand';
import { NightCity, NightSky } from '@/components/night-sky';
import { Link } from '@/lib/navigation';

/** Bold, underlined link for the footer line under an auth card. */
export const authLinkClass =
    'font-bold text-foreground underline decoration-border-strong underline-offset-4 hover:decoration-foreground';

/** Centered sign-in, registration and reset card under the night sky. */
export function AuthPanel({
    title,
    intro,
    children,
    footer,
}: {
    title: string;
    intro: string;
    children: React.ReactNode;
    footer: React.ReactNode;
}) {
    return (
        <div className="relative isolate flex min-h-[100dvh] flex-col">
            <NightSky />
            <main className="mx-auto flex w-full max-w-[25rem] flex-1 flex-col justify-center px-4 py-10">
                <Link
                    to="/"
                    aria-label="Dōzobin home"
                    className="mx-auto mb-5 rounded-md"
                >
                    <Wordmark />
                </Link>
                <section className="rounded-xl border border-border bg-card p-5 sm:p-7">
                    <h1 className="text-[24px] leading-tight font-bold text-balance">
                        {title}
                    </h1>
                    <p className="mt-1.5 text-[14px] text-muted-foreground">
                        {intro}
                    </p>
                    <div className="mt-6">{children}</div>
                </section>
                <div className="mt-5 text-center text-[14px] text-muted-foreground">
                    {footer}
                </div>
            </main>
            <NightCity />
        </div>
    );
}
