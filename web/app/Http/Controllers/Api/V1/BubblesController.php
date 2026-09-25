<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Ai\BubblesMessageRequest;
use App\Services\BubblesService;
use Illuminate\Http\JsonResponse;

class BubblesController extends Controller
{
    public function __construct(
        private readonly BubblesService $bubblesService,
    ) {}

    /**
     * Handle a Bubbles AI chatbot message.
     */
    public function __invoke(BubblesMessageRequest $request): JsonResponse
    {
        $result = $this->bubblesService->chat(
            user: $request->user(),
            message: (string) $request->validated('message'),
            conversationId: $request->validated('conversation_id'),
        );

        return $this->successResponse($result, 'Bubbles responded successfully.');
    }
}
