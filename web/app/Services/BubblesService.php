<?php

namespace App\Services;

use App\Ai\Agents\BubblesAssistantAgent;
use App\Ai\Tools\GetServiceInfoTool;
use App\Enums\Language;
use App\Models\User;
use App\Repositories\Booking\BookingRepositoryInterface;
use Illuminate\Http\Client\RequestException;
use Illuminate\Http\UploadedFile;
use Laravel\Ai\Enums\Lab;
use Laravel\Ai\Streaming\Events\TextDelta;
use Laravel\Ai\Transcription;
use Symfony\Component\HttpFoundation\StreamedResponse;

class BubblesService
{
    public function __construct(
        private readonly GetServiceInfoTool $serviceInfo,
        private readonly BookingRepositoryInterface $bookings,
        private readonly OperationService $operationServices,
    ) {}

    /**
     * Send a message to Bubbles and get a response.
     *
     * @return array{response: string, conversation_id: string|null}
     */
    public function chat(User $user, string $message, ?string $conversationId = null, ?Language $language = null): array
    {
        $language ??= $user->settings->preferred_language;

        try {
            $agent = new BubblesAssistantAgent($user, $this->bookings, $this->serviceInfo, $this->operationServices, $language);

            $response = $conversationId
                ? $agent->continue($conversationId, as: $user)->prompt($message)
                : $agent->forUser($user)->prompt($message);

            return [
                'response' => (string) $response->text,
                'conversation_id' => $response->conversationId,
            ];
        } catch (\Throwable $e) {
            return [
                'response' => $this->chatFailureMessage($e, $language),
                'conversation_id' => $conversationId,
            ];
        }
    }

    /**
     * Stream public reply text only; keep reasoning and tool payloads on the server.
     */
    public function streamChat(User $user, string $message, ?string $conversationId = null, ?Language $language = null): StreamedResponse
    {
        $language ??= $user->settings->preferred_language;

        return response()->stream(function () use ($user, $message, $conversationId, $language) {
            yield $this->streamEvent(['type' => 'start']);
            yield from $this->replyEvents($user, $message, $conversationId, $language);
        }, headers: $this->streamHeaders());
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
        } catch (\Throwable) {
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
     * Send the transcript before generating the reply so voice clients can render immediately.
     */
    public function streamVoiceChat(User $user, UploadedFile $audioFile, ?string $conversationId = null, ?Language $language = null): StreamedResponse
    {
        $language ??= $user->settings->preferred_language;

        return response()->stream(function () use ($user, $audioFile, $conversationId, $language) {
            yield $this->streamEvent(['type' => 'start']);

            try {
                $transcription = trim((string) Transcription::of($audioFile)->generate(provider: Lab::Groq)->text);
            } catch (\Throwable) {
                yield $this->streamEvent(['type' => 'error', 'message' => $language === Language::TAGALOG
                    ? 'Hindi ko maproseso ang voice command. Pakisubukang magsalita ulit o magpadala ng text message.'
                    : 'I had trouble processing that voice command. Please try speaking again or send a text message.']);

                return;
            }

            yield $this->streamEvent(['type' => 'transcription', 'transcription' => $transcription]);
            if ($transcription === '') {
                yield $this->streamEvent(['type' => 'complete', 'response' => $language === Language::TAGALOG
                    ? 'Hindi ko gaanong narinig. Pakisubukang magsalita ulit!'
                    : "I couldn't quite catch what you said. Please try speaking again!", 'conversation_id' => $conversationId]);

                return;
            }

            yield from $this->replyEvents($user, $transcription, $conversationId, $language);
        }, headers: $this->streamHeaders());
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
        } catch (\Throwable) {
            return '';
        }
    }

    /**
     * Generate reply text events and the final conversation details.
     *
     * @return \Generator<int, string>
     */
    private function replyEvents(User $user, string $message, ?string $conversationId, Language $language): \Generator
    {
        try {
            $agent = new BubblesAssistantAgent($user, $this->bookings, $this->serviceInfo, $this->operationServices, $language);

            $stream = $conversationId
                ? $agent->continue($conversationId, as: $user)->stream($message)
                : $agent->forUser($user)->stream($message);

            $messageId = null;
            foreach ($stream as $event) {
                if ($event instanceof TextDelta) {
                    $delta = $messageId !== null && $messageId !== $event->messageId ? "\n\n".$event->delta : $event->delta;
                    $messageId = $event->messageId;
                    yield $this->streamEvent(['type' => 'delta', 'delta' => $delta]);
                }
            }

            yield $this->streamEvent(['type' => 'complete', 'response' => $stream->text ?? '', 'conversation_id' => $stream->conversationId]);
        } catch (\Throwable $e) {
            yield $this->streamEvent(['type' => 'error', 'message' => $this->chatFailureMessage($e, $language)]);
        }
    }

    /**
     * Explain provider throttling without retrying a request that may already have run booking tools.
     */
    private function chatFailureMessage(\Throwable $exception, Language $language): string
    {
        $response = null;
        for ($cause = $exception; $cause !== null; $cause = $cause->getPrevious()) {
            if ($cause instanceof RequestException) {
                $response = $cause->response;
                break;
            }
        }

        if ($response?->status() === 429) {
            $retryAfter = $response->header('retry-after');
            if (is_numeric($retryAfter) && (float) $retryAfter > 0) {
                $seconds = (int) ceil((float) $retryAfter);

                return $language === Language::TAGALOG
                    ? "Busy si Bubbles ngayon. Maghintay ng {$seconds} segundo bago subukan ulit. Kung booking ang ginawa mo, tingnan muna ang bookings mo bago ulitin."
                    : "Bubbles is busy right now. Please wait {$seconds} seconds before trying again. If you requested a booking, check your bookings before resending it.";
            }

            return $language === Language::TAGALOG
                ? 'Busy si Bubbles ngayon. Subukan ulit maya-maya. Kung booking ang ginawa mo, tingnan muna ang bookings mo bago ulitin.'
                : 'Bubbles is busy right now. Please try again shortly. If you requested a booking, check your bookings before resending it.';
        }

        return $language === Language::TAGALOG
            ? 'May kaunting problema ngayon. Subukan ulit maya-maya, o mag-message sa staff gamit ang chat.'
            : "I'm having a little trouble right now. Please try again in a moment, or reach out to our staff directly through the chat feature.";
    }

    /**
     * Encode a public event as a server-sent event frame.
     *
     * @param  array<string, mixed>  $event
     */
    private function streamEvent(array $event): string
    {
        return 'data: '.json_encode($event, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE)."\n\n";
    }

    /**
     * Prevent buffering and caching of streamed replies.
     *
     * @return array<string, string>
     */
    private function streamHeaders(): array
    {
        return ['Content-Type' => 'text/event-stream', 'Cache-Control' => 'no-cache, no-transform', 'X-Accel-Buffering' => 'no'];
    }
}
