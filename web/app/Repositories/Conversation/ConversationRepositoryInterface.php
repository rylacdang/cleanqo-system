<?php

namespace App\Repositories\Conversation;

use App\Models\Conversation;
use App\Repositories\Base\BaseRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

interface ConversationRepositoryInterface extends BaseRepositoryInterface
{
    /**
     * Find an existing conversation between two users.
     */
    public function findByParticipants(int $userOneId, int $userTwoId): ?Conversation;

    /**
     * Find or create a conversation between two users.
     */
    public function findOrCreateByParticipants(int $userOneId, int $userTwoId): Conversation;

    /**
     * Find a conversation with its participant profiles loaded.
     */
    public function findWithParticipants(int $id): ?Conversation;

    /**
     * Load participant profiles onto an existing conversation instance.
     */
    public function loadParticipants(Conversation $conversation): Conversation;

    /**
     * Get paginated conversations for a user with relations and unread counts.
     */
    public function paginateForUser(int $userId, int $perPage = 20): LengthAwarePaginator;

    /**
     * Get total unread message count across all conversations for a user.
     */
    public function getTotalUnreadCount(int $userId): int;
}
