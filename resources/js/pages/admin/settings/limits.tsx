import { AdminLayout, AdminPanel } from '@/components/admin-layout';
import {
    AdminSettingsLayout,
    AdminSettingsNumber,
    useAdminSettings,
} from '@/components/admin-settings-layout';
import { AppProviders } from '@/components/app-providers';
import { Link } from '@/lib/navigation';

function LimitsContent() {
    const { draft, setDraft, shown } = useAdminSettings();

    return (
        <AdminPanel>
            <AdminSettingsNumber
                id="default-quota"
                label="Default Member storage quota"
                unit="MB"
                hint={
                    <>
                        Applies to new accounts, and 0 means no limit. Set a
                        quota for one person under{' '}
                        <Link
                            to="/admin/users"
                            className="font-bold text-lavender underline underline-offset-4"
                        >
                            Users
                        </Link>
                        . Guest shares count against no quota.
                    </>
                }
                error={shown('defaultQuotaMb')}
                value={draft.defaultQuotaMb}
                min={0}
                onChange={(value) => setDraft({ defaultQuotaMb: value })}
            />
            <AdminSettingsNumber
                id="max-upload"
                label="Maximum upload size"
                unit="MB per file"
                error={shown('maxUploadMb')}
                value={draft.maxUploadMb}
                min={1}
                onChange={(value) => setDraft({ maxUploadMb: value })}
            />
        </AdminPanel>
    );
}

export default function LimitsPage() {
    return (
        <AppProviders>
            <AdminLayout>
                <AdminSettingsLayout section="limits">
                    <LimitsContent />
                </AdminSettingsLayout>
            </AdminLayout>
        </AppProviders>
    );
}
