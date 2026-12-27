import { Plus, X } from '@phosphor-icons/react';
import { useState } from 'react';
import { AdminLayout, AdminPanel } from '@/components/admin-layout';
import {
    AdminSettingsField,
    AdminSettingsLayout,
    useAdminSettings,
} from '@/components/admin-settings-layout';
import { AppProviders } from '@/components/app-providers';
import { ChipGroup } from '@/components/chips';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

function FileTypesContent() {
    const { draft, setDraft, shown } = useAdminSettings();
    const [extension, setExtension] = useState('');

    return (
        <>
            <AdminPanel>
                <AdminSettingsField label="How the list works">
                    <ChipGroup
                        label="How the list works"
                        value={draft.fileTypeMode}
                        options={[
                            { value: 'block', label: 'Block these' },
                            { value: 'allow', label: 'Allow only these' },
                        ]}
                        onChange={(fileTypeMode) => setDraft({ fileTypeMode })}
                    />
                </AdminSettingsField>

                <AdminSettingsField
                    label="Extensions"
                    htmlFor="extension"
                    error={shown('fileTypeList')}
                >
                    <div className="flex min-h-10 flex-wrap items-center gap-1.5">
                        {draft.fileTypeList.length === 0 && (
                            <p className="text-[14px] text-muted-foreground">
                                {draft.fileTypeMode === 'block'
                                    ? 'Nothing blocked. Every extension is accepted.'
                                    : 'Nothing allowed yet, so every upload is refused.'}
                            </p>
                        )}
                        {draft.fileTypeList.map((ext) => (
                            <span
                                key={ext}
                                className="inline-flex items-center gap-1 rounded-md bg-sunken py-1.5 pr-1.5 pl-3 font-mono text-[14px]"
                            >
                                .{ext}
                                <button
                                    type="button"
                                    aria-label={`Remove .${ext}`}
                                    className="grid size-6 place-items-center rounded-sm text-muted-foreground transition-colors hover:bg-destructive-soft hover:text-destructive"
                                    onClick={() =>
                                        setDraft({
                                            fileTypeList:
                                                draft.fileTypeList.filter(
                                                    (e) => e !== ext,
                                                ),
                                        })
                                    }
                                >
                                    <X weight="bold" className="size-3.5" />
                                </button>
                            </span>
                        ))}
                    </div>

                    <form
                        className="flex flex-wrap items-center gap-2"
                        onSubmit={(event) => {
                            event.preventDefault();
                            const clean = extension
                                .trim()
                                .replace(/^\./, '')
                                .toLowerCase();

                            if (!clean || draft.fileTypeList.includes(clean)) {
                                return;
                            }

                            setDraft({
                                fileTypeList: [...draft.fileTypeList, clean],
                            });
                            setExtension('');
                        }}
                    >
                        <Input
                            id="extension"
                            value={extension}
                            onChange={(event) =>
                                setExtension(event.target.value)
                            }
                            placeholder="iso"
                            aria-label="Extension to add"
                            className="w-[9rem]"
                        />
                        <Button
                            type="submit"
                            variant="outline"
                            disabled={!extension.trim()}
                        >
                            <Plus /> Add
                        </Button>
                    </form>
                </AdminSettingsField>
            </AdminPanel>
        </>
    );
}

export default function FileTypesPage() {
    return (
        <AppProviders>
            <AdminLayout>
                <AdminSettingsLayout section="file-types">
                    <FileTypesContent />
                </AdminSettingsLayout>
            </AdminLayout>
        </AppProviders>
    );
}
