<?php

namespace App\Http\Controllers;

use App\Http\Requests\Chat\MarkConversationReadRequest;
use App\Models\Conversation;
use App\Services\ChatService;
use Illuminate\Http\JsonResponse;

class MarkConversationReadController extends Controller
{
    public function __construct(
        private readonly ChatService $chatService
    ) {}

    /**
     * Handle the incoming request.
     */
    public function __invoke(MarkConversationReadRequest $request, Conversation $conversation): JsonResponse
    {
        $readAt = $this->chatService->markConversationAsRead($conversation, (int) $request->user()->id, (int) $request->validated('last_message_id'));

        return $this->successResponse(['read_at' => $readAt], 'Messages marked as read.');
    }
}
