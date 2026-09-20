<?php

namespace App\Services;

use App\Events\MessageDeleted;
use App\Events\MessageSent;
use App\Events\MessagesRead;
use App\Models\ChatMessage;
use App\Models\Conversation;
use App\Repositories\Chat\ChatMessageRepositoryInterface;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class ChatService
{
    /**
     * Create a new service instance.
     */
    public function __construct(
        private readonly ChatMessageRepositoryInterface $chatMessageRepo,
    ) {}

    /**
     * Send a chat message with optional file or image attachment.
     */
    public function sendMessage(
        Conversation $conversation,
        int $senderId,
        ?string $body,
        ?UploadedFile $attachment = null,
    ): ChatMessage {
        return DB::transaction(function () use ($conversation, $senderId, $body, $attachment) {
            $attachmentData = [];

            if ($attachment) {
                $path = $attachment->store('chat-attachments', 'public');
                $mime = $attachment->getClientMimeType();
                $isImage = str_starts_with($mime, 'image/');

                $attachmentData = [
                    'attachment_path' => $path,
                    'attachment_name' => $attachment->getClientOriginalName(),
                    'attachment_type' => $isImage ? 'image' : 'file',
                    'attachment_size' => $attachment->getSize(),
                ];
            }

            /** @var ChatMessage $message */
            $message = $this->chatMessageRepo->create([
                'conversation_id' => $conversation->id,
                'sender_id' => $senderId,
                'body' => $body,
                ...$attachmentData,
            ]);

            $conversation->update(['last_message_at' => $message->created_at]);

            $message->load('sender:id,name,role');

            broadcast(new MessageSent($message))->toOthers();

            return $message;
        });
    }

    /**
     * Mark unread messages in conversation as read and broadcast event.
     */
    public function markConversationAsRead(Conversation $conversation, int $readerId): void
    {
        $updatedCount = $this->chatMessageRepo->markAsRead($conversation->id, $readerId);

        if ($updatedCount > 0) {
            broadcast(new MessagesRead($conversation, $readerId))->toOthers();
        }
    }

    /**
     * Delete a chat message, purge its attachment if present, and broadcast deletion.
     */
    public function deleteMessage(ChatMessage $message): void
    {
        DB::transaction(function () use ($message) {
            $conversationId = (int) $message->conversation_id;
            $messageId = (int) $message->id;

            if ($message->attachment_path && Storage::disk('public')->exists($message->attachment_path)) {
                Storage::disk('public')->delete($message->attachment_path);
            }

            $this->chatMessageRepo->delete($message);

            broadcast(new MessageDeleted($conversationId, $messageId))->toOthers();
        });
    }
}
