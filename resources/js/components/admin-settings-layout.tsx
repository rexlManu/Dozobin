import { router, usePage } from '@inertiajs/react';
import { CaretUpDown, CheckCircle, WarningCircle } from '@phosphor-icons/react';
import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { EXPIRATION_LABEL, formatBytes } from '@/lib/format';
import { Link, useNavigate } from '@/lib/navigation';
import type { AdminConfig } from '@/lib/types';
import { cn } from '@/lib/utils';
import type { SharedPageProps } from '@/types';

type Errors = Partial<Record<keyof AdminConfig, string>>;

export type SettingsSectionKey =
    | 'access'
    | 'expiration'
    | 'limits'
    | 'file-types'
    | 'transfer'
    | 'housekeeping'
    | 'system';

interface SettingsSection {
    key: SettingsSectionKey;
    label: string;
    /** The draft fields this page edits, for its unsaved and error marks. */
    fields: (keyof AdminConfig)[];
    /** One short line with the current value, shown in the menu. */
    summary: (config: AdminConfig) => string;
}

const REGISTRATION_LABEL: Record<AdminConfig['registration'], string> = {
    open: 'open sign-up',
    invite: 'invite only',
    closed: 'no sign-up',
};

const hours = (value: number) => `${value} ${value === 1 ? 'hour' : 'hours'}`;

/** Every admin settings page, in menu order. */
export const SETTINGS_SECTIONS: SettingsSection[] = [
    {
        key: 'access',
        label: 'Access',
        fields: ['guestSharing', 'registration'],
        summary: (c) =>
            `${c.guestSharing ? 'Guests share' : 'Members only'}, ${REGISTRATION_LABEL[c.registration]}`,
    },
    {
        key: 'expiration',
        label: 'Expiration',
        fields: [
            'guestExpirations',
            'guestDefaultExpiration',
            'memberExpirations',
            'memberDefaultExpiration',
            'guestPasswordProtection',
        ],
        summary: (c) =>
            `Guests ${EXPIRATION_LABEL[c.guestDefaultExpiration]}, Members ${EXPIRATION_LABEL[c.memberDefaultExpiration]}`,
    },
    {
        key: 'limits',
        label: 'Limits',
        fields: ['defaultQuotaMb', 'maxUploadMb'],
        summary: (c) =>
            `${c.defaultQuotaMb === 0 ? 'No quota' : `${formatBytes(c.defaultQuotaMb * 1024 * 1024)} each`}, ${formatBytes(c.maxUploadMb * 1024 * 1024)} per file`,
    },
    {
        key: 'file-types',
        label: 'File types',
        fields: ['fileTypeMode', 'fileTypeList'],
        summary: (c) =>
            c.fileTypeList.length === 0
                ? c.fileTypeMode === 'block'
                    ? 'Everything allowed'
                    : 'Nothing allowed'
                : `${c.fileTypeMode === 'block' ? 'Blocks' : 'Allows only'} ${c.fileTypeList.length} ${c.fileTypeList.length === 1 ? 'type' : 'types'}`,
    },
    {
        key: 'transfer',
        label: 'Transfer Sessions',
        fields: ['transferWindowHours'],
        summary: (c) => `Ends after ${hours(c.transferWindowHours)} idle`,
    },
    {
        key: 'housekeeping',
        label: 'Housekeeping',
        fields: ['payloadCleanupGraceHours', 'malwareScanningEnabled'],
        summary: (c) =>
            `Cleanup after ${hours(c.payloadCleanupGraceHours)}, scans ${c.malwareScanningEnabled ? 'on' : 'off'}`,
    },
    {
        key: 'system',
        label: 'System',
        fields: [],
        summary: () => 'Release and tracking code',
    },
];

/** Which settings page owns each field, so the save bar can name the one to fix. */
const FIELD_SECTION = Object.fromEntries(
    SETTINGS_SECTIONS.flatMap((section) =>
        section.fields.map((field) => [field, section]),
    ),
) as Partial<Record<keyof AdminConfig, SettingsSection>>;

/*
  The draft lives outside the pages, so unsaved edits survive moving from one
  settings page to the next. It is only reused while the saved config it
  started from is still the current one.
*/
let pending: { base: string; draft: AdminConfig } | null = null;

function storedDraft(config: AdminConfig): AdminConfig {
    return pending !== null && pending.base === JSON.stringify(config)
        ? pending.draft
        : { ...config };
}

function changedFields(draft: AdminConfig, config: AdminConfig) {
    return (Object.keys(config) as (keyof AdminConfig)[]).filter(
        (key) => JSON.stringify(draft[key]) !== JSON.stringify(config[key]),
    );
}

function validate(draft: AdminConfig): Errors {
    const errors: Errors = {};

    if (draft.guestExpirations.length === 0) {
        errors.guestExpirations =
            'Guests need at least one expiration choice, or turn Guest sharing off.';
    } else if (!draft.guestExpirations.includes(draft.guestDefaultExpiration)) {
        errors.guestDefaultExpiration =
            'The default has to be one of the choices Guests get.';
    }

    if (draft.memberExpirations.length === 0) {
        errors.memberExpirations =
            'Members need at least one expiration choice.';
    } else if (
        !draft.memberExpirations.includes(draft.memberDefaultExpiration)
    ) {
        errors.memberDefaultExpiration =
            'The default has to be one of the choices Members get.';
    }

    if (!Number.isFinite(draft.maxUploadMb) || draft.maxUploadMb < 1) {
        errors.maxUploadMb = 'Give a size of at least 1 MB.';
    } else if (draft.maxUploadMb > 20480) {
        errors.maxUploadMb = '20480 MB is the ceiling this build accepts.';
    }

    if (!Number.isFinite(draft.defaultQuotaMb) || draft.defaultQuotaMb < 0) {
        errors.defaultQuotaMb =
            'Quotas cannot be negative. Use 0 for unlimited.';
    }

    if (
        !Number.isInteger(draft.transferWindowHours) ||
        draft.transferWindowHours < 1 ||
        draft.transferWindowHours > 168
    ) {
        errors.transferWindowHours =
            'Give a whole number of hours between 1 and 168.';
    }

    if (
        !Number.isInteger(draft.payloadCleanupGraceHours) ||
        draft.payloadCleanupGraceHours < 0 ||
        draft.payloadCleanupGraceHours > 8760
    ) {
        errors.payloadCleanupGraceHours =
            'Give a whole number of hours between 0 and 8760.';
    }

    return errors;
}

/*
  Every settings row has the same two columns, label and control, so all
  controls in a panel start at the same edge. A phone stacks them.
*/
const ROW =
    'grid gap-x-6 gap-y-2.5 px-5 py-5 sm:grid-cols-[14rem_minmax(0,1fr)]';

function RowError({ children }: { children: ReactNode }) {
    return (
        <p className="flex items-start gap-1.5 text-[13px] font-bold text-destructive">
            <WarningCircle
                weight="fill"
                aria-hidden
                className="mt-0.5 size-4 shrink-0"
            />
            {children}
        </p>
    );
}

/** One settings row: the label, then the control with its hint and error. */
export function AdminSettingsField({
    label,
    htmlFor,
    hint,
    error,
    children,
}: {
    label: string;
    htmlFor?: string;
    hint?: ReactNode;
    error?: string;
    children: ReactNode;
}) {
    return (
        <div className={ROW}>
            <Label
                htmlFor={htmlFor}
                className="items-start text-[15px] leading-5 font-bold sm:pt-2.5"
            >
                {label}
            </Label>
            <div className="grid min-w-0 gap-2">
                {children}
                {hint && (
                    <p className="text-[13px] text-muted-foreground">{hint}</p>
                )}
                {error && <RowError>{error}</RowError>}
            </div>
        </div>
    );
}

/** A settings row for a number, with its unit behind the input. */
export function AdminSettingsNumber({
    id,
    label,
    unit,
    hint,
    error,
    value,
    min,
    max,
    onChange,
}: {
    id: string;
    label: string;
    unit: string;
    hint?: ReactNode;
    error?: string;
    value: number;
    min: number;
    max?: number;
    onChange: (value: number) => void;
}) {
    return (
        <AdminSettingsField
            label={label}
            htmlFor={id}
            hint={hint}
            error={error}
        >
            <div className="flex items-center gap-2.5">
                <Input
                    id={id}
                    type="number"
                    min={min}
                    max={max}
                    value={value}
                    aria-invalid={Boolean(error)}
                    onChange={(event) => onChange(Number(event.target.value))}
                    className="w-[9rem]"
                />
                <span className="text-[14px] text-muted-foreground">
                    {unit}
                </span>
            </div>
        </AdminSettingsField>
    );
}

/** A settings row for a switch, with its hint beside it. */
export function AdminSettingsSwitch({
    id,
    label,
    hint,
    error,
    checked,
    onCheckedChange,
}: {
    id: string;
    label: string;
    hint?: ReactNode;
    error?: string;
    checked: boolean;
    onCheckedChange: (checked: boolean) => void;
}) {
    return (
        <div className={ROW}>
            <Label
                htmlFor={id}
                className="items-start text-[15px] leading-5 font-bold"
            >
                {label}
            </Label>
            <div className="grid min-w-0 gap-2">
                <div className="flex items-start gap-3">
                    <Switch
                        id={id}
                        checked={checked}
                        aria-invalid={Boolean(error)}
                        onCheckedChange={onCheckedChange}
                    />
                    {hint && (
                        <p className="pt-px text-[13px] text-muted-foreground">
                            {hint}
                        </p>
                    )}
                </div>
                {error && <RowError>{error}</RowError>}
            </div>
        </div>
    );
}

interface SettingsContext {
    draft: AdminConfig;
    setDraft: (patch: Partial<AdminConfig>) => void;
    shown: (key: keyof AdminConfig) => string | undefined;
}

const AdminSettingsContext = createContext<SettingsContext | null>(null);

export function useAdminSettings() {
    const context = useContext(AdminSettingsContext);

    if (context === null) {
        throw new Error('Admin settings must be rendered inside its layout.');
    }

    return context;
}

type SectionMark = 'changed' | 'invalid' | undefined;

/** A dot for a page with unsaved or invalid fields, named for screen readers. */
function MarkDot({ mark }: { mark: SectionMark }) {
    if (!mark) {
        return null;
    }

    const label = mark === 'invalid' ? 'Needs a fix' : 'Unsaved changes';

    return (
        <span
            title={label}
            className={cn(
                'size-2 shrink-0 rounded-full',
                mark === 'invalid' ? 'bg-destructive' : 'bg-lamp',
            )}
        >
            <span className="sr-only">{label}</span>
        </span>
    );
}

/** The name of a settings page with its current value under it. */
function SectionLabel({
    section,
    config,
}: {
    section: SettingsSection;
    config: AdminConfig;
}) {
    return (
        <span className="grid min-w-0 flex-1">
            <span className="text-[15px] font-bold">{section.label}</span>
            <span className="truncate text-[13px] font-medium text-muted-foreground">
                {section.summary(config)}
            </span>
        </span>
    );
}

/**
 * The frame of every admin settings page: a menu with a live summary of each
 * page on the left (a section picker on a phone), and the page on the right.
 * The menu already names the page, so its heading is for screen readers only.
 * `draft` and `marks` come from the settings layout; System has no draft and
 * shows the saved values.
 */
export function AdminSettingsFrame({
    current,
    draft,
    marks = {},
    children,
}: {
    current: SettingsSectionKey;
    draft?: AdminConfig;
    marks?: Partial<Record<SettingsSectionKey, SectionMark>>;
    children: ReactNode;
}) {
    const saved = usePage<SharedPageProps>().props.config;
    const config = draft ?? storedDraft(saved);
    const navigate = useNavigate();
    const section =
        SETTINGS_SECTIONS.find((item) => item.key === current) ??
        SETTINGS_SECTIONS[0];

    return (
        <div className="grid gap-5 lg:grid-cols-[15rem_minmax(0,1fr)] lg:items-start lg:gap-8">
            <nav
                aria-label="Settings"
                className="hidden gap-0.5 lg:sticky lg:top-20 lg:grid"
            >
                {SETTINGS_SECTIONS.map((item) => (
                    <Link
                        key={item.key}
                        to={`/admin/settings/${item.key}`}
                        aria-current={item.key === current ? 'page' : undefined}
                        className={cn(
                            'flex items-center gap-3 rounded-md px-3 py-2 transition-colors',
                            item.key === current
                                ? 'bg-lavender-soft text-foreground'
                                : 'text-foreground/85 hover:bg-card hover:text-foreground',
                        )}
                    >
                        <SectionLabel section={item} config={config} />
                        <MarkDot mark={marks[item.key]} />
                    </Link>
                ))}
            </nav>

            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <button
                        type="button"
                        className="flex w-full items-center gap-3 rounded-md border border-input bg-sunken px-3.5 py-2 text-left transition-colors hover:border-border-strong aria-expanded:border-lavender lg:hidden"
                    >
                        <SectionLabel section={section} config={config} />
                        <span className="text-[13px] font-bold text-muted-foreground">
                            All settings
                        </span>
                        <CaretUpDown className="size-4 shrink-0 text-muted-foreground" />
                    </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="lg:hidden">
                    {SETTINGS_SECTIONS.map((item) => (
                        <DropdownMenuItem
                            key={item.key}
                            onSelect={() =>
                                navigate(`/admin/settings/${item.key}`)
                            }
                            className={cn(
                                item.key === current && 'bg-lavender-soft',
                            )}
                        >
                            <SectionLabel section={item} config={config} />
                            <MarkDot mark={marks[item.key]} />
                        </DropdownMenuItem>
                    ))}
                </DropdownMenuContent>
            </DropdownMenu>

            <div className="flex min-w-0 flex-col gap-5">
                <h2 className="sr-only">{section.label}</h2>
                {children}
            </div>
        </div>
    );
}

/**
 * The draft spans six pages, so the save bar has to live above all of them.
 * It shows only when there is something to save. When something is invalid
 * it names the page that owns the field, because a bare "fix 1 field" is
 * useless when the field is two clicks away.
 */
export function AdminSettingsLayout({
    section: current,
    children,
}: {
    section: SettingsSectionKey;
    children: ReactNode;
}) {
    const config = usePage<SharedPageProps>().props.config;
    const [draft, replaceDraft] = useState<AdminConfig>(() =>
        storedDraft(config),
    );
    const [serverErrors, setServerErrors] = useState<Errors>({});
    const setDraft = (patch: Partial<AdminConfig>) => {
        replaceDraft((current) => ({ ...current, ...patch }));
        setServerErrors(
            (current) =>
                Object.fromEntries(
                    Object.entries(current).filter(([key]) => !(key in patch)),
                ) as Errors,
        );
    };

    const [saved, setSaved] = useState(false);
    const [showErrors, setShowErrors] = useState(false);

    const clientErrors = useMemo(() => validate(draft), [draft]);
    const errors = useMemo(
        () => ({ ...clientErrors, ...serverErrors }),
        [clientErrors, serverErrors],
    );
    const changed = changedFields(draft, config);
    const dirty = changed.length > 0;
    const invalid = Object.keys(errors).length > 0;

    useEffect(() => {
        pending = dirty ? { base: JSON.stringify(config), draft } : null;
    }, [dirty, draft, config]);

    useEffect(() => {
        if (!saved) {
            return;
        }

        const timer = window.setTimeout(() => setSaved(false), 2600);

        return () => window.clearTimeout(timer);
    }, [saved]);

    const shown = (key: keyof AdminConfig) =>
        showErrors ? errors[key] : undefined;
    const firstBad = (Object.keys(errors) as (keyof AdminConfig)[])[0];
    const badSection = firstBad ? FIELD_SECTION[firstBad] : undefined;

    const marks: Partial<Record<SettingsSectionKey, SectionMark>> = {};

    for (const field of changed) {
        const owner = FIELD_SECTION[field];

        if (owner) {
            marks[owner.key] = 'changed';
        }
    }

    if (showErrors) {
        for (const field of Object.keys(errors) as (keyof AdminConfig)[]) {
            const owner = FIELD_SECTION[field];

            if (owner) {
                marks[owner.key] = 'invalid';
            }
        }
    }

    return (
        <AdminSettingsFrame current={current} draft={draft} marks={marks}>
            <AdminSettingsContext.Provider
                value={{ draft, setDraft, shown } satisfies SettingsContext}
            >
                {children}
            </AdminSettingsContext.Provider>

            {(dirty || saved) && (
                // Sits above the phone's bottom nav, which is fixed and about 64px tall.
                <div
                    role="status"
                    className={cn(
                        'dz-pop sticky bottom-[84px] z-20 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border bg-popover py-2.5 pr-2.5 pl-4 shadow-[0_18px_44px_-18px_rgb(0_0_0/0.8)] md:bottom-5',
                        saved && !dirty ? 'border-mint/40' : 'border-lamp/40',
                    )}
                >
                    <p className="text-[14px]">
                        {saved && !dirty ? (
                            <span className="flex items-center gap-1.5 font-bold text-mint">
                                <CheckCircle weight="fill" className="size-4" />
                                Saved. It applies right away.
                            </span>
                        ) : showErrors && invalid && badSection ? (
                            <span className="font-bold text-destructive">
                                Fix {Object.keys(errors).length} field
                                {Object.keys(errors).length === 1
                                    ? ''
                                    : 's'} in{' '}
                                <Link
                                    to={`/admin/settings/${badSection.key}`}
                                    className="underline underline-offset-4"
                                >
                                    {badSection.label}
                                </Link>
                            </span>
                        ) : (
                            <span className="font-bold text-lamp">
                                {changed.length} unsaved{' '}
                                {changed.length === 1 ? 'change' : 'changes'}
                            </span>
                        )}
                    </p>
                    {dirty && (
                        <div className="ml-auto flex items-center gap-2">
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                    replaceDraft({ ...config });
                                    setServerErrors({});
                                    setShowErrors(false);
                                }}
                            >
                                Discard
                            </Button>
                            <Button
                                size="sm"
                                onClick={() => {
                                    if (invalid) {
                                        setShowErrors(true);

                                        return;
                                    }

                                    router.patch(
                                        '/admin/settings',
                                        { ...draft },
                                        {
                                            preserveScroll: true,
                                            onSuccess: () => {
                                                pending = null;
                                                setShowErrors(false);
                                                setServerErrors({});
                                                setSaved(true);
                                            },
                                            onError: (responseErrors) => {
                                                setServerErrors(
                                                    responseErrors as Errors,
                                                );
                                                setShowErrors(true);
                                            },
                                        },
                                    );
                                }}
                            >
                                Save changes
                            </Button>
                        </div>
                    )}
                </div>
            )}
        </AdminSettingsFrame>
    );
}
