<?php

namespace App\Services\Bubbles;

use App\Ai\Agents\BubblesAssistantAgent;
use App\Ai\Tools\GetServiceInfoTool;
use App\Enums\Language;
use App\Models\User;
use App\Repositories\Booking\BookingRepositoryInterface;
use App\Services\OperationService;
use Illuminate\Contracts\Cache\LockTimeoutException;
use Illuminate\Http\Client\RequestException;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Cache;
use Laravel\Ai\Enums\Lab;
use Laravel\Ai\Streaming\Events\TextDelta;
use Laravel\Ai\Streaming\Events\ToolApprovalRequest;
use Laravel\Ai\Streaming\Events\ToolCall;
use Laravel\Ai\Streaming\Events\ToolResult;
use Laravel\Ai\Transcription;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Throwable;

class BubblesService
{
    public function __construct(
        private readonly GetServiceInfoTool $serviceInfo,
        private readonly BookingRepositoryInterface $bookings,
        private readonly OperationService $operationServices,
        private readonly BubblesConfirmationService $confirmations,
        private readonly BubblesReadOnlyService $readOnly,
    ) {}

    /**
     * Send a message to Bubbles and get a response.
     *
     * @return array{response: string, conversation_id: string|null}
     */
    public function chat(User $user, string $message, ?string $conversationId = null, ?Language $language = null): array
    {
        $language ??= $user->settings->preferred_language;

        $this->confirmations->authorize($user, $conversationId);

        $run = function () use ($user, $message, $conversationId, $language): array {
            $input = $this->confirmations->input($user, $conversationId, $message, $language);

            if ($input['reply'] !== null) {
                return ['response' => $input['reply'], 'conversation_id' => $conversationId];
            }

            try {
                $snapshot = $input['approval'] === null ? $this->readOnly->snapshot($user, $message) : null;
                $agent = new BubblesAssistantAgent($user, $this->bookings, $this->serviceInfo, $this->operationServices, $language, $input['approval'], $snapshot);
                $response = $conversationId
                    ? $agent->continue($conversationId, as: $user)->prompt($input['input'])
                    : $agent->forUser($user)->prompt($input['input']);

                $question = $input['approval'] === null && $response->conversationId
                    ? $this->confirmations->remember($user, $response->conversationId, $response->pendingApprovals, $language)
                    : null;

                return [
                    'response' => $this->confirmations->receipt($input['approval'], $language) ?? $question ?? (string) $response->text,
                    'conversation_id' => $response->conversationId,
                ];
            } catch (Throwable $exception) {
                return [
                    'response' => $this->confirmations->receipt($input['approval'], $language) ?? $this->chatFailureMessage($exception, $language),
                    'conversation_id' => $conversationId,
                ];
            }
        };

        try {
            return $conversationId
                ? Cache::lock($this->confirmations->key($user, $conversationId).':lock', 600)->block(3, $run)
                : $run();
        } catch (LockTimeoutException) {
            return [
                'response' => $language === Language::TAGALOG
                    ? 'May pinoproseso pang request sa usapang ito. Subukan ulit maya-maya.'
                    : 'Another request is being processed in this conversation. Please try again shortly.',
                'conversation_id' => $conversationId,
            ];
        }
    }

    /**
     * Stream public reply text and safe activity labels; keep tool payloads on the server.
     */
    public function streamChat(User $user, string $message, ?string $conversationId = null, ?Language $language = null): StreamedResponse
    {
        $language ??= $user->settings->preferred_language;

        $this->confirmations->authorize($user, $conversationId);

        return response()->stream(function () use ($user, $message, $conversationId, $language) {
            yield $this->streamEvent(['type' => 'start']);
            yield from $this->replyEvents($user, $message, $conversationId, $language, activity: true);
        }, headers: $this->streamHeaders());
    }

    /**
     * Process a voice message: transcribe the audio via OpenAI and pass to Bubbles.
     *
     * @return array{transcription: string, response: string, conversation_id: string|null}
     */
    public function voiceChat(User $user, UploadedFile $audioFile, ?string $conversationId = null, ?Language $language = null): array
    {
        $language ??= $user->settings->preferred_language;

        $this->confirmations->authorize($user, $conversationId);

        try {
            $transcriptionResponse = Transcription::of($audioFile)
                ->generate(provider: Lab::OpenAI, model: 'gpt-4o-mini-transcribe');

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
        } catch (Throwable $exception) {
            return [
                'transcription' => '',
                'response' => $this->transcriptionFailureMessage($exception, $language),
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

        $this->confirmations->authorize($user, $conversationId);

        return response()->stream(function () use ($user, $audioFile, $conversationId, $language) {
            yield $this->streamEvent(['type' => 'start']);

            try {
                $transcription = trim((string) Transcription::of($audioFile)->generate(provider: Lab::OpenAI, model: 'gpt-4o-mini-transcribe')->text);
            } catch (Throwable $exception) {
                yield $this->streamEvent(['type' => 'error', 'message' => $this->transcriptionFailureMessage($exception, $language)]);

                return;
            }

            yield $this->streamEvent(['type' => 'transcription', 'transcription' => $transcription]);
            if ($transcription === '') {
                yield $this->streamEvent(['type' => 'complete', 'response' => $language === Language::TAGALOG
                    ? 'Hindi ko gaanong narinig. Pakisubukang magsalita ulit!'
                    : "I couldn't quite catch what you said. Please try speaking again!", 'conversation_id' => $conversationId]);

                return;
            }

            yield from $this->replyEvents($user, $transcription, $conversationId, $language, activity: true);
        }, headers: $this->streamHeaders());
    }

    /**
     * Transcribe an audio file into text.
     */
    public function transcribe(UploadedFile $audioFile): string
    {
        try {
            $transcriptionResponse = Transcription::of($audioFile)
                ->generate(provider: Lab::OpenAI, model: 'gpt-4o-mini-transcribe');

            return trim((string) $transcriptionResponse->text);
        } catch (Throwable) {
            return '';
        }
    }

    /**
     * Generate reply text events and the final conversation details.
     *
     * @return \Generator<int, string>
     */
    private function replyEvents(User $user, string $message, ?string $conversationId, Language $language, bool $activity = false): \Generator
    {
        $lock = $conversationId ? Cache::lock($this->confirmations->key($user, $conversationId).':lock', 600) : null;
        $approval = null;

        try {
            $lock?->block(3);
            $input = $this->confirmations->input($user, $conversationId, $message, $language);
            $approval = $input['approval'];

            if ($input['reply'] !== null) {
                yield $this->streamEvent(['type' => 'delta', 'delta' => $input['reply']]);
                yield $this->streamEvent(['type' => 'complete', 'response' => $input['reply'], 'conversation_id' => $conversationId]);

                return;
            }

            $snapshot = null;
            if ($approval === null) {
                $lookup = $this->readOnly->snapshotEvents($user, $message);
                foreach ($lookup as $step) {
                    if ($activity) {
                        yield $this->streamEvent(['type' => 'activity', ...$step]);
                    }
                }
                $snapshot = $lookup->getReturn();
            }
            $agent = new BubblesAssistantAgent($user, $this->bookings, $this->serviceInfo, $this->operationServices, $language, $approval, $snapshot);
            $stream = $conversationId
                ? $agent->continue($conversationId, as: $user)->stream($input['input'])
                : $agent->forUser($user)->stream($input['input']);

            $messageId = null;
            $pending = [];
            $activityIds = [];

            if ($activity && $approval !== null) {
                $activityIds[$approval['id']] = 'tool-1';
                yield $this->activityEvent('tool-1', $approval['kind'] === 'booking' ? 'ChangeBookingStatusTool' : 'ChangeMachineStatusTool', 'running');
            }

            foreach ($stream as $event) {
                if ($activity && ($event instanceof ToolCall || $event instanceof ToolResult)) {
                    $tool = $event instanceof ToolCall ? $event->toolCall : $event->toolResult;
                    $activityIds[$tool->id] ??= 'tool-'.(count($activityIds) + 1);
                    $status = 'running';
                    if ($event instanceof ToolResult) {
                        $result = is_string($tool->result) ? json_decode($tool->result, true) : $tool->result;
                        $status = ! $event->successful || $event->denied || (is_array($result) && (isset($result['error']) || ($result['success'] ?? true) === false)) ? 'failed' : 'completed';
                        if ($event->successful && is_array($result) && ($result['confirmation_required'] ?? false) === true) {
                            $status = 'awaiting_confirmation';
                        }
                    }
                    yield $this->activityEvent($activityIds[$tool->id], $tool->name, $status);
                }

                if ($event instanceof ToolApprovalRequest) {
                    $pending = [...$pending, ...$event->pendingApprovals->all()];
                    if ($activity) {
                        foreach ($event->pendingApprovals as $request) {
                            $activityIds[$request->id] ??= 'tool-'.(count($activityIds) + 1);
                            $preview = json_decode($request->reason ?? '{}', true);
                            yield $this->activityEvent($activityIds[$request->id], $request->tool, ($preview['success'] ?? false) === true ? 'awaiting_confirmation' : 'failed');
                        }
                    }
                }

                if ($event instanceof TextDelta) {
                    $delta = $messageId !== null && $messageId !== $event->messageId ? "\n\n".$event->delta : $event->delta;
                    $messageId = $event->messageId;

                    yield $this->streamEvent(['type' => 'delta', 'delta' => $delta]);
                }
            }

            $question = $approval === null && $stream->conversationId
                ? $this->confirmations->remember($user, $stream->conversationId, $pending, $language)
                : null;
            $final = $this->confirmations->receipt($approval, $language) ?? $question ?? ($stream->text ?? '');

            if ($question !== null || $approval !== null) {
                yield $this->streamEvent(['type' => 'delta', 'delta' => "\n\n".$final]);
            }

            yield $this->streamEvent(['type' => 'complete', 'response' => $final, 'conversation_id' => $stream->conversationId]);
        } catch (Throwable $exception) {
            $receipt = $this->confirmations->receipt($approval, $language);

            yield $this->streamEvent($receipt !== null
                ? ['type' => 'complete', 'response' => $receipt, 'conversation_id' => $conversationId]
                : ['type' => 'error', 'message' => $this->chatFailureMessage($exception, $language)]);
        } finally {
            $lock?->release();
        }
    }

    /**
     * Return voice failure guidance without retrying the upload.
     */
    private function transcriptionFailureMessage(Throwable $exception, Language $language): string
    {
        $response = null;
        for ($cause = $exception; $cause !== null; $cause = $cause->getPrevious()) {
            if ($cause instanceof RequestException) {
                $response = $cause->response;
                break;
            }
        }

        $code = $response?->json('error.code');

        if ($response?->status() === 429) {
            if (in_array($code, ['insufficient_quota', 'credit_balance_exhausted', 'organization_spend_limit_exceeded', 'project_spend_limit_exceeded', 'organization_usage_limit_exceeded'], true)) {
                return $language === Language::TAGALOG
                    ? 'Pansamantalang hindi available ang voice. Magpadala ng text message o makipag-ugnayan sa staff.'
                    : 'Voice is temporarily unavailable. Please send a text message or contact staff.';
            }

            $retryAfter = $response->header('retry-after');
            if (is_numeric($retryAfter) && (float) $retryAfter > 0) {
                $seconds = (int) ceil((float) $retryAfter);

                return $language === Language::TAGALOG
                    ? "Busy ang voice ni Bubbles ngayon. Maghintay ng {$seconds} segundo bago subukan ulit, o magpadala ng text message."
                    : "Bubbles voice is busy right now. Please wait {$seconds} seconds before trying again, or send a text message.";
            }

            return $language === Language::TAGALOG
                ? 'Busy ang voice ni Bubbles ngayon. Subukan ulit maya-maya, o magpadala ng text message.'
                : 'Bubbles voice is busy right now. Please try again shortly, or send a text message.';
        }

        return $language === Language::TAGALOG
            ? 'Hindi ko maproseso ang voice command. Pakisubukang magsalita ulit o magpadala ng text message.'
            : 'I had trouble processing that voice command. Please try speaking again or send a text message.';
    }

    /**
     * Explain provider throttling without retrying a request that may already have run booking tools.
     */
    private function chatFailureMessage(Throwable $exception, Language $language): string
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
     * Send only allowlisted task names and opaque per-reply IDs to clients.
     */
    private function activityEvent(string $id, string $tool, string $status): string
    {
        $task = match ($tool) {
            'GetMachineStatusTool' => 'machines',
            'GetCustomerBookingsTool', 'GetStaffBookingsTool', 'LookupBookingTool' => 'bookings',
            'GetServiceInfoTool' => 'services',
            'GetSupplyLevelsTool' => 'supplies',
            'CreateBookingTool' => 'create_booking',
            'ChangeBookingStatusTool' => 'booking_status',
            'ChangeMachineStatusTool' => 'machine_status',
            'ChangeOperationStatusTool' => 'operations',
            default => 'request',
        };

        return $this->streamEvent(['type' => 'activity', 'id' => $id, 'task' => $task, 'status' => $status]);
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
