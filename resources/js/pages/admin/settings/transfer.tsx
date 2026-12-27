import { AdminLayout, AdminPanel } from '@/components/admin-layout';
import {
    AdminSettingsField,
    AdminSettingsLayout,
    AdminSettingsNumber,
    useAdminSettings,
} from '@/components/admin-settings-layout';
import { AppProviders } from '@/components/app-providers';
import { Countdown } from '@/components/expiry';
import { useNow } from '@/hooks/use-now';
import { isTransferExpired, transferExpiresAt } from '@/lib/transfer-state';
import type { TransferSession } from '@/lib/types';

function TransferContent({ transfer }: { transfer: TransferSession | null }) {
    const now = useNow(30_000);
    const { draft, setDraft, shown } = useAdminSettings();
    const windowMs = draft.transferWindowHours * 60 * 60 * 1000;
    const live = transfer && !isTransferExpired(transfer, windowMs, now);

    return (
        <AdminPanel>
            <AdminSettingsNumber
                id="transfer-window"
                label="Inactivity window"
                unit="hours"
                hint="A session and all its items go this long after the last activity in it."
                error={shown('transferWindowHours')}
                value={draft.transferWindowHours}
                min={1}
                max={168}
                onChange={(value) => setDraft({ transferWindowHours: value })}
            />
            <AdminSettingsField label="Session on this device">
                <p className="flex min-h-10 flex-wrap items-center gap-x-2 text-[14px]">
                    {live ? (
                        <>
                            <span className="font-mono">{transfer.code}</span>
                            <span className="text-muted-foreground">
                                clears in
                            </span>
                            <Countdown
                                target={transferExpiresAt(transfer, windowMs)}
                            />
                        </>
                    ) : (
                        <span className="text-muted-foreground">
                            No session is running right now.
                        </span>
                    )}
                </p>
            </AdminSettingsField>
        </AdminPanel>
    );
}

export default function TransferPage({
    transfer,
}: {
    transfer: TransferSession | null;
}) {
    return (
        <AppProviders>
            <AdminLayout>
                <AdminSettingsLayout section="transfer">
                    <TransferContent transfer={transfer} />
                </AdminSettingsLayout>
            </AdminLayout>
        </AppProviders>
    );
}
