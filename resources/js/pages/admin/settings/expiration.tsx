import { AdminLayout, AdminPanel } from '@/components/admin-layout';
import {
    AdminSettingsField,
    AdminSettingsLayout,
    AdminSettingsSwitch,
    useAdminSettings,
} from '@/components/admin-settings-layout';
import { AppProviders } from '@/components/app-providers';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { EXPIRATION_LABEL, EXPIRATION_ORDER } from '@/lib/format';
import type { ExpirationKey } from '@/lib/types';
import { cn } from '@/lib/utils';

/** Several windows can be on at once, so each chip toggles on its own. Looks like `ChipGroup`. */
function ExpirationChoices({
    value,
    onChange,
    label,
}: {
    value: ExpirationKey[];
    onChange: (next: ExpirationKey[]) => void;
    label: string;
}) {
    return (
        <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
            {EXPIRATION_ORDER.map((key) => {
                const on = value.includes(key);

                return (
                    <button
                        key={key}
                        type="button"
                        aria-pressed={on}
                        onClick={() =>
                            onChange(
                                on
                                    ? value.filter((k) => k !== key)
                                    : EXPIRATION_ORDER.filter(
                                          (k) => k === key || value.includes(k),
                                      ),
                            )
                        }
                        className={cn(
                            'inline-flex h-9 items-center rounded-md border px-3 text-[14px] font-bold transition-colors',
                            on
                                ? 'border-lavender/60 bg-lavender-soft text-foreground'
                                : 'border-border text-muted-foreground hover:border-border-strong hover:text-foreground',
                        )}
                    >
                        {EXPIRATION_LABEL[key]}
                    </button>
                );
            })}
        </div>
    );
}

function DefaultSelect({
    id,
    value,
    onChange,
}: {
    id: string;
    value: ExpirationKey;
    onChange: (next: ExpirationKey) => void;
}) {
    return (
        <Select
            value={value}
            onValueChange={(next) => onChange(next as ExpirationKey)}
        >
            <SelectTrigger id={id} className="w-full sm:w-[12rem]">
                <SelectValue />
            </SelectTrigger>
            <SelectContent>
                {EXPIRATION_ORDER.map((key) => (
                    <SelectItem key={key} value={key}>
                        {EXPIRATION_LABEL[key]}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
}

function ExpirationContent() {
    const { draft, setDraft, shown } = useAdminSettings();

    return (
        <>
            <AdminPanel title="Guests">
                <AdminSettingsField
                    label="Choices"
                    error={shown('guestExpirations')}
                >
                    <ExpirationChoices
                        label="Choices Guests get"
                        value={draft.guestExpirations}
                        onChange={(next) =>
                            setDraft({ guestExpirations: next })
                        }
                    />
                </AdminSettingsField>
                <AdminSettingsField
                    label="Default"
                    htmlFor="guest-default"
                    error={shown('guestDefaultExpiration')}
                >
                    <DefaultSelect
                        id="guest-default"
                        value={draft.guestDefaultExpiration}
                        onChange={(next) =>
                            setDraft({ guestDefaultExpiration: next })
                        }
                    />
                </AdminSettingsField>
                <AdminSettingsSwitch
                    id="guest-password"
                    label="Guests may set a password"
                    hint="Members always can."
                    checked={draft.guestPasswordProtection}
                    onCheckedChange={(checked) =>
                        setDraft({ guestPasswordProtection: checked })
                    }
                />
            </AdminPanel>

            <AdminPanel title="Members">
                <AdminSettingsField
                    label="Choices"
                    error={shown('memberExpirations')}
                >
                    <ExpirationChoices
                        label="Choices Members get"
                        value={draft.memberExpirations}
                        onChange={(next) =>
                            setDraft({ memberExpirations: next })
                        }
                    />
                </AdminSettingsField>
                <AdminSettingsField
                    label="Default"
                    htmlFor="member-default"
                    error={shown('memberDefaultExpiration')}
                >
                    <DefaultSelect
                        id="member-default"
                        value={draft.memberDefaultExpiration}
                        onChange={(next) =>
                            setDraft({ memberDefaultExpiration: next })
                        }
                    />
                </AdminSettingsField>
            </AdminPanel>
        </>
    );
}

export default function ExpirationPage() {
    return (
        <AppProviders>
            <AdminLayout>
                <AdminSettingsLayout section="expiration">
                    <ExpirationContent />
                </AdminSettingsLayout>
            </AdminLayout>
        </AppProviders>
    );
}
