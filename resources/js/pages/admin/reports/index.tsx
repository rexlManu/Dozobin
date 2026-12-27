import { router, usePage } from '@inertiajs/react';
import { ArrowSquareOut, Trash } from '@phosphor-icons/react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { AdminLayout, AdminPanel, Tag } from '@/components/admin-layout';
import { AppProviders } from '@/components/app-providers';
import { ChipGroup } from '@/components/chips';
import { useConfirm } from '@/components/confirm-dialog';
import { Dozo } from '@/components/dozo';
import { Button } from '@/components/ui/button';
import { useNow } from '@/hooks/use-now';
import { TAKEDOWN_REASON_LABEL, relativeTime } from '@/lib/format';
import type { TakedownRequest, TakedownStatus } from '@/lib/types';
import type { SharedPageProps } from '@/types';

interface ReportsPageProps extends SharedPageProps {
    reports: TakedownRequest[];
}

const STATUS_LABEL: Record<TakedownStatus, string> = {
    open: 'Open',
    resolved: 'Resolved',
    dismissed: 'Dismissed',
};

type Filter = 'open' | 'handled' | 'all';

function update(
    report: TakedownRequest,
    status: TakedownStatus,
    removeShare = false,
) {
    router.patch(
        `/admin/reports/${report.id}`,
        { status, remove_share: removeShare },
        {
            preserveScroll: true,
            onSuccess: () =>
                toast(
                    removeShare
                        ? 'Share removed, report resolved'
                        : `Report ${status === 'open' ? 'opened again' : status}`,
                ),
        },
    );
}

/** What the link points to: the live share, or why there is none. */
function Target({ report }: { report: TakedownRequest }) {
    const { share } = report;

    return (
        <div className="grid gap-0.5">
            <a
                href={report.shareUrl}
                target="_blank"
                rel="noreferrer"
                className="flex w-fit max-w-full min-w-0 items-center gap-1.5 font-mono text-[13px] text-lavender hover:underline"
            >
                <span className="truncate">{report.shareUrl}</span>
                <ArrowSquareOut aria-hidden className="size-3.5 shrink-0" />
            </a>
            <p className="text-[13px] text-muted-foreground">
                {share === null
                    ? report.status === 'resolved'
                        ? 'The share is gone.'
                        : 'No share on this site matches this link.'
                    : [
                          share.kind === 'paste' ? 'Paste' : 'File',
                          share.name,
                          share.owner ? `by ${share.owner}` : 'by a Guest',
                          share.state !== 'ready' ? share.state : null,
                      ]
                          .filter(Boolean)
                          .join(' · ')}
            </p>
        </div>
    );
}

function ReportRow({
    report,
    now,
    mixed,
    onRemove,
}: {
    report: TakedownRequest;
    now: number;
    /** The list also holds handled reports, so an open one has to say so. */
    mixed: boolean;
    onRemove: (report: TakedownRequest) => void;
}) {
    const open = report.status === 'open';

    return (
        <article className="grid gap-x-8 gap-y-4 px-5 py-5 sm:grid-cols-[minmax(0,1fr)_auto]">
            <div className="grid min-w-0 gap-2.5">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <h3 className="font-bold">
                        {TAKEDOWN_REASON_LABEL[report.reason]}
                    </h3>
                    {open && mixed && (
                        <Tag tone="lamp">{STATUS_LABEL.open}</Tag>
                    )}
                    <span className="text-[13px] text-muted-foreground">
                        {relativeTime(report.createdAt, now)}
                    </span>
                </div>

                <Target report={report} />

                <p className="max-w-[70ch] break-words whitespace-pre-wrap">
                    {report.details}
                </p>

                <p className="flex flex-wrap gap-x-2 text-[13px] text-muted-foreground">
                    <span>From {report.reporterName ?? 'no name given'}</span>
                    <a
                        href={`mailto:${report.reporterEmail}`}
                        className="break-all text-foreground/85 underline decoration-border-strong underline-offset-4 hover:text-foreground"
                    >
                        {report.reporterEmail}
                    </a>
                    {!open && (
                        <span>
                            · {STATUS_LABEL[report.status]}
                            {report.handledBy ? ` by ${report.handledBy}` : ''}
                            {report.handledAt !== null &&
                                ` ${relativeTime(report.handledAt, now)}`}
                        </span>
                    )}
                </p>
            </div>

            <div className="flex flex-wrap items-start gap-1.5">
                {open ? (
                    <>
                        {report.share && (
                            <Button
                                size="sm"
                                variant="destructive"
                                onClick={() => onRemove(report)}
                            >
                                <Trash /> Remove share
                            </Button>
                        )}
                        <Button
                            size="sm"
                            variant="outline"
                            onClick={() => update(report, 'resolved')}
                        >
                            Resolve
                        </Button>
                        <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => update(report, 'dismissed')}
                        >
                            Dismiss
                        </Button>
                    </>
                ) : (
                    <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => update(report, 'open')}
                    >
                        Open again
                    </Button>
                )}
            </div>
        </article>
    );
}

function ReportsContent() {
    const { reports } = usePage<ReportsPageProps>().props;
    const now = useNow(60_000);
    const { confirm, dialog } = useConfirm();
    const openCount = reports.filter((r) => r.status === 'open').length;
    const [filter, setFilter] = useState<Filter>(
        openCount > 0 ? 'open' : 'all',
    );

    const shown = useMemo(
        () =>
            reports.filter((report) =>
                filter === 'all'
                    ? true
                    : filter === 'open'
                      ? report.status === 'open'
                      : report.status !== 'open',
            ),
        [reports, filter],
    );

    const remove = async (report: TakedownRequest) => {
        const ok = await confirm({
            title: 'Remove this share?',
            description:
                'The share and its file or text are deleted, and the link stops working. The report is marked resolved.',
            confirmLabel: 'Remove share',
        });

        if (ok) {
            update(report, 'resolved', true);
        }
    };

    return (
        <>
            <h2 className="sr-only">Reports</h2>
            <ChipGroup
                label="Show reports"
                value={filter}
                onChange={setFilter}
                options={[
                    { value: 'open', label: `Open ${openCount}` },
                    { value: 'handled', label: 'Handled' },
                    { value: 'all', label: `All ${reports.length}` },
                ]}
            />
            {shown.length === 0 ? (
                <div className="grid justify-items-center gap-1.5 rounded-xl border border-border bg-card px-6 py-12 text-center">
                    <Dozo mood="sleep" size={64} className="mb-2" />
                    <p className="text-[17px] font-bold">
                        {filter === 'open' ? 'No open reports' : 'No reports'}
                    </p>
                    <p className="max-w-[40ch] text-muted-foreground">
                        Reports from the Report content form show up here.
                    </p>
                </div>
            ) : (
                <AdminPanel>
                    {shown.map((report) => (
                        <ReportRow
                            key={report.id}
                            report={report}
                            now={now}
                            mixed={filter === 'all'}
                            onRemove={remove}
                        />
                    ))}
                </AdminPanel>
            )}
            {dialog}
        </>
    );
}

export default function ReportsPage() {
    return (
        <AppProviders>
            <AdminLayout>
                <ReportsContent />
            </AdminLayout>
        </AppProviders>
    );
}
