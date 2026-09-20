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
        return $this->model->query()
            ->where('conversation_id', $conversationId)
            ->with('sender:id,name,role')
            ->orderByDesc('id')
            ->paginate($perPage);
    }

    public function markAsRead(int $conversationId, int $readerId): int
    {
        return $this->model->query()
            ->where('conversation_id', $conversationId)
            ->where('sender_id', '!=', $readerId)
            ->whereNull('read_at')
            ->update(['read_at' => CarbonImmutable::now()]);
    }
}
