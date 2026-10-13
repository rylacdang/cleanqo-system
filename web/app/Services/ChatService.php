<?php

namespace App\Services;

use App\Events\MessageDeleted;
use App\Events\MessageSent;
use App\Events\MessagesRead;
use App\Models\ChatMessage;
use App\Models\Conversation;
use App\Repositories\Chat\ChatMessageRepositoryInterface;
use Carbon\CarbonImmutable;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use RuntimeException;
use Throwable;

class ChatService
{
    public function __construct(
        private readonly ChatMessageRepositoryInterface $chatMessageRepo,
    ) {}

    /**
     * Send a chat message with an optional image, audio, or file attachment.
     */
    public function sendMessage(Conversation $conversation, int $senderId, ?string $body, ?UploadedFile $attachment = null): ChatMessage
    {
        $attachmentData = [];

        // Perform disk I/O outside DB transaction to prevent holding DB locks
        if ($attachment) {
            $path = $attachment->store('chat-attachments', 'public');
            if ($path === false) {
                throw new RuntimeException('Could not store the chat attachment.');
            }
            $mime = $attachment->getMimeType() ?? 'application/octet-stream';
            $type = match (true) {
                str_starts_with($mime, 'image/') => 'image',
                str_starts_with($mime, 'audio/'), in_array($mime, ['video/mp4', 'video/webm', 'application/ogg'], true) => 'audio',
                default => 'file',
            };

            $attachmentData = [
                'attachment_path' => $path,
                'attachment_name' => $attachment->getClientOriginalName(),
                'attachment_type' => $type,
                'attachment_size' => $attachment->getSize(),
            ];
        }

        try {
            /** @var ChatMessage $message */
            $message = DB::transaction(function () use ($conversation, $senderId, $body, $attachmentData) {
                /** @var ChatMessage $msg */
                $msg = $this->chatMessageRepo->create([
                    'conversation_id' => $conversation->id,
                    'sender_id' => $senderId,
                    'body' => $body,
                    ...$attachmentData,
                ]);

                $conversation->update(['last_message_at' => $msg->created_at]);

                return $msg;
            });
        } catch (Throwable $exception) {
            if (isset($attachmentData['attachment_path'])) {
                try {
                    if (! Storage::disk('public')->delete($attachmentData['attachment_path'])) {
                        throw new RuntimeException('Chat attachment cleanup failed.');
                    }
                } catch (Throwable $cleanupException) {
                    report($cleanupException);
                }
            }
            throw $exception;
        }

        // Eager load sender for API resource payload
        $message->load('sender:id,name,role');

        // Broadcast outside DB transaction; pass recipientId to prevent redundant DB query
        $recipientId = $conversation->getOtherUserId($senderId);
        broadcast(new MessageSent($message, $recipientId))->toOthers();

        return $message;
    }

    /**
     * Mark unread messages in conversation as read and broadcast event.
     */
    public function markConversationAsRead(Conversation $conversation, int $readerId, ?int $lastMessageId = null): string
    {
        $readAt = CarbonImmutable::now();
        $updatedCount = $this->chatMessageRepo->markAsRead($conversation->id, $readerId, $lastMessageId, $readAt);

        if ($updatedCount > 0) {
            broadcast(new MessagesRead($conversation, $readerId, $readAt->toIso8601String(), $lastMessageId))->toOthers();
        }

        return $readAt->toIso8601String();
    }

    /**
     * Delete a chat message, purge its attachment if present, and broadcast deletion.
     */
    public function deleteMessage(ChatMessage $message): void
    {
        $conversationId = (int) $message->conversation_id;
        $messageId = (int) $message->id;
        $attachmentPath = $message->attachment_path;

        // Atomic single delete without redundant transaction roundtrip
        $this->chatMessageRepo->delete($message);

        // Safe idempotent file deletion without extra stat/exists call
        if ($attachmentPath) {
            Storage::disk('public')->delete($attachmentPath);
        }

        broadcast(new MessageDeleted($conversationId, $messageId))->toOthers();
    }
}
