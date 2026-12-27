/**
 * The Long night sky, fixed to the window behind the whole page. It is a
 * still image (`.night-sky` in app.css), so it costs no work after loading.
 * Only for pages where somebody arrives (see `AppShell scene`). Put it first
 * inside a `relative isolate` page frame.
 */
export function NightSky() {
    return (
        <div
            aria-hidden
            className="night-sky pointer-events-none fixed inset-x-0 top-0 -z-10 h-lvh"
        />
    );
}

/**
 * The city that ends every page with a sky. Put
 * it last in the page frame, in flow, so content never covers it.
 */
export function NightCity() {
    return (
        <div
            aria-hidden
            className="night-city pointer-events-none h-[130px] shrink-0 sm:h-[180px]"
        />
    );
}
