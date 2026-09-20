<?php

namespace App\Http\Controllers\Api\V1\Staff;

use App\Http\Controllers\Controller;
use App\Http\Requests\Chat\StartConversationRequest;
use App\Http\Requests\Chat\StoreChatMessageRequest;
use App\Http\Resources\ChatMessageResource;
use App\Http\Resources\ConversationResource;
use App\Models\ChatMessage;
use App\Models\Conversation;
use App\Repositories\Chat\ChatMessageRepositoryInterface;
use App\Repositories\Conversation\ConversationRepositoryInterface;
use App\Repositories\User\UserRepositoryInterface;
use App\Services\ChatService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class ChatController extends Controller
{
    public function __construct(
        private readonly ConversationRepositoryInterface $conversationRepo,
        private readonly ChatMessageRepositoryInterface $chatMessageRepo,
        private readonly UserRepositoryInterface $userRepo,
        private readonly ChatService $chatService,
    ) {}

    /**
     * Get store administrators available for direct staff contact.
     */
    public function admins(): JsonResponse
    {
        Gate::authorize('viewAny', Conversation::class);

        $admins = $this->userRepo->getAdmins();

        return $this->successResponse($admins, 'Admins retrieved successfully.');
    }

    /**
     * Get staff conversation list.
     */
    public function index(Request $request): JsonResponse
    {
        Gate::authorize('viewAny', Conversation::class);

        $conversations = $this->conversationRepo->paginateForUser((int) $request->user()->id);

        return $this->successResponse([
            'data' => ConversationResource::collection($conversations),
            'current_page' => $conversations->currentPage(),
            'last_page' => $conversations->lastPage(),
            'per_page' => $conversations->perPage(),
            'total' => $conversations->total(),
        ], 'Conversations retrieved successfully.');
    }

    /**
     * Get total unread messages count.
     */
    public function unreadCount(Request $request): JsonResponse
    {
        return $this->successResponse([
            'unread_count' => $this->conversationRepo->getTotalUnreadCount((int) $request->user()->id),
        ], 'Unread count retrieved successfully.');
    }

    /**
     * Start or retrieve a conversation.
     */
    public function store(StartConversationRequest $request): JsonResponse
    {
        Gate::authorize('create', Conversation::class);

        $conversation = $this->conversationRepo->findOrCreateByParticipants(
            (int) $request->user()->id,
            (int) $request->validated('user_id'),
        );

        $conversation->load(['userOne:id,name,email,role', 'userTwo:id,name,email,role']);

        return $this->successResponse(
            ConversationResource::make($conversation),
            'Conversation started successfully.',
            201,
        );
    }

    /**
     * Get messages for a specific conversation.
     */
    public function show(Request $request, Conversation $conversation): JsonResponse
    {
        Gate::authorize('view', $conversation);

        $this->chatService->markConversationAsRead($conversation, (int) $request->user()->id);

        $conversation->load(['userOne:id,name,email,role', 'userTwo:id,name,email,role']);
        $messages = $this->chatMessageRepo->paginateByConversation($conversation->id);

        return $this->successResponse([
            'conversation' => ConversationResource::make($conversation),
            'messages' => ChatMessageResource::collection($messages),
            'current_page' => $messages->currentPage(),
            'last_page' => $messages->lastPage(),
            'per_page' => $messages->perPage(),
            'total' => $messages->total(),
        ], 'Messages retrieved successfully.');
    }

    /**
     * Send a message with optional attachment.
     */
    public function sendMessage(StoreChatMessageRequest $request, Conversation $conversation): JsonResponse
    {
        Gate::authorize('create', [ChatMessage::class, $conversation]);

        $message = $this->chatService->sendMessage(
            $conversation,
            (int) $request->user()->id,
            $request->validated('body'),
            $request->file('attachment'),
        );

        return $this->successResponse(
            ChatMessageResource::make($message),
            'Message sent successfully.',
            201,
        );
    }

    /**
     * Delete a message.
     */
    public function destroyMessage(ChatMessage $message): JsonResponse
    {
        Gate::authorize('delete', $message);

        $this->chatService->deleteMessage($message);

        return $this->successResponse(null, 'Message deleted successfully.');
    }
}
