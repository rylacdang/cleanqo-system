<?php

namespace App\Repositories\Chat;

use App\Repositories\Base\BaseRepositoryInterface;
use Carbon\CarbonImmutable;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

interface ChatMessageRepositoryInterface extends BaseRepositoryInterface
{
    /**
     * Get paginated messages for a conversation, newest first.
     */
    public function paginateByConversation(int $conversationId, int $perPage = 30): LengthAwarePaginator;

    /**
     * Read the latest booking reference independently of message pagination.
     */
    public function latestBookingReferenceBody(int $conversationId): ?string;

    /**
     * Mark all unread messages in a conversation as read (messages not sent by reader).
     */
    public function markAsRead(int $conversationId, int $readerId, ?int $lastMessageId = null, ?CarbonImmutable $readAt = null): int;
}
