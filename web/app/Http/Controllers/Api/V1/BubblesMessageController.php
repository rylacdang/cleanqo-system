<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\Language;
use App\Http\Controllers\Controller;
use App\Http\Requests\Ai\BubblesMessageRequest;
use App\Services\Bubbles\BubblesService;
use Illuminate\Http\JsonResponse;
use Symfony\Component\HttpFoundation\StreamedResponse;

class BubblesMessageController extends Controller
{
    public function __construct(
        private readonly BubblesService $bubblesService,
    ) {}

    /**
     * Handle a Bubbles AI chatbot message.
     */
    public function __invoke(BubblesMessageRequest $request): JsonResponse|StreamedResponse
    {
        if ($request->accepts('text/event-stream') && ! $request->accepts('application/json')) {
            return $this->bubblesService->streamChat($request->user(), (string) $request->validated('message'), $request->validated('conversation_id'), Language::tryFrom((string) $request->validated('language')));
        }

        $result = $this->bubblesService->chat($request->user(), (string) $request->validated('message'), $request->validated('conversation_id'), Language::tryFrom((string) $request->validated('language')));

        return $this->successResponse($result, 'Bubbles responded successfully.');
    }
}
