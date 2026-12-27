import { useForm } from '@inertiajs/react';
import {
    AdminSettingsField,
    AdminSettingsNumber,
    AdminSettingsSwitch,
} from '@/components/admin-settings-layout';
import { AppProviders } from '@/components/app-providers';
import { InstallShell } from '@/components/install-shell';
import { Button } from '@/components/ui/button';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { EXPIRATION_LABEL } from '@/lib/format';
import type { AdminConfig, ExpirationKey } from '@/lib/types';

/**
 * A subset on purpose. The wizard asks the questions whose wrong answer is
 * embarrassing on day one (who may upload, how big, how long) and leaves the
 * rest at its defaults for Administration.
 */
function SettingsContent({ defaults }: { defaults: AdminConfig }) {
    const form = useForm<AdminConfig>({ ...defaults });
    const { data, setData, errors } = form;

    return (
        <InstallShell
            step="settings"
            title="Set the ground rules"
            intro="These apply to everyone on this installation. You can change all of them later in Administration."
        >
            <form
                onSubmit={(event) => {
                    event.preventDefault();
                    form.post('/install/settings');
                }}
                className="flex flex-col gap-6"
            >
                <div className="divide-y divide-border rounded-lg border border-border">
                    <AdminSettingsSwitch
                        id="install-guest-sharing"
                        label="Guests may create shares"
                        hint="When off, Guests are asked to sign in. Transfer Sessions work either way."
                        checked={data.guestSharing}
                        onCheckedChange={(checked) =>
                            setData('guestSharing', checked)
                        }
                    />

                    <AdminSettingsField
                        label="Member registration"
                        error={errors.registration}
                    >
                        <RadioGroup
                            aria-label="Member registration"
                            value={data.registration}
                            onValueChange={(value) =>
                                setData(
                                    'registration',
                                    value as AdminConfig['registration'],
                                )
                            }
                            className="gap-1.5"
                        >
                            {(
                                [
                                    [
                                        'open',
                                        'Open',
                                        'Anyone can create an account.',
                                    ],
                                    [
                                        'invite',
                                        'Invite only',
                                        'New Members need a code from an administrator.',
                                    ],
                                    [
                                        'closed',
                                        'Closed',
                                        'No new accounts at all.',
                                    ],
                                ] as const
                            ).map(([value, label, hint]) => (
                                <label
                                    key={value}
                                    htmlFor={`install-reg-${value}`}
                                    className="flex cursor-pointer items-start gap-3 rounded-md border border-border px-3.5 py-2.5 transition-colors hover:border-border-strong has-data-[state=checked]:border-lavender/60 has-data-[state=checked]:bg-lavender-soft"
                                >
                                    <RadioGroupItem
                                        id={`install-reg-${value}`}
                                        value={value}
                                        className="mt-1"
                                    />
                                    <span>
                                        <span className="block font-bold">
                                            {label}
                                        </span>
                                        <span className="block text-[13px] text-muted-foreground">
                                            {hint}
                                        </span>
                                    </span>
                                </label>
                            ))}
                        </RadioGroup>
                    </AdminSettingsField>

                    <AdminSettingsField
                        label="Default expiration for Guests"
                        htmlFor="install-guest-default"
                        error={errors.guestDefaultExpiration}
                    >
                        <Select
                            value={data.guestDefaultExpiration}
                            onValueChange={(value) =>
                                setData(
                                    'guestDefaultExpiration',
                                    value as ExpirationKey,
                                )
                            }
                        >
                            <SelectTrigger
                                id="install-guest-default"
                                className="w-full sm:w-[12rem]"
                            >
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {data.guestExpirations.map((key) => (
                                    <SelectItem key={key} value={key}>
                                        {EXPIRATION_LABEL[key]}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </AdminSettingsField>

                    <AdminSettingsField
                        label="Default expiration for Members"
                        htmlFor="install-member-default"
                        error={errors.memberDefaultExpiration}
                    >
                        <Select
                            value={data.memberDefaultExpiration}
                            onValueChange={(value) =>
                                setData(
                                    'memberDefaultExpiration',
                                    value as ExpirationKey,
                                )
                            }
                        >
                            <SelectTrigger
                                id="install-member-default"
                                className="w-full sm:w-[12rem]"
                            >
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {data.memberExpirations.map((key) => (
                                    <SelectItem key={key} value={key}>
                                        {EXPIRATION_LABEL[key]}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </AdminSettingsField>

                    <AdminSettingsNumber
                        id="install-max-upload"
                        label="Maximum upload size"
                        unit="MB per file"
                        error={errors.maxUploadMb}
                        value={data.maxUploadMb}
                        min={1}
                        onChange={(value) => setData('maxUploadMb', value)}
                    />

                    <AdminSettingsNumber
                        id="install-default-quota"
                        label="Default Member quota"
                        unit="MB"
                        hint="Applies to accounts created from here on."
                        error={errors.defaultQuotaMb}
                        value={data.defaultQuotaMb}
                        min={1}
                        onChange={(value) => setData('defaultQuotaMb', value)}
                    />

                    <AdminSettingsNumber
                        id="install-transfer-window"
                        label="Transfer Session inactivity window"
                        unit="hours"
                        hint="A Transfer Session and its items are deleted this long after the last activity."
                        error={errors.transferWindowHours}
                        value={data.transferWindowHours}
                        min={1}
                        max={168}
                        onChange={(value) =>
                            setData('transferWindowHours', value)
                        }
                    />

                    <AdminSettingsSwitch
                        id="install-malware-scanning"
                        label="Scan new File Shares for malware"
                        hint="Needs a reachable clamd service. Leave this off if you do not run one yet."
                        checked={data.malwareScanningEnabled}
                        onCheckedChange={(checked) =>
                            setData('malwareScanningEnabled', checked)
                        }
                        error={errors.malwareScanningEnabled}
                    />
                </div>

                <div>
                    <Button type="submit" size="lg" disabled={form.processing}>
                        Finish installation
                    </Button>
                </div>
            </form>
        </InstallShell>
    );
}

export default function InstallSettingsPage({
    defaults,
}: {
    defaults: AdminConfig;
}) {
    return (
        <AppProviders>
            <SettingsContent defaults={defaults} />
        </AppProviders>
    );
}
