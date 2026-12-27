import { Copy, DownloadSimple, Trash } from '@phosphor-icons/react';
import { toast } from 'sonner';
import { Dozo } from '@/components/dozo';
import { FileGlyph } from '@/components/file-glyph';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { formatBytes, relativeTime } from '@/lib/format';
import type { TransferItem } from '@/lib/types';
import { cn } from '@/lib/utils';

/** An image or PDF Transfer Item at full size. */
export function ItemPreview({
    item,
    onClose,
}: {
    item: TransferItem | null;
    onClose: () => void;
}) {
    const src = item?.demoSrc;

    return (
        <Dialog
            open={item !== null}
            onOpenChange={(open) => !open && onClose()}
        >
            <DialogContent className="max-w-[46rem] sm:max-w-[46rem]">
                <DialogHeader>
                    <DialogTitle className="break-all">
                        {item?.name}
                    </DialogTitle>
                </DialogHeader>
                {item?.kind === 'image' && src ? (
                    <img
                        src={src}
                        alt={item.name}
                        className="max-h-[70vh] w-full rounded-lg object-contain"
                    />
                ) : src && item?.mime === 'application/pdf' ? (
                    <iframe
                        src={src}
                        title={item.name}
                        className="h-[70vh] w-full rounded-lg bg-white"
                    />
                ) : null}
            </DialogContent>
        </Dialog>
    );
}

/** One Transfer Item in the log: who sent it, the content, and what to do with it. */
export function ItemRow({
    item,
    sender,
    color,
    fresh,
    now,
    onPreview,
    onDownload,
    onDelete,
}: {
    item: TransferItem;
    sender: string;
    /** The Dozo color of the sending device. */
    color: string;
    /** Arrived while the page was open, so it fades in once. */
    fresh: boolean;
    now: number;
    onPreview: () => void;
    onDownload: () => void;
    onDelete: () => void;
}) {
    const src = item.demoSrc;

    const copy = async () => {
        if (item.kind === 'text' && item.body !== undefined) {
            await navigator.clipboard.writeText(item.body);
            toast('Text copied');

            return;
        }

        try {
            const blob = await (await fetch(src ?? '')).blob();
            await navigator.clipboard.write([
                new ClipboardItem({ [blob.type]: blob }),
            ]);
            toast('Image copied');
        } catch {
            toast('This browser cannot copy images. Save it instead.');
        }
    };

    return (
        <li
            className={cn(
                'grid grid-cols-[2rem_minmax(0,1fr)] gap-x-3 gap-y-2.5 px-4 py-3.5 md:px-5 lg:grid-cols-[2rem_minmax(0,1fr)_auto]',
                fresh && 'dz-pop',
            )}
            data-item={item.id}
        >
            <Dozo size={32} body={color} mood="calm" />

            <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-1.5">
                <p className="flex items-baseline gap-2 text-[13px]">
                    <b className="truncate">{sender}</b>
                    <span className="shrink-0 text-muted-foreground">
                        {relativeTime(item.addedAt, now)}
                    </span>
                </p>

                {item.kind === 'text' ? (
                    <p className="max-w-[70ch] [overflow-wrap:anywhere] whitespace-pre-wrap">
                        {item.body}
                    </p>
                ) : (
                    <>
                        {item.kind === 'image' && src && (
                            <button
                                type="button"
                                onClick={onPreview}
                                className="max-w-80 justify-self-start rounded-lg"
                                aria-label={`Show ${item.name} larger`}
                            >
                                <img
                                    src={src}
                                    alt={item.name}
                                    className="block max-h-60 max-w-full rounded-lg object-cover"
                                />
                            </button>
                        )}
                        <p className="flex items-center gap-3">
                            {item.kind !== 'image' && (
                                <span className="grid size-9 shrink-0 place-items-center rounded-md bg-sunken text-muted-foreground">
                                    <FileGlyph
                                        mime={item.mime}
                                        filename={item.name}
                                        className="size-5"
                                    />
                                </span>
                            )}
                            <span className="grid min-w-0 leading-snug">
                                <b className="[overflow-wrap:anywhere]">
                                    {item.name}
                                </b>
                                <span className="text-[13px] text-muted-foreground">
                                    {formatBytes(item.size)}
                                </span>
                            </span>
                        </p>
                    </>
                )}
            </div>

            <div className="col-start-2 flex items-center gap-1.5 self-start lg:col-start-3">
                {item.mime === 'application/pdf' && src && (
                    <Button variant="outline" size="sm" onClick={onPreview}>
                        Open
                    </Button>
                )}
                {(item.kind === 'text' || item.kind === 'image') && (
                    <Button variant="outline" size="sm" onClick={copy}>
                        <Copy /> Copy
                    </Button>
                )}
                {item.kind !== 'text' && (
                    <Button variant="outline" size="sm" onClick={onDownload}>
                        <DownloadSimple /> Save
                    </Button>
                )}
                <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Delete for every device"
                    onClick={onDelete}
                >
                    <Trash />
                </Button>
            </div>
        </li>
    );
}
