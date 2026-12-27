import { UploadSimple } from '@phosphor-icons/react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

/**
 * The drop target inside the Send card. The whole window also accepts a drop,
 * because people throw files at the window, not at a rectangle; the zone lights
 * up while a drag is anywhere over the page.
 */
export function DropZone({
    onFiles,
    hint,
}: {
    onFiles: (files: File[]) => void;
    /** One quiet line under the button: limits and the clipboard tip. */
    hint: React.ReactNode;
}) {
    const [dragging, setDragging] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);
    const onFilesRef = useRef(onFiles);

    useEffect(() => {
        onFilesRef.current = onFiles;
    }, [onFiles]);

    useEffect(() => {
        let depth = 0;
        const hasFiles = (event: DragEvent) =>
            Array.from(event.dataTransfer?.types ?? []).includes('Files');
        const enter = (event: DragEvent) => {
            if (!hasFiles(event)) {
                return;
            }

            depth += 1;
            setDragging(true);
        };
        const leave = () => {
            depth = Math.max(0, depth - 1);

            if (depth === 0) {
                setDragging(false);
            }
        };
        const over = (event: DragEvent) => {
            if (hasFiles(event)) {
                event.preventDefault();
            }
        };
        const drop = (event: DragEvent) => {
            if (!hasFiles(event)) {
                return;
            }

            event.preventDefault();
            depth = 0;
            setDragging(false);
            const files = Array.from(event.dataTransfer?.files ?? []);

            if (files.length > 0) {
                onFilesRef.current(files);
            }
        };

        window.addEventListener('dragenter', enter);
        window.addEventListener('dragleave', leave);
        window.addEventListener('dragover', over);
        window.addEventListener('drop', drop);

        return () => {
            window.removeEventListener('dragenter', enter);
            window.removeEventListener('dragleave', leave);
            window.removeEventListener('dragover', over);
            window.removeEventListener('drop', drop);
        };
    }, []);

    return (
        <div
            className={cn(
                'grid min-h-[220px] place-content-center justify-items-center gap-4 rounded-lg border border-dashed px-6 py-8 text-center transition-colors duration-150 sm:min-h-[300px]',
                dragging
                    ? 'border-lavender bg-lavender-soft'
                    : 'border-border-strong bg-sunken/50',
            )}
        >
            <p className="text-[20px] leading-tight font-bold">
                {dragging ? (
                    'Let go to send them'
                ) : (
                    <>
                        <span className="pointer-coarse:hidden">
                            Drop files anywhere
                        </span>
                        <span className="hidden pointer-coarse:inline">
                            Pick files from this device
                        </span>
                    </>
                )}
            </p>
            <Button
                type="button"
                size="lg"
                onClick={() => inputRef.current?.click()}
            >
                <UploadSimple weight="bold" /> Choose files
            </Button>
            <p className="max-w-[48ch] text-[13px] text-muted-foreground">
                {hint}
            </p>
            <input
                ref={inputRef}
                type="file"
                multiple
                className="sr-only"
                tabIndex={-1}
                aria-label="Choose files"
                onChange={(event) => {
                    const files = Array.from(event.target.files ?? []);

                    if (files.length > 0) {
                        onFiles(files);
                    }

                    event.target.value = '';
                }}
            />
        </div>
    );
}
