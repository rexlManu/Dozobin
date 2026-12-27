import { router } from '@inertiajs/react';
import { DownloadSimple, LockKey } from '@phosphor-icons/react';
import { useState } from 'react';
import { AppProviders } from '@/components/app-providers';
import { AppShell } from '@/components/app-shell';
import { CodeBlock } from '@/components/code-block';
import { CopyButton } from '@/components/copy-button';
import { ExpiryLabel } from '@/components/expiry';
import { MarkdownView } from '@/components/markdown-view';
import { PasswordGate } from '@/components/password-gate';
import { Button } from '@/components/ui/button';
import { Toggle } from '@/components/ui/toggle';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import { Unavailable } from '@/components/unavailable';
import { useNow } from '@/hooks/use-now';
import { requestJson } from '@/lib/api';
import { LANGUAGES } from '@/lib/detect';
import { downloadText } from '@/lib/download';
import { formatBytes, formatDateTime, shareUrl } from '@/lib/format';
import { isShareExpired } from '@/lib/share-state';
import type { PasteShare } from '@/lib/types';

const EXTENSION: Record<string, string> = {
    typescript: 'ts',
    javascript: 'js',
    tsx: 'tsx',
    python: 'py',
    php: 'php',
    go: 'go',
    rust: 'rs',
    sql: 'sql',
    bash: 'sh',
    json: 'json',
    yaml: 'yaml',
    html: 'html',
    css: 'css',
    diff: 'diff',
};

function PasteViewRoute({
    share,
    unlocked,
}: {
    share: PasteShare;
    unlocked: boolean;
}) {
    const now = useNow(30_000);

    if (isShareExpired(share, now)) {
        return (
            <AppShell variant="public" scene>
                <Unavailable reason="expired" expiredAt={share.expiresAt} />
            </AppShell>
        );
    }

    if (share.password && !unlocked) {
        return (
            <AppShell variant="public" scene>
                <PasswordGate
                    kind="paste"
                    expiresAt={share.expiresAt}
                    onUnlock={async (password) => {
                        try {
                            await requestJson(`/shares/${share.id}/unlock`, {
                                method: 'POST',
                                body: JSON.stringify({ password }),
                            });
                            router.reload({ only: ['share', 'unlocked'] });

                            return true;
                        } catch {
                            return false;
                        }
                    }}
                />
            </AppShell>
        );
    }

    return <PasteBody share={share} />;
}

export default function PastePage({
    share,
    unlocked,
}: {
    share: PasteShare;
    unlocked: boolean;
}) {
    return (
        <AppProviders>
            <PasteViewRoute share={share} unlocked={unlocked} />
        </AppProviders>
    );
}

function PasteBody({ share }: { share: PasteShare }) {
    const [raw, setRaw] = useState(false);
    const [wrap, setWrap] = useState(false);
    const [numbers, setNumbers] = useState(true);

    const languageLabel =
        LANGUAGES.find((l) => l.id === share.language)?.label ?? share.language;
    const extension =
        share.pasteType === 'markdown'
            ? 'md'
            : (EXTENSION[share.language ?? ''] ?? 'txt');
    const filename = `dozobin-${share.id}.${extension}`;
    const lines = share.body.replace(/\n$/, '').split('\n').length;
    const bytes = new TextEncoder().encode(share.body).length;

    const typeLabel =
        share.pasteType === 'markdown'
            ? 'Markdown'
            : share.pasteType === 'code'
              ? `Source code · ${languageLabel}`
              : 'Plain text';

    // Markdown is the only type with a rendered view. Code and plain text always
    // show the source, so the gutter and wrapping controls stay useful there.
    const showMarkdown = share.pasteType === 'markdown' && !raw;
    const highlightAs =
        raw || share.pasteType !== 'code' ? 'text' : (share.language ?? 'text');

    return (
        <AppShell
            variant="public"
            head={
                <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
                    <div className="grid gap-1.5">
                        <h1 className="page-title">{typeLabel}</h1>
                        <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[14px] text-muted-foreground">
                            <span>
                                Created {formatDateTime(share.createdAt)}
                            </span>
                            <ExpiryLabel expiresAt={share.expiresAt} />
                            <span>Opened {share.views}×</span>
                            {share.password && (
                                <span className="inline-flex items-center gap-1.5">
                                    <LockKey className="size-3.5" /> Password
                                </span>
                            )}
                        </p>
                    </div>
                    <div className="grid grid-cols-2 gap-2 max-sm:w-full sm:flex">
                        <CopyButton
                            value={share.body}
                            variant="default"
                            label="Copy text"
                            className="max-sm:col-span-2"
                        />
                        <Button
                            variant="outline"
                            onClick={() => downloadText(share.body, filename)}
                        >
                            <DownloadSimple /> Download
                        </Button>
                        <CopyButton value={shareUrl(share)} />
                    </div>
                </div>
            }
        >
            <div className="rail">
                <section className="overflow-hidden rounded-xl border border-border bg-card">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-border py-2 pr-2 pl-4 sm:pl-6">
                        <span className="text-[13px] text-muted-foreground">
                            {lines} {lines === 1 ? 'line' : 'lines'} ·{' '}
                            {formatBytes(bytes)}
                        </span>

                        <div className="ml-auto flex items-center gap-1">
                            {share.pasteType !== 'text' && (
                                <Toggle
                                    size="sm"
                                    pressed={raw}
                                    onPressedChange={setRaw}
                                    aria-label="Show the raw source"
                                >
                                    Raw
                                </Toggle>
                            )}
                            {!showMarkdown && (
                                <>
                                    <Toggle
                                        size="sm"
                                        pressed={wrap}
                                        onPressedChange={setWrap}
                                    >
                                        Wrap
                                    </Toggle>
                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <span>
                                                <Toggle
                                                    size="sm"
                                                    pressed={numbers && !wrap}
                                                    disabled={wrap}
                                                    onPressedChange={setNumbers}
                                                >
                                                    Lines
                                                </Toggle>
                                            </span>
                                        </TooltipTrigger>
                                        {wrap && (
                                            <TooltipContent>
                                                A gutter cannot stay aligned
                                                with wrapped lines
                                            </TooltipContent>
                                        )}
                                    </Tooltip>
                                </>
                            )}
                        </div>
                    </div>

                    {showMarkdown ? (
                        <div className="px-4 py-5 sm:p-6">
                            <MarkdownView body={share.body} />
                        </div>
                    ) : (
                        <CodeBlock
                            code={share.body}
                            language={highlightAs}
                            lineNumbers={numbers}
                            wrap={wrap}
                        />
                    )}
                </section>
            </div>
        </AppShell>
    );
}
