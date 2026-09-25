<?php

namespace App\Services;

use App\Ai\Agents\BubblesAssistantAgent;
use App\Models\User;
use Illuminate\Support\Facades\Log;

class BubblesService
{
    /**
     * Send a message to Bubbles and get a response.
     *
     * @return array{response: string, conversation_id: string|null}
     */
    public function chat(User $user, string $message, ?string $conversationId = null): array
    {
        try {
            $agent = new BubblesAssistantAgent($user);

            $response = $conversationId
                ? $agent->continue($conversationId, as: $user)->prompt($message)
                : $agent->forUser($user)->prompt($message);

            return [
                'response' => (string) $response->text,
                'conversation_id' => $response->conversationId,
            ];
        } catch (\Throwable $e) {
            Log::error('Bubbles AI chat failed.', [
                'user_id' => $user->id,
                'error' => $e->getMessage(),
            ]);

            return [
                'response' => "I'm having a little trouble right now. Please try again in a moment, or reach out to our staff directly through the chat feature.",
                'conversation_id' => $conversationId,
            ];
        }
    }
}
