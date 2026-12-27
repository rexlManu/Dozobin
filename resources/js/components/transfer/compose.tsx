import { PaperPlaneTilt, Paperclip } from '@phosphor-icons/react';
import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';

/** The bar under the log: attach on the left, the text in the middle, Send on the right. */
export function Compose({
    onSend,
    onFiles,
}: {
    /** Resolves true once the text is added; on false the text stays for another try. */
    onSend: (text: string) => Promise<boolean>;
    onFiles: (files: File[]) => void;
}) {
    const [text, setText] = useState('');
    const fileInput = useRef<HTMLInputElement>(null);
    const empty = text.trim() === '';
    const submit = async () => {
        if (empty) {
            return;
        }

        if (await onSend(text.trim())) {
            setText('');
        }
    };

    return (
        <div className="grid shrink-0 gap-2 border-t border-border p-3 md:px-5 md:py-4">
            <form
                className="flex items-end gap-1 rounded-lg border border-input bg-sunken p-1 transition-colors focus-within:border-lavender"
                onSubmit={(event) => {
                    event.preventDefault();
                    void submit();
                }}
            >
                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Attach files"
                    className="hover:bg-accent"
                    onClick={() => fileInput.current?.click()}
                >
                    <Paperclip className="size-5" />
                </Button>
                {/* 16px keeps iOS from zooming into the field. */}
                <textarea
                    rows={1}
                    value={text}
                    onChange={(event) => setText(event.target.value)}
                    onKeyDown={(event) => {
                        if (event.key === 'Enter' && !event.shiftKey) {
                            event.preventDefault();
                            void submit();
                        }
                    }}
                    placeholder="Write something…"
                    aria-label="New Transfer Item"
                    className="field-sizing-content max-h-40 min-h-10 min-w-0 flex-1 resize-none bg-transparent px-1 py-2 text-base leading-6 outline-none placeholder:text-muted-foreground md:text-[15px]"
                />
                <Button type="submit" disabled={empty}>
                    <PaperPlaneTilt weight="fill" /> Send
                </Button>
            </form>
            <p className="hidden text-[12px] text-muted-foreground md:block">
                Enter sends, Shift Enter adds a line. Drop or paste files
                anywhere on the page.
            </p>
            <input
                ref={fileInput}
                type="file"
                multiple
                hidden
                onChange={(event) => {
                    onFiles(Array.from(event.target.files ?? []));
                    event.target.value = '';
                }}
            />
        </div>
    );
}
