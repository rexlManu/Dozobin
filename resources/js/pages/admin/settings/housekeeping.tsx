import { router } from '@inertiajs/react';
import { useMemo } from 'react';
import { toast } from 'sonner';
import { AdminLayout, AdminPanel } from '@/components/admin-layout';
import {
    AdminSettingsLayout,
    AdminSettingsNumber,
    AdminSettingsSwitch,
    useAdminSettings,
} from '@/components/admin-settings-layout';
import { AppProviders } from '@/components/app-providers';
import { useConfirm } from '@/components/confirm-dialog';
import { Button } from '@/components/ui/button';
import { useNow } from '@/hooks/use-now';
import type { Share } from '@/lib/types';

function HousekeepingContent({ shares }: { shares: Share[] }) {
    const { draft, setDraft, shown } = useAdminSettings();
    const { confirm, dialog } = useConfirm();
    const now = useNow(30_000);
    const guestShares = useMemo(
        () => shares.filter((s) => s.ownerId === null),
        [shares],
    );
    const cleanupCutoff =
        now === null
            ? Number.NEGATIVE_INFINITY
            : now - draft.payloadCleanupGraceHours * 60 * 60 * 1000;
    const expiredWithPayload = useMemo(
        () =>
            shares.filter(
                (share) =>
                    share.expiresAt !== null &&
                    share.expiresAt <= cleanupCutoff &&
                    !share.payloadDeletedAt &&
                    share.hasPayload !== false,
            ),
        [cleanupCutoff, shares],
    );

    const sweep = async (ids: string[], title: string, description: string) => {
        const ok = await confirm({
            title,
            description,
            confirmLabel: 'Delete them',
        });

        if (!ok) {
            return;
        }

        router.delete('/shares', {
            data: { ids },
            preserveScroll: true,
            onSuccess: () =>
                toast(
                    `Deleted ${ids.length} ${ids.length === 1 ? 'share' : 'shares'}`,
                ),
        });
    };

    const cleanExpiredPayloads = async () => {
        const ok = await confirm({
            title: `Clean ${expiredWithPayload.length} expired payloads?`,
            description:
                'The Share records and URLs stay in place. Only their stored files or paste bodies are removed.',
            confirmLabel: 'Queue cleanup',
        });

        if (!ok) {
            return;
        }

        router.post(
            '/admin/housekeeping/expired-share-payloads',
            {},
            {
                preserveScroll: true,
                onSuccess: () => toast('Expired payload cleanup queued'),
            },
        );
    };

    return (
        <>
            <AdminPanel>
                <AdminSettingsNumber
                    id="payload-grace"
                    label="Expired payload grace period"
                    unit="hours"
                    hint="0 means the next hourly cleanup run. Share records stay after cleanup."
                    error={shown('payloadCleanupGraceHours')}
                    value={draft.payloadCleanupGraceHours}
                    min={0}
                    max={8760}
                    onChange={(value) =>
                        setDraft({ payloadCleanupGraceHours: value })
                    }
                />

                <AdminSettingsSwitch
                    id="malware-scanning"
                    label="Scan new File Shares for malware"
                    hint="Needs a reachable clamd service. Files stay downloadable while a scan is pending or fails."
                    error={shown('malwareScanningEnabled')}
                    checked={draft.malwareScanningEnabled}
                    onCheckedChange={(checked) =>
                        setDraft({ malwareScanningEnabled: checked })
                    }
                />
            </AdminPanel>

            <AdminPanel title="Clean up now">
                <div className="flex items-center gap-3 px-5 py-3.5">
                    <div className="min-w-0 flex-1">
                        <p className="font-bold">Delete every Guest share</p>
                        <p className="text-[13px] text-muted-foreground">
                            {guestShares.length} on this installation now.
                        </p>
                    </div>
                    <Button
                        variant="destructive"
                        size="sm"
                        disabled={guestShares.length === 0}
                        onClick={() =>
                            void sweep(
                                guestShares.map((s) => s.id),
                                `Delete ${guestShares.length} Guest shares?`,
                                'Every link a Guest handed out stops working right away. Nobody is warned first.',
                            )
                        }
                    >
                        Delete
                    </Button>
                </div>

                <div className="flex items-center gap-3 px-5 py-3.5">
                    <div className="min-w-0 flex-1">
                        <p className="font-bold">Clean expired payloads</p>
                        <p className="text-[13px] text-muted-foreground">
                            {expiredWithPayload.length} are past expiry and the
                            grace period.
                        </p>
                    </div>
                    <Button
                        variant="destructive"
                        size="sm"
                        disabled={expiredWithPayload.length === 0}
                        onClick={() => void cleanExpiredPayloads()}
                    >
                        Queue cleanup
                    </Button>
                </div>
            </AdminPanel>
            {dialog}
        </>
    );
}

export default function HousekeepingPage({ shares }: { shares: Share[] }) {
    return (
        <AppProviders>
            <AdminLayout>
                <AdminSettingsLayout section="housekeeping">
                    <HousekeepingContent shares={shares} />
                </AdminSettingsLayout>
            </AdminLayout>
        </AppProviders>
    );
}
