import { useEffect, useState } from 'react';
import { FileGlyph } from '@/components/file-glyph';
import type { PreviewKind } from '@/lib/detect';
import { fileExtension } from '@/lib/format';
import type { FileShare } from '@/lib/types';

function TextPreview({ src }: { src: string }) {
    const [text, setText] = useState<string | null>(null);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        let active = true;
        fetch(src)
            .then((response) => response.text())
            .then((value) => active && setText(value.slice(0, 20_000)))
            .catch(() => active && setFailed(true));

        return () => {
            active = false;
        };
    }, [src]);

    if (failed) {
        return (
            <div className="p-5 text-muted-foreground">
                Could not read the file.
            </div>
        );
    }

    return (
        <pre className="max-h-[55dvh] scrollbar-slim overflow-auto px-5 py-4 font-mono text-[14px] leading-6 whitespace-pre-wrap lg:max-h-[calc(100dvh-13rem)]">
            {text ?? 'Reading…'}
        </pre>
    );
}

/**
 * What the browser can show of a file. It brings no panel of its own: the share
 * page puts tall previews in a stage, and audio or "no preview" in a compact
 * panel together with the facts.
 */
export function FilePreview({
    share,
    src,
    kind,
}: {
    share: FileShare;
    src: string | undefined;
    kind: PreviewKind;
}) {
    if (!src || kind === 'none') {
        const extension = fileExtension(share.filename).toUpperCase();

        return (
            <div className="flex items-center gap-4">
                <span className="grid size-12 shrink-0 place-items-center rounded-md bg-sunken text-muted-foreground">
                    <FileGlyph
                        mime={share.mime}
                        filename={share.filename}
                        className="size-6"
                    />
                </span>
                <div>
                    <p className="font-bold">No preview for this format</p>
                    <p className="text-[14px] text-muted-foreground">
                        Browsers cannot show {extension || 'these'} files.
                        Download it to open it.
                    </p>
                </div>
            </div>
        );
    }

    if (kind === 'image') {
        return (
            <div className="grid min-h-48 place-items-center lg:min-h-96">
                {/* The checkerboard shows through transparent images only. */}
                <img
                    src={src}
                    alt={share.filename}
                    className="max-h-[55dvh] max-w-full bg-[repeating-conic-gradient(var(--accent)_0%_25%,var(--sunken)_0%_50%)] bg-[length:18px_18px] lg:max-h-[calc(100dvh-13rem)]"
                />
            </div>
        );
    }

    if (kind === 'video') {
        return (
            <video
                src={src}
                controls
                className="max-h-[55dvh] w-full bg-black lg:max-h-[calc(100dvh-13rem)]"
            />
        );
    }

    if (kind === 'audio') {
        // Chrome only has a white player, so it is inverted for the dark panel.
        return (
            <audio
                src={src}
                controls
                className="w-full [&::-webkit-media-controls-enclosure]:invert-[0.88]"
            />
        );
    }

    if (kind === 'pdf') {
        return (
            <iframe
                src={src}
                title={share.filename}
                className="block h-[55dvh] min-h-80 w-full lg:h-[calc(100dvh-13rem)]"
            />
        );
    }

    return <TextPreview src={src} />;
}
