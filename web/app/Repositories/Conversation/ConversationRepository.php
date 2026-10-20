<?php

namespace App\Repositories\Conversation;

use App\Models\Conversation;
use App\Repositories\Base\BaseRepository;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;

class ConversationRepository extends BaseRepository implements ConversationRepositoryInterface
{
    public function __construct(Conversation $model)
    {
        parent::__construct($model);
    }

    public function findByParticipants(int $userOneId, int $userTwoId): ?Conversation
    {
        [$lower, $higher] = $this->orderIds($userOneId, $userTwoId);

        /** @var Conversation|null */
        return $this->query()
            ->where('user_one_id', $lower)
            ->where('user_two_id', $higher)
            ->first();
    }

    public function findOrCreateByParticipants(int $userOneId, int $userTwoId): Conversation
    {
        [$lower, $higher] = $this->orderIds($userOneId, $userTwoId);

        /** @var Conversation */
        $conversation = $this->query()->firstOrCreate(
            ['user_one_id' => $lower, 'user_two_id' => $higher],
        );

        return $conversation->load(['userOne:id,name,email,role', 'userOne.profile:id,user_id,phone', 'userTwo:id,name,email,role', 'userTwo.profile:id,user_id,phone']);
    }

    public function findWithParticipants(int $id): ?Conversation
    {
        return $this->query()
            ->with(['userOne:id,name,email,role', 'userOne.profile:id,user_id,phone', 'userTwo:id,name,email,role', 'userTwo.profile:id,user_id,phone'])
            ->find($id);
    }

    public function loadParticipants(Conversation $conversation): Conversation
    {
        return $conversation->loadMissing([
            'userOne:id,name,email,role',
            'userOne.profile:id,user_id,phone',
            'userTwo:id,name,email,role',
            'userTwo.profile:id,user_id,phone',
        ]);
    }

    public function paginateForUser(int $userId, int $perPage = 20): LengthAwarePaginator
    {
        $perPage = $this->normalizePerPage($perPage);

        /** @var LengthAwarePaginator<int, Conversation> */
        return $this->query()
            ->where(function ($query) use ($userId) {
                $query->where('user_one_id', $userId)
                    ->orWhere('user_two_id', $userId);
            })
            ->with([
                'userOne:id,name,email,role',
                'userOne.profile:id,user_id,phone',
                'userTwo:id,name,email,role',
                'userTwo.profile:id,user_id,phone',
                'latestMessage.sender:id,name,role',
            ])
            ->withCount([
                'messages as unread_count' => function ($query) use ($userId) {
                    $query->where('sender_id', '!=', $userId)
                        ->whereNull('read_at');
                },
            ])
            ->orderByDesc('last_message_at')
            ->paginate($perPage);
    }

    public function getTotalUnreadCount(int $userId): int
    {
        return (int) DB::table('chat_messages')
            ->whereIn('conversation_id', function ($query) use ($userId) {
                $query->select('id')
                    ->from('conversations')
                    ->where('user_one_id', $userId)
                    ->orWhere('user_two_id', $userId);
            })
            ->whereNull('read_at')
            ->where('sender_id', '!=', $userId)
            ->count();
    }

    /**
     * Ensure lower ID is always user_one_id to satisfy unique index.
     *
     * @return array{0: int, 1: int}
     */
    private function orderIds(int $a, int $b): array
    {
        return $a < $b ? [$a, $b] : [$b, $a];
    }
}
