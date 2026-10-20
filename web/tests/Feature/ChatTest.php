<?php

use App\Enums\Role;
use App\Events\MessageDeleted;
use App\Events\MessageSent;
use App\Events\MessagesRead;
use App\Models\ChatMessage;
use App\Models\Conversation;
use App\Models\User;
use App\Models\UserProfile;
use App\Repositories\Chat\ChatMessageRepositoryInterface;
use App\Services\ChatService;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->admin = User::factory()->create(['role' => Role::ADMIN, 'name' => 'Admin User']);
    $this->staff = User::factory()->create(['role' => Role::STAFF, 'name' => 'Staff Member']);
    $this->customer = User::factory()->create(['role' => Role::CUSTOMER, 'name' => 'Customer Alice']);
    $this->otherCustomer = User::factory()->create(['role' => Role::CUSTOMER, 'name' => 'Customer Bob']);

    Storage::fake('public');
    Event::fake();
});

test('chat exposes the other participants saved phone or null', function (string $role, ?string $phone) {
    $user = $this->{$role};
    $otherUser = $role === 'customer' ? $this->staff : $this->customer;
    if ($phone !== null) {
        UserProfile::factory()->for($otherUser)->create(['phone' => $phone]);
    }

    $response = $this->actingAs($user, 'sanctum')->postJson("/api/v1/{$role}/chat", ['user_id' => $otherUser->id]);

    $response->assertCreated()->assertJsonPath('data.other_user.phone', $phone);
    $conversationId = $response->json('data.id');
    $this->getJson("/api/v1/{$role}/chat/{$conversationId}")
        ->assertOk()->assertJsonPath('data.conversation.other_user.phone', $phone);
    $this->getJson("/api/v1/{$role}/chat")
        ->assertOk()->assertJsonPath('data.data.0.other_user.phone', $phone);
})->with([
    'customer calls staff' => ['customer', '09123456789'],
    'staff calls customer' => ['staff', '09987654321'],
    'staff without phone' => ['customer', null],
    'customer without phone' => ['staff', null],
]);

test('booking reference survives pagination for both chat participants', function (string $role) {
    $conversation = Conversation::create([
        'user_one_id' => min($this->customer->id, $this->staff->id),
        'user_two_id' => max($this->customer->id, $this->staff->id),
    ]);
    $referenceBody = "Booking: BKG-20261005-1001\n\nPlease check my laundry.";
    ChatMessage::create([
        'conversation_id' => $conversation->id,
        'sender_id' => $this->customer->id,
        'body' => $referenceBody,
    ]);
    for ($index = 0; $index < 31; $index++) {
        ChatMessage::create([
            'conversation_id' => $conversation->id,
            'sender_id' => $this->staff->id,
            'body' => 'Follow-up message',
        ]);
    }
    $otherConversation = Conversation::create([
        'user_one_id' => min($this->otherCustomer->id, $this->staff->id),
        'user_two_id' => max($this->otherCustomer->id, $this->staff->id),
    ]);
    ChatMessage::create([
        'conversation_id' => $otherConversation->id,
        'sender_id' => $this->otherCustomer->id,
        'body' => "Booking: BKG-20261005-OTHER\n\nAnother booking.",
    ]);

    $this->actingAs($this->{$role}, 'sanctum')
        ->getJson("/api/v1/{$role}/chat/{$conversation->id}")
        ->assertOk()
        ->assertJsonCount(30, 'data.messages')
        ->assertJsonPath('data.messages.0.body', 'Follow-up message')
        ->assertJsonPath('data.booking_reference_body', $referenceBody);
})->with(['customer', 'staff']);

test('chat returns the newest booking reference and null when none exists', function () {
    $conversation = Conversation::create([
        'user_one_id' => min($this->customer->id, $this->staff->id),
        'user_two_id' => max($this->customer->id, $this->staff->id),
    ]);

    $this->actingAs($this->staff, 'sanctum')
        ->getJson("/api/v1/staff/chat/{$conversation->id}")
        ->assertOk()
        ->assertJsonPath('data.booking_reference_body', null);

    foreach (['BKG-20261005-1001', 'BKG-20261005-1002'] as $code) {
        ChatMessage::create([
            'conversation_id' => $conversation->id,
            'sender_id' => $this->customer->id,
            'body' => "Booking: {$code}\n\nHello.",
        ]);
    }

    $this->getJson("/api/v1/staff/chat/{$conversation->id}")
        ->assertOk()
        ->assertJsonPath('data.booking_reference_body', "Booking: BKG-20261005-1002\n\nHello.");
});

test('user can start or retrieve a conversation with another user via API', function () {
    $response = $this->actingAs($this->customer, 'sanctum')
        ->postJson('/api/v1/customer/chat', [
            'user_id' => $this->staff->id,
        ]);

    $response->assertStatus(201)
        ->assertJsonPath('success', true)
        ->assertJsonPath('data.other_user.id', $this->staff->id)
        ->assertJsonPath('data.other_user.name', 'Staff Member');

    $this->assertDatabaseHas('conversations', [
        'user_one_id' => min($this->customer->id, $this->staff->id),
        'user_two_id' => max($this->customer->id, $this->staff->id),
    ]);
});

test('user cannot start a conversation with themselves', function () {
    $response = $this->actingAs($this->customer, 'sanctum')
        ->postJson('/api/v1/customer/chat', [
            'user_id' => $this->customer->id,
        ]);

    $response->assertStatus(422)
        ->assertJsonValidationErrors(['user_id']);
});

test('user can send a text message and it broadcasts MessageSent', function () {
    $conversation = Conversation::create([
        'user_one_id' => min($this->customer->id, $this->staff->id),
        'user_two_id' => max($this->customer->id, $this->staff->id),
    ]);

    $response = $this->actingAs($this->customer, 'sanctum')
        ->postJson("/api/v1/customer/chat/{$conversation->id}/messages", [
            'body' => 'Hello from Alice!',
        ]);

    $response->assertStatus(201)
        ->assertJsonPath('success', true)
        ->assertJsonPath('data.body', 'Hello from Alice!')
        ->assertJsonPath('data.sender.id', $this->customer->id);

    $this->assertDatabaseHas('chat_messages', [
        'conversation_id' => $conversation->id,
        'sender_id' => $this->customer->id,
        'body' => 'Hello from Alice!',
    ]);

    Event::assertDispatched(MessageSent::class, function (MessageSent $event) use ($conversation) {
        return $event->message->conversation_id === $conversation->id
            && $event->message->body === 'Hello from Alice!';
    });
});

test('message broadcast reaches the conversation and recipient user channels', function () {
    $conversation = Conversation::create([
        'user_one_id' => min($this->customer->id, $this->staff->id),
        'user_two_id' => max($this->customer->id, $this->staff->id),
    ]);

    $this->actingAs($this->customer, 'sanctum')
        ->postJson("/api/v1/customer/chat/{$conversation->id}/messages", [
            'body' => 'Ping for inbox',
        ])
        ->assertStatus(201);

    Event::assertDispatched(MessageSent::class, function (MessageSent $event) {
        return true;
    });

    $dispatched = Event::dispatched(MessageSent::class);
    $names = collect($dispatched[0][0]->broadcastOn())->map(fn ($channel) => $channel->name)->all();

    expect($names)->toContain('private-chat.'.$conversation->id)
        ->and($names)->toContain('private-App.Models.User.'.$this->staff->id);
});

test('user can send a message with an image attachment', function () {
    $conversation = Conversation::create([
        'user_one_id' => min($this->customer->id, $this->staff->id),
        'user_two_id' => max($this->customer->id, $this->staff->id),
    ]);

    $file = UploadedFile::fake()->image('receipt.jpg', 600, 400);

    $response = $this->actingAs($this->customer, 'sanctum')
        ->postJson("/api/v1/customer/chat/{$conversation->id}/messages", [
            'body' => 'Check this receipt',
            'attachment' => $file,
        ]);

    $response->assertStatus(201)
        ->assertJsonPath('success', true)
        ->assertJsonPath('data.attachment.name', 'receipt.jpg')
        ->assertJsonPath('data.attachment.type', 'image');

    $message = ChatMessage::where('conversation_id', $conversation->id)->first();
    expect($message)->not->toBeNull();
    expect($message->attachment_path)->not->toBeNull();
    Storage::disk('public')->assertExists($message->attachment_path);
});

test('chat participants can send a voice attachment without text', function (string $role, string $extension, string $mime) {
    $conversation = Conversation::create([
        'user_one_id' => min($this->customer->id, $this->staff->id),
        'user_two_id' => max($this->customer->id, $this->staff->id),
    ]);
    $audio = UploadedFile::fake()->create('voice.'.$extension, 100, $mime);
    $this->actingAs($this->{$role}, 'sanctum')
        ->postJson('/api/v1/'.$role.'/chat/'.$conversation->id.'/messages', ['attachment' => $audio])
        ->assertCreated()->assertJsonPath('data.body', null)
        ->assertJsonPath('data.attachment.type', 'audio')
        ->assertJsonPath('data.attachment.name', 'voice.'.$extension);

    $message = ChatMessage::where('conversation_id', $conversation->id)->first();
    Storage::disk('public')->assertExists($message->attachment_path);
    Event::assertDispatched(MessageSent::class, fn ($event) => $event->message->attachment_type === 'audio');
    $this->getJson('/api/v1/'.$role.'/chat/'.$conversation->id)->assertOk()->assertJsonPath('data.messages.0.attachment.type', 'audio');
})->with([
    ['customer', 'm4a', 'audio/mp4'], ['staff', 'm4a', 'audio/x-m4a'],
    ['customer', 'webm', 'video/webm'], ['staff', 'wav', 'audio/wav'],
]);

test('oversized voice attachments are rejected without saving a message', function () {
    $conversation = Conversation::create(['user_one_id' => $this->customer->id, 'user_two_id' => $this->staff->id]);
    $this->actingAs($this->customer, 'sanctum')->postJson('/api/v1/customer/chat/'.$conversation->id.'/messages', [
        'attachment' => UploadedFile::fake()->create('voice.m4a', 10241, 'audio/mp4'),
    ])->assertUnprocessable()->assertJsonValidationErrors('attachment');
    expect(Storage::disk('public')->allFiles('chat-attachments'))->toBe([]);
    $this->assertDatabaseCount('chat_messages', 0);
});

test('voice classification uses file content instead of the supplied MIME header', function () {
    $conversation = Conversation::create(['user_one_id' => $this->customer->id, 'user_two_id' => $this->staff->id]);
    $wav = 'RIFF'.pack('V', 1636).'WAVEfmt '.pack('VvvVVvv', 16, 1, 1, 8000, 16000, 2, 16).'data'.pack('V', 1600).str_repeat("\0", 1600);
    $fixture = UploadedFile::fake()->createWithContent('voice.wav', $wav);
    $upload = new UploadedFile($fixture->getPathname(), 'voice.wav', 'image/jpeg', null, true);
    $this->actingAs($this->customer, 'sanctum')->postJson('/api/v1/customer/chat/'.$conversation->id.'/messages', ['attachment' => $upload])
        ->assertCreated()->assertJsonPath('data.attachment.type', 'audio');
});

test('nonparticipants cannot send voice messages', function () {
    $conversation = Conversation::create(['user_one_id' => $this->customer->id, 'user_two_id' => $this->staff->id]);
    $this->actingAs($this->otherCustomer, 'sanctum')->postJson('/api/v1/customer/chat/'.$conversation->id.'/messages', [
        'attachment' => UploadedFile::fake()->create('voice.m4a', 100, 'audio/mp4'),
    ])->assertForbidden();
    expect(Storage::disk('public')->allFiles('chat-attachments'))->toBe([]);
    $this->assertDatabaseCount('chat_messages', 0);
});

test('deleting a voice message removes its audio file', function () {
    $conversation = Conversation::create(['user_one_id' => $this->customer->id, 'user_two_id' => $this->staff->id]);
    $this->actingAs($this->customer, 'sanctum')->postJson('/api/v1/customer/chat/'.$conversation->id.'/messages', [
        'attachment' => UploadedFile::fake()->create('voice.m4a', 100, 'audio/mp4'),
    ])->assertCreated();
    $message = ChatMessage::where('conversation_id', $conversation->id)->first();
    $this->deleteJson('/api/v1/customer/chat/messages/'.$message->id)->assertOk();
    Storage::disk('public')->assertMissing($message->attachment_path);
});

test('chat attachment uploads are removed when message persistence fails', function () {
    $conversation = Conversation::create(['user_one_id' => $this->customer->id, 'user_two_id' => $this->staff->id]);
    $repository = Mockery::mock(ChatMessageRepositoryInterface::class);
    $repository->shouldReceive('create')->once()->andThrow(new RuntimeException('Database failure'));
    $service = new ChatService($repository);
    expect(fn () => $service->sendMessage($conversation, $this->customer->id, null, UploadedFile::fake()->create('voice.m4a', 100, 'audio/mp4')))
        ->toThrow(RuntimeException::class, 'Database failure');
    expect(Storage::disk('public')->allFiles('chat-attachments'))->toBe([]);
});

test('viewing a conversation marks unread messages as read and broadcasts MessagesRead', function () {
    $conversation = Conversation::create([
        'user_one_id' => min($this->customer->id, $this->staff->id),
        'user_two_id' => max($this->customer->id, $this->staff->id),
    ]);

    // Staff sent message to Alice
    ChatMessage::create([
        'conversation_id' => $conversation->id,
        'sender_id' => $this->staff->id,
        'body' => 'Your clothes are ready!',
    ]);

    // Alice views the conversation
    $response = $this->actingAs($this->customer, 'sanctum')
        ->getJson("/api/v1/customer/chat/{$conversation->id}");

    $response->assertOk()
        ->assertJsonPath('success', true)
        ->assertJsonCount(1, 'data.messages');

    $message = ChatMessage::where('conversation_id', $conversation->id)->first();
    expect($message->read_at)->not->toBeNull();

    Event::assertDispatched(MessagesRead::class);
});

test('user can delete their own message, attachment is deleted, and MessageDeleted is broadcast', function () {
    $conversation = Conversation::create([
        'user_one_id' => min($this->customer->id, $this->staff->id),
        'user_two_id' => max($this->customer->id, $this->staff->id),
    ]);

    $file = UploadedFile::fake()->create('document.pdf', 100);
    $path = $file->store('chat-attachments', 'public');

    $message = ChatMessage::create([
        'conversation_id' => $conversation->id,
        'sender_id' => $this->customer->id,
        'body' => 'Message to delete',
        'attachment_path' => $path,
        'attachment_name' => 'document.pdf',
        'attachment_type' => 'file',
        'attachment_size' => 102400,
    ]);

    Storage::disk('public')->assertExists($path);

    $response = $this->actingAs($this->customer, 'sanctum')
        ->deleteJson("/api/v1/customer/chat/messages/{$message->id}");

    $response->assertOk()
        ->assertJsonPath('success', true);

    $this->assertDatabaseMissing('chat_messages', ['id' => $message->id]);
    Storage::disk('public')->assertMissing($path);

    Event::assertDispatched(MessageDeleted::class);
});

test('non-participants cannot view or send messages in a conversation', function () {
    $conversation = Conversation::create([
        'user_one_id' => min($this->customer->id, $this->staff->id),
        'user_two_id' => max($this->customer->id, $this->staff->id),
    ]);

    // Bob tries to view conversation between Alice and Staff
    $response = $this->actingAs($this->otherCustomer, 'sanctum')
        ->getJson("/api/v1/customer/chat/{$conversation->id}");

    $response->assertForbidden();

    // Bob tries to send message in conversation between Alice and Staff
    $sendResponse = $this->actingAs($this->otherCustomer, 'sanctum')
        ->postJson("/api/v1/customer/chat/{$conversation->id}/messages", [
            'body' => 'Intruder message',
        ]);

    $sendResponse->assertForbidden();
});

test('unread-count returns correct count across conversations', function () {
    $conversation1 = Conversation::create([
        'user_one_id' => min($this->customer->id, $this->staff->id),
        'user_two_id' => max($this->customer->id, $this->staff->id),
    ]);

    $conversation2 = Conversation::create([
        'user_one_id' => min($this->customer->id, $this->admin->id),
        'user_two_id' => max($this->customer->id, $this->admin->id),
    ]);

    // 2 unread messages from staff
    ChatMessage::create(['conversation_id' => $conversation1->id, 'sender_id' => $this->staff->id, 'body' => 'Msg 1']);
    ChatMessage::create(['conversation_id' => $conversation1->id, 'sender_id' => $this->staff->id, 'body' => 'Msg 2']);

    // 1 unread message from admin
    ChatMessage::create(['conversation_id' => $conversation2->id, 'sender_id' => $this->admin->id, 'body' => 'Msg 3']);

    // 1 message sent by Alice herself (should NOT count towards unread)
    ChatMessage::create(['conversation_id' => $conversation1->id, 'sender_id' => $this->customer->id, 'body' => 'My reply']);

    $response = $this->actingAs($this->customer, 'sanctum')
        ->getJson('/api/v1/customer/chat/unread-count');

    $response->assertOk()
        ->assertJsonPath('data.unread_count', 3);
});

test('admin can access web chat routes and send messages', function () {
    $conversation = Conversation::create([
        'user_one_id' => min($this->admin->id, $this->staff->id),
        'user_two_id' => max($this->admin->id, $this->staff->id),
    ]);

    // Admin accesses chat index
    $indexResponse = $this->actingAs($this->admin)
        ->get('/chat');
    $indexResponse->assertOk();

    // Admin accesses conversation view
    $showResponse = $this->actingAs($this->admin)
        ->get("/chat/{$conversation->id}");
    $showResponse->assertOk();

    // Admin sends a message via web route
    $sendResponse = $this->actingAs($this->admin)
        ->post("/chat/{$conversation->id}/messages", [
            'body' => 'Admin broadcast note',
        ]);
    $sendResponse->assertStatus(201)
        ->assertJsonPath('success', true)
        ->assertJsonPath('data.body', 'Admin broadcast note');

    $this->assertDatabaseHas('chat_messages', [
        'conversation_id' => $conversation->id,
        'sender_id' => $this->admin->id,
        'body' => 'Admin broadcast note',
    ]);
});

test('staff can access staff chat endpoints and start conversations', function () {
    $response = $this->actingAs($this->staff, 'sanctum')
        ->postJson('/api/v1/staff/chat', [
            'user_id' => $this->customer->id,
        ]);

    $response->assertStatus(201)
        ->assertJsonPath('success', true)
        ->assertJsonPath('data.other_user.id', $this->customer->id);
});

test('staff can retrieve store admins to start a direct chat', function () {
    $response = $this->actingAs($this->staff, 'sanctum')
        ->getJson('/api/v1/staff/chat/admins');

    $response->assertOk()
        ->assertJsonPath('success', true)
        ->assertJsonFragment([
            'id' => $this->admin->id,
            'name' => $this->admin->name,
            'role' => 'admin',
        ]);
});

test('read acknowledgements persist only displayed incoming messages', function (string $role, string $prefix, string $guard) {
    $reader = $this->{$role};
    $peer = $role === 'staff' ? $this->customer : $this->staff;
    $conversation = Conversation::create([
        'user_one_id' => min($reader->id, $peer->id),
        'user_two_id' => max($reader->id, $peer->id),
    ]);
    $displayed = ChatMessage::create(['conversation_id' => $conversation->id, 'sender_id' => $peer->id, 'body' => 'Displayed']);
    $own = ChatMessage::create(['conversation_id' => $conversation->id, 'sender_id' => $reader->id, 'body' => 'My message']);
    $newer = ChatMessage::create(['conversation_id' => $conversation->id, 'sender_id' => $peer->id, 'body' => 'Not displayed']);

    $response = $this->actingAs($reader, $guard)->postJson("{$prefix}/{$conversation->id}/read", ['last_message_id' => $displayed->id]);

    $response->assertOk()->assertJsonPath('success', true);
    expect($displayed->fresh()->read_at)->not->toBeNull();
    $this->assertDatabaseHas('chat_messages', ['id' => $own->id, 'read_at' => null]);
    $this->assertDatabaseHas('chat_messages', ['id' => $newer->id, 'read_at' => null]);
    Event::assertDispatched(MessagesRead::class, function (MessagesRead $event) use ($reader, $conversation, $displayed, $response) {
        return $event->broadcastWith() === [
            'conversation_id' => $conversation->id,
            'reader_id' => $reader->id,
            'read_at' => $response->json('data.read_at'),
            'last_message_id' => $displayed->id,
        ] && collect($event->broadcastOn())->pluck('name')->all() === [
            'private-chat.'.$conversation->id,
            'private-App.Models.User.'.$conversation->user_one_id,
            'private-App.Models.User.'.$conversation->user_two_id,
        ];
    });
})->with([
    'web' => ['admin', '/chat', 'web'],
    'staff mobile' => ['staff', '/api/v1/staff/chat', 'sanctum'],
    'customer mobile' => ['customer', '/api/v1/customer/chat', 'sanctum'],
]);

test('read acknowledgement returns 403 for a non participant without modifying messages', function () {
    $conversation = Conversation::create(['user_one_id' => min($this->customer->id, $this->staff->id), 'user_two_id' => max($this->customer->id, $this->staff->id)]);
    $message = ChatMessage::create(['conversation_id' => $conversation->id, 'sender_id' => $this->staff->id, 'body' => 'Private']);

    $this->actingAs($this->otherCustomer, 'sanctum')->postJson("/api/v1/customer/chat/{$conversation->id}/read", ['last_message_id' => $message->id])->assertForbidden();

    $this->assertDatabaseHas('chat_messages', ['id' => $message->id, 'read_at' => null]);
    Event::assertNotDispatched(MessagesRead::class);
});

test('read acknowledgement returns 401 without authentication', function () {
    $conversation = Conversation::create(['user_one_id' => min($this->customer->id, $this->staff->id), 'user_two_id' => max($this->customer->id, $this->staff->id)]);

    $this->postJson("/api/v1/customer/chat/{$conversation->id}/read", ['last_message_id' => 1])->assertUnauthorized();

    Event::assertNotDispatched(MessagesRead::class);
});

test('read acknowledgement returns 422 for an invalid message boundary', function (mixed $boundary) {
    $conversation = Conversation::create(['user_one_id' => min($this->customer->id, $this->staff->id), 'user_two_id' => max($this->customer->id, $this->staff->id)]);

    $this->actingAs($this->customer, 'sanctum')->postJson("/api/v1/customer/chat/{$conversation->id}/read", ['last_message_id' => $boundary])->assertUnprocessable()->assertJsonValidationErrors('last_message_id');

    Event::assertNotDispatched(MessagesRead::class);
})->with(['missing' => null, 'zero' => 0, 'negative' => -1, 'text' => 'invalid']);

test('web inbox excludes own messages and keeps seen messages read after reload', function () {
    $conversation = Conversation::create(['user_one_id' => min($this->admin->id, $this->staff->id), 'user_two_id' => max($this->admin->id, $this->staff->id)]);
    $incoming = ChatMessage::create(['conversation_id' => $conversation->id, 'sender_id' => $this->staff->id, 'body' => 'Hello']);
    ChatMessage::create(['conversation_id' => $conversation->id, 'sender_id' => $this->admin->id, 'body' => 'My reply']);

    $this->actingAs($this->admin)->get("/chat/{$conversation->id}")->assertOk();
    $this->get('/chat')->assertInertia(fn (Assert $page) => $page->component('chat/index')->where('conversations.data.0.unread_count', 0));

    expect($incoming->fresh()->read_at)->not->toBeNull();
});
