<?php

namespace App\Policies;

use App\Models\ChatMessage;
use App\Models\Conversation;
use App\Models\User;

class ChatMessagePolicy extends BasePolicy
{
    /**
     * Determine whether the user can create messages in the conversation.
     */
    public function create(User $user, Conversation $conversation): bool
    {
        return $conversation->hasParticipant($user->id);
    }

    /**
     * Determine whether the user can delete the message.
     */
    public function delete(User $user, ChatMessage $chatMessage): bool
    {
        return $user->id === $chatMessage->sender_id || $user->isAdmin();
    }
}
