<?php

namespace App\Repositories\User;

use App\Enums\Role;
use App\Models\BookingReview;
use App\Models\ChatMessage;
use App\Models\Conversation;
use App\Models\User;
use App\Repositories\Base\BaseRepository;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;

class UserRepository extends BaseRepository implements UserRepositoryInterface
{
    public function __construct(User $user)
    {
        parent::__construct($user);
    }

    public function paginateByRole(Role $role, int $perPage = 10, ?string $search = null): LengthAwarePaginator
    {
        $perPage = $this->normalizePerPage($perPage);

        return $this->query()
            ->where('role', $role)
            ->when($search, function (Builder $query, string $term) {
                $query->where(function (Builder $q) use ($term) {
                    $q->where('name', 'like', "%{$term}%")
                        ->orWhere('email', 'like', "%{$term}%");
                });
            })
            ->latest('id')
            ->paginate($perPage)
            ->withQueryString();
    }

    public function paginateStaff(int $perPage = 10, ?string $search = null): LengthAwarePaginator
    {
        return $this->paginateByRole(Role::STAFF, $perPage, $search);
    }

    public function paginateCustomers(int $perPage = 10, ?string $search = null): LengthAwarePaginator
    {
        $customers = $this->paginateByRole(Role::CUSTOMER, $perPage, $search);

        $customers->getCollection()->load('profile')->loadCount('bookings');

        return $customers;
    }

    public function findByEmail(string $email): ?User
    {
        /** @var User|null */
        return $this->query()
            ->where('email', $email)
            ->first();
    }

    public function getAvailableChatUsers(int $excludeUserId): Collection
    {
        return $this->query()
            ->where('id', '!=', $excludeUserId)
            ->select(['id', 'name', 'email', 'role'])
            ->orderBy('name')
            ->get();
    }

    public function getAdmins(): Collection
    {
        return $this->query()
            ->where('role', Role::ADMIN)
            ->select(['id', 'name', 'email', 'role'])
            ->orderBy('name')
            ->get();
    }

    public function loadProfileDetails(User $user): User
    {
        return $user->loadMissing(['profile', 'settings']);
    }

    public function updateProfileDetails(User $user, array $data): void
    {
        $user->profile()->updateOrCreate([], $data);
        $user->unsetRelation('profile');
    }

    public function updatePreferences(User $user, array $data): void
    {
        $user->settings()->updateOrCreate([], $data);
        $user->unsetRelation('settings');
    }

    public function findForUpdate(int $id): ?User
    {
        /** @var User|null */
        return $this->query()->lockForUpdate()->find($id);
    }

    public function revokeOtherTokens(User $user, ?int $currentTokenId): void
    {
        $user->tokens()
            ->when($currentTokenId !== null, fn (Builder $query) => $query->whereKeyNot($currentTokenId))
            ->delete();
    }

    public function getChatAttachmentPathsForDeletion(User $user): array
    {
        $conversationIds = Conversation::query()
            ->where(fn (Builder $query) => $query->where('user_one_id', $user->id)->orWhere('user_two_id', $user->id))
            ->orderBy('id')
            ->lockForUpdate()
            ->pluck('id');

        return ChatMessage::query()
            ->whereIn('conversation_id', $conversationIds)
            ->whereNotNull('attachment_path')
            ->pluck('attachment_path')
            ->unique()
            ->values()
            ->all();
    }

    public function getReviewImagePathsForDeletion(User $user): array
    {
        return array_values(BookingReview::query()->where('customer_id', $user->id)
            ->select('images')->lockForUpdate()->cursor()
            ->flatMap(fn (BookingReview $review): array => array_column($review->images ?? [], 'path'))
            ->all());
    }

    public function deleteAccountData(User $user): void
    {
        $user->tokens()->delete();

        if (config('session.driver') === 'database') {
            DB::connection(config('session.connection'))
                ->table(config('session.table', 'sessions'))
                ->where('user_id', $user->id)
                ->delete();
        }

        $broker = config('auth.defaults.passwords', 'users');
        DB::table(config('auth.passwords.'.$broker.'.table', 'password_reset_tokens'))
            ->where('email', $user->email)
            ->delete();

        $connection = DB::connection(config('ai.conversations.connection'));
        $conversationsTable = config('ai.conversations.tables.conversations', 'agent_conversations');
        $messagesTable = config('ai.conversations.tables.messages', 'agent_conversation_messages');
        $ownedConversations = $connection->table($conversationsTable)
            ->where('participant_type', $user->getMorphClass())
            ->where('participant_id', $user->id);

        $connection->table($messagesTable)
            ->whereIn('conversation_id', (clone $ownedConversations)->select('id'))
            ->delete();
        $connection->table($messagesTable)
            ->where('participant_type', $user->getMorphClass())
            ->where('participant_id', $user->id)
            ->delete();
        $ownedConversations->delete();
    }
}
