<?php

namespace App\Actions\Transfers;

use App\Enums\TransferItemKind;
use App\Models\TransferItem;
use App\Models\TransferParticipant;
use App\Models\TransferSession;
use App\Services\FileStore;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Throwable;

final class AddTransferItemAction
{
    public function __construct(
        private readonly TouchTransferSessionAction $touch,
        private readonly FileStore $files,
    ) {}

    public function handle(
        TransferSession $session,
        TransferParticipant $participant,
        ?UploadedFile $file,
        ?string $body,
    ): TransferItem {
        $path = null;
        try {
            if ($file !== null) {
                $path = $this->files->storeAs(
                    $file,
                    "transfers/{$session->access_code}",
                    Str::random(16).'.'.$file->getClientOriginalExtension(),
                );
            }

            return DB::transaction(function () use ($session, $participant, $file, $body, $path): TransferItem {
                // Must stay the first query. Inserting the item takes a shared lock on the
                // session row, and two uploads that both hold one deadlock on the update below.
                $session = TransferSession::query()->lockForUpdate()->findOrFail($session->id);

                $item = $session->items()->create([
                    'transfer_participant_id' => $participant->id,
                    'kind' => $file === null
                        ? TransferItemKind::Text
                        : (str_starts_with((string) $file->getMimeType(), 'image/') ? TransferItemKind::Image : TransferItemKind::File),
                    'name' => $file?->getClientOriginalName() ?? 'Text from '.$participant->label,
                    'mime_type' => $file?->getMimeType() ?? 'text/plain',
                    'size_bytes' => $file?->getSize() ?? strlen((string) $body),
                    'storage_path' => $path,
                    'body' => $body,
                ]);
                $this->touch->handle($session, $participant, 'added '.$item->name);

                return $item->load('participant');
            });
        } catch (Throwable $exception) {
            if (is_string($path)) {
                $this->files->delete($path);
            }
            throw $exception;
        }
    }
}
