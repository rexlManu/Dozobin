import { router } from '@inertiajs/react';
import { WarningCircle } from '@phosphor-icons/react';
import { useState } from 'react';
import { ExpiryLabel } from '@/components/expiry';
import { StateNote } from '@/components/state-note';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ApiError, requestJson } from '@/lib/api';

/** Says what went wrong. Only a 422 means the password itself was wrong. */
function unlockProblem(error: unknown, tries: number): string {
    const status = error instanceof ApiError ? error.status : null;

    if (status === 429) {
        return 'Too many tries. Wait a minute, then try again.';
    }

    if (status !== 422) {
        return 'That did not work. The password was not checked, so try again.';
    }

    return tries >= 3
        ? 'Still not right. After a few more tries you have to wait a minute.'
        : 'That password did not fit. Check for a space at the end.';
}

/** Asks for a share's password. Shows nothing about the contents until it matches. */
export function PasswordGate({
    kind,
    shareId,
    expiresAt,
}: {
    kind: 'file' | 'paste';
    shareId: string;
    expiresAt: number | null;
}) {
    const [value, setValue] = useState('');
    const [tries, setTries] = useState(0);
    const [problem, setProblem] = useState<string | null>(null);

    const unlock = async () => {
        try {
            await requestJson(`/shares/${shareId}/unlock`, {
                method: 'POST',
                body: JSON.stringify({ password: value }),
            });
            router.reload({ only: ['share', 'unlocked'] });
        } catch (error) {
            setProblem(unlockProblem(error, tries + 1));
            setTries(tries + 1);
        }
    };

    return (
        <StateNote
            mood={problem ? 'wow' : 'calm'}
            title={`This ${kind === 'file' ? 'file' : 'text'} is locked`}
        >
            <p className="text-muted-foreground">
                The sender added a password. Ask them for it, then type it here.
            </p>
            <form
                className="grid w-full gap-3 text-left"
                onSubmit={(event) => {
                    event.preventDefault();
                    void unlock();
                }}
            >
                <label htmlFor="share-password" className="sr-only">
                    Password
                </label>
                <Input
                    id="share-password"
                    type="password"
                    autoFocus
                    autoComplete="off"
                    placeholder="Password"
                    required
                    aria-invalid={problem !== null}
                    aria-describedby={
                        problem ? 'share-password-error' : undefined
                    }
                    value={value}
                    onChange={(event) => {
                        setValue(event.target.value);
                        setProblem(null);
                    }}
                />
                {problem && (
                    <p
                        id="share-password-error"
                        role="alert"
                        className="flex items-start gap-1.5 text-[14px] text-destructive"
                    >
                        <WarningCircle
                            weight="fill"
                            className="mt-0.5 size-4 shrink-0"
                        />
                        {problem}
                    </p>
                )}
                <Button type="submit">Open</Button>
            </form>
            <ExpiryLabel expiresAt={expiresAt} className="text-[13px]" />
        </StateNote>
    );
}
