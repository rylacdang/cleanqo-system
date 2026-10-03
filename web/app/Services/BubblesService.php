<?php

namespace App\Services;

use App\Ai\Agents\BubblesAssistantAgent;
use App\Enums\Language;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Log;
use Laravel\Ai\Enums\Lab;
use Laravel\Ai\Transcription;

class BubblesService
{
    /**
     * Send a message to Bubbles and get a response.
     *
     * @return array{response: string, conversation_id: string|null}
     */
    public function chat(User $user, string $message, ?string $conversationId = null, ?Language $language = null): array
    {
        $language ??= $user->settings->preferred_language;

        try {
            $agent = new BubblesAssistantAgent($user, $language);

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
                'response' => $language === Language::TAGALOG
                    ? 'May kaunting problema ngayon. Subukan ulit maya-maya, o mag-message sa staff gamit ang chat.'
                    : "I'm having a little trouble right now. Please try again in a moment, or reach out to our staff directly through the chat feature.",
                'conversation_id' => $conversationId,
            ];
        }
    }

    /**
     * Process a voice message: transcribe the audio via Groq Whisper and pass to Bubbles.
     *
     * @return array{transcription: string, response: string, conversation_id: string|null}
     */
    public function voiceChat(User $user, UploadedFile $audioFile, ?string $conversationId = null, ?Language $language = null): array
    {
        $language ??= $user->settings->preferred_language;
        try {
            $transcriptionResponse = Transcription::of($audioFile)
                ->generate(provider: Lab::Groq);

            $transcription = trim((string) $transcriptionResponse->text);

            if (empty($transcription)) {
                return [
                    'transcription' => '',
                    'response' => $language === Language::TAGALOG
                        ? 'Hindi ko gaanong narinig. Pakisubukang magsalita ulit!'
                        : "I couldn't quite catch what you said. Please try speaking again!",
                    'conversation_id' => $conversationId,
                ];
            }

            $chatResult = $this->chat($user, $transcription, $conversationId, $language);

            return [
                'transcription' => $transcription,
                'response' => $chatResult['response'],
                'conversation_id' => $chatResult['conversation_id'],
            ];
        } catch (\Throwable $e) {
            Log::error('Bubbles AI voice chat failed.', [
                'user_id' => $user->id,
                'error' => $e->getMessage(),
            ]);

            return [
                'transcription' => '',
                'response' => $language === Language::TAGALOG
                    ? 'Hindi ko maproseso ang voice command. Pakisubukang magsalita ulit o magpadala ng text message.'
                    : 'I had trouble processing that voice command. Please try speaking again or send a text message.',
                'conversation_id' => $conversationId,
            ];
        }
    }

    /**
     * Transcribe an audio file into text.
     */
    public function transcribe(UploadedFile $audioFile): string
    {
        try {
            $transcriptionResponse = Transcription::of($audioFile)
                ->generate(provider: Lab::Groq);

            return trim((string) $transcriptionResponse->text);
        } catch (\Throwable $e) {
            Log::error('Bubbles audio transcription failed.', [
                'error' => $e->getMessage(),
            ]);

            return '';
        }
    }
}
