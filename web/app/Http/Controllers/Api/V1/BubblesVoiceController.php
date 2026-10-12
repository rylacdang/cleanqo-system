<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\Language;
use App\Http\Controllers\Controller;
use App\Http\Requests\Ai\BubblesVoiceRequest;
use App\Services\Bubbles\BubblesService;
use Illuminate\Http\JsonResponse;
use Symfony\Component\HttpFoundation\StreamedResponse;

class BubblesVoiceController extends Controller
{
    public function __construct(
        private readonly BubblesService $bubblesService,
    ) {}

    /**
     * Handle a Bubbles AI voice command: transcribes audio and responds.
     */
    public function __invoke(BubblesVoiceRequest $request): JsonResponse|StreamedResponse
    {
        if ($request->accepts('text/event-stream') && ! $request->accepts('application/json')) {
            return $this->bubblesService->streamVoiceChat($request->user(), $request->file('audio'), $request->validated('conversation_id'), Language::tryFrom((string) $request->validated('language')));
        }

        $result = $this->bubblesService->voiceChat($request->user(), $request->file('audio'), $request->validated('conversation_id'), Language::tryFrom((string) $request->validated('language')));

        return $this->successResponse($result, 'Voice command processed successfully.');
    }
}
