<?php

namespace App\Http\Resources;

use App\Models\Conversation;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Http\Resources\MissingValue;

/**
 * @mixin Conversation
 */
class ConversationResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $authUserId = (int) $request->user()?->id;

        return [
            'id' => $this->id,
            'other_user' => $this->getOtherUser($authUserId),
            'latest_message' => ChatMessageResource::make($this->whenLoaded('latestMessage')),
            'unread_count' => (int) ($this->unread_count ?? 0),
            'last_message_at' => $this->last_message_at?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }

    /**
     * Get the other participant's profile details.
     *
     * @return array<string, mixed>|null
     */
    private function getOtherUser(int $authUserId): ?array
    {
        $otherUser = $this->user_one_id === $authUserId
            ? $this->whenLoaded('userTwo')
            : $this->whenLoaded('userOne');

        if (! $otherUser || $otherUser instanceof MissingValue) {
            return null;
        }

        return [
            'id' => $otherUser->id,
            'name' => $otherUser->name,
            'email' => $otherUser->email,
            'phone' => $otherUser->relationLoaded('profile') ? $otherUser->profile?->phone : null,
            'role' => $otherUser->role?->value,
            'role_label' => $otherUser->role?->label(),
        ];
    }
}
