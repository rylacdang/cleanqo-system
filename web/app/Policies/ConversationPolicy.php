<?php

namespace App\Policies;

use App\Models\Conversation;
use App\Models\User;

class ConversationPolicy extends BasePolicy
{
    /**
     * Determine whether the user can view their conversations list.
     */
    public function viewAny(User $user): bool
    {
        return true;
    }

    /**
     * Determine whether the user can view the conversation.
     */
    public function view(User $user, Conversation $conversation): bool
    {
        return $conversation->hasParticipant($user->id) || $user->isAdmin();
    }

    /**
     * Determine whether the user can create a conversation.
     */
    public function create(User $user): bool
    {
        return true;
    }
}
