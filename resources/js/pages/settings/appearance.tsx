import { router, usePage } from '@inertiajs/react';
import { AppProviders } from '@/components/app-providers';
import { ChipGroup } from '@/components/chips';
import { SettingsCard, SettingsLayout } from '@/components/settings-layout';
import type { SharedPageProps } from '@/types';

function AppearanceContent() {
    const appearance = usePage<SharedPageProps>().props.appearance;

    return (
        <SettingsCard
            title="Appearance"
            description="System follows whatever the device is set to and changes with it."
        >
            <ChipGroup
                label="Appearance"
                value={appearance}
                options={[
                    { value: 'light', label: 'Light' },
                    { value: 'dark', label: 'Dark' },
                    { value: 'system', label: 'System' },
                ]}
                onChange={(value) =>
                    router.patch(
                        '/profile',
                        { appearance: value },
                        { preserveScroll: true },
                    )
                }
            />
        </SettingsCard>
    );
}

export default function AppearancePage() {
    return (
        <AppProviders>
            <SettingsLayout>
                <AppearanceContent />
            </SettingsLayout>
        </AppProviders>
    );
}
