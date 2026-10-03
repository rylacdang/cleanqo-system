<?php

use App\Models\Conversation;
use App\Models\User;
use Illuminate\Support\Facades\Broadcast;

Broadcast::channel('App.Models.User.{id}', function ($user, $id) {
    return (int) $user->id === (int) $id;
});

Broadcast::channel('chat.{conversationId}', function (User $user, int $conversationId) {
    $conversation = Conversation::find($conversationId);

    return $conversation ? ($conversation->hasParticipant((int) $user->id) || $user->isAdmin()) : false;
});

Broadcast::channel('shop.operations', fn (User $user): bool => true);
