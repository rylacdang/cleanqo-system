<?php

namespace App\Http\Controllers;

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
use Inertia\Response;

class ChatController extends Controller
{
    public function __construct(
        private readonly ConversationRepositoryInterface $conversationRepo,
        private readonly ChatMessageRepositoryInterface $chatMessageRepo,
        private readonly UserRepositoryInterface $userRepo,
        private readonly ChatService $chatService,
    ) {}

    /**
     * Display a listing of the conversations.
     */
    public function index(Request $request): Response
    {
        Gate::authorize('viewAny', Conversation::class);

        $conversations = $this->conversationRepo->paginateForUser((int) $request->user()->id);

        return inertia('chat/index', [
            'conversations' => ConversationResource::collection($conversations),
            'users' => $this->userRepo->getAvailableChatUsers((int) $request->user()->id),
        ]);
    }

    /**
     * Display the specified conversation with messages.
     */
    public function show(Request $request, Conversation $conversation): Response
    {
        Gate::authorize('view', $conversation);

        $this->chatService->markConversationAsRead($conversation, (int) $request->user()->id);

        $conversation->load(['userOne:id,name,email,role', 'userTwo:id,name,email,role']);
        $messages = $this->chatMessageRepo->paginateByConversation($conversation->id);
        $conversations = $this->conversationRepo->paginateForUser((int) $request->user()->id);

        return inertia('chat/show', [
            'conversations' => ConversationResource::collection($conversations),
            'conversation' => ConversationResource::make($conversation),
            'messages' => ChatMessageResource::collection($messages),
            'users' => $this->userRepo->getAvailableChatUsers((int) $request->user()->id),
        ]);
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
