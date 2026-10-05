<?php

namespace App\Repositories\Chat;

use App\Models\ChatMessage;
use App\Repositories\Base\BaseRepository;
use Carbon\CarbonImmutable;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class ChatMessageRepository extends BaseRepository implements ChatMessageRepositoryInterface
{
    public function __construct(ChatMessage $model)
    {
        parent::__construct($model);
    }

    public function paginateByConversation(int $conversationId, int $perPage = 30): LengthAwarePaginator
    {
        $perPage = $this->normalizePerPage($perPage);

        /** @var LengthAwarePaginator<int, ChatMessage> */
        return $this->query()
            ->where('conversation_id', $conversationId)
            ->with('sender:id,name,role')
            ->orderByDesc('id')
            ->paginate($perPage);
    }

    public function latestBookingReferenceBody(int $conversationId): ?string
    {
        return $this->query()
            ->where('conversation_id', $conversationId)
            ->where('body', 'like', 'Booking: BKG-%')
            ->orderByDesc('id')
            ->value('body');
    }

    public function markAsRead(int $conversationId, int $readerId, ?int $lastMessageId = null, ?CarbonImmutable $readAt = null): int
    {
        return $this->query()
            ->where('conversation_id', $conversationId)
            ->where('sender_id', '!=', $readerId)
            ->whereNull('read_at')
            ->when($lastMessageId !== null, fn ($query) => $query->where('id', '<=', $lastMessageId))
            ->update(['read_at' => $readAt ?? CarbonImmutable::now()]);
    }
}
