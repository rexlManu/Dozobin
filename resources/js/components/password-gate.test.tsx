/** @vitest-environment jsdom */

import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import { PasswordGate } from '@/components/password-gate';

vi.mock('@inertiajs/react', () => ({
    router: { reload: vi.fn() },
    usePage: () => ({ props: { serverNow: 0 } }),
}));

vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);

afterEach(() => {
    document.body.innerHTML = '';
});

it.each([
    [422, 'That password did not fit'],
    [429, 'Too many tries. Wait a minute'],
    [500, 'The password was not checked'],
])('explains a %i answer honestly', async (status, message) => {
    vi.stubGlobal(
        'fetch',
        vi.fn(async () => Response.json({}, { status })),
    );
    const page = document.body.appendChild(document.createElement('div'));

    await act(async () =>
        createRoot(page).render(
            <PasswordGate kind="paste" shareId="abc" expiresAt={null} />,
        ),
    );
    await act(async () =>
        page
            .querySelector('form')
            ?.dispatchEvent(
                new Event('submit', { bubbles: true, cancelable: true }),
            ),
    );

    expect(page.querySelector('[role="alert"]')?.textContent).toContain(
        message,
    );
});
