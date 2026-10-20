<?php

use App\Ai\Agents\BubblesAssistantAgent;
use App\Ai\Tools\ChangeOperationStatusTool;
use App\Enums\BookingStatus;
use App\Models\Booking;
use App\Models\User;
use App\Models\UserSetting;
use App\Services\Bubbles\BubblesConfirmationService;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Laravel\Ai\Contracts\ConversationStore;
use Laravel\Ai\Models\Conversation;
use Laravel\Ai\Models\ConversationMessage;
use Laravel\Ai\Responses\Data\ToolCall;
use Laravel\Ai\Transcription;

test('voice streams safe tool activity before the final response', function (string $role) {
    $user = User::factory()->{$role}()->create();
    Transcription::fake(['Help with this request'])->preventStrayTranscriptions();
    BubblesAssistantAgent::fake([
        new ToolCall('voice-services', 'GetServiceInfoTool', []),
        'Here are the available services.',
    ])->preventStrayPrompts();
    $audio = UploadedFile::fake()->createWithContent('question.m4a', 'fake audio', 'audio/m4a');

    $response = $this->actingAs($user)->postJson('/api/v1/bubbles/voice', ['audio' => $audio], ['Accept' => 'text/event-stream']);
    $events = collect(explode("\n\n", trim($response->streamedContent())))
        ->map(fn ($frame) => json_decode(substr($frame, 6), true, flags: JSON_THROW_ON_ERROR));

    expect($events->where('type', 'activity')->values()->all())->toBe([
        ['type' => 'activity', 'id' => 'tool-1', 'task' => 'services', 'status' => 'running'],
        ['type' => 'activity', 'id' => 'tool-1', 'task' => 'services', 'status' => 'completed'],
    ]);
    expect($response->streamedContent())->not->toContain('voice-services', 'GetServiceInfoTool', 'arguments', 'tool_results');
    expect($events->firstWhere('type', 'transcription')['transcription'])->toBe('Help with this request');
    expect($events->last()['type'])->toBe('complete');
    BubblesAssistantAgent::assertPrompted('Help with this request');
    Transcription::assertGenerated(fn () => true);
})->with(['staff', 'customer']);

test('voice streams lookup activity after transcription and before the reply', function () {
    $user = User::factory()->staff()->create();
    Transcription::fake(['Available machines'])->preventStrayTranscriptions();
    BubblesAssistantAgent::fake(['Here is the latest machine availability.'])->preventStrayPrompts();
    $audio = UploadedFile::fake()->createWithContent('machines.m4a', 'fake audio', 'audio/m4a');

    $response = $this->actingAs($user)->postJson('/api/v1/bubbles/voice', ['audio' => $audio], ['Accept' => 'text/event-stream']);
    $events = collect(explode("\n\n", trim($response->streamedContent())))
        ->map(fn ($frame) => json_decode(substr($frame, 6), true, flags: JSON_THROW_ON_ERROR));

    expect($events->where('type', 'activity')->values()->all())->toBe([
        ['type' => 'activity', 'id' => 'lookup', 'task' => 'machines', 'status' => 'running'],
        ['type' => 'activity', 'id' => 'lookup', 'task' => 'machines', 'status' => 'completed'],
    ]);
    expect($events->take(4)->pluck('type')->all())->toBe(['start', 'transcription', 'activity', 'activity']);
    expect($events->last()['response'])->toBe('Here is the latest machine availability.');
    BubblesAssistantAgent::assertPrompted('Available machines');
    Transcription::assertGenerated(fn () => true);
});

test('voice streams booking activity and creates only one booking', function () {
    $user = User::factory()->customer()->create();
    Transcription::fake(['Book wash and pay cash.'])->preventStrayTranscriptions();
    BubblesAssistantAgent::fake([
        new ToolCall('voice-booking', 'CreateBookingTool', [
            'service_type' => 'wash', 'service_mode' => 'drop_off', 'payment_method' => 'cash',
        ]),
        'Your laundry request is awaiting weighing.',
    ])->preventStrayPrompts();
    $audio = UploadedFile::fake()->createWithContent('booking.m4a', 'fake audio', 'audio/m4a');

    $response = $this->actingAs($user)->postJson('/api/v1/bubbles/voice', ['audio' => $audio], ['Accept' => 'text/event-stream']);
    $events = collect(explode("\n\n", trim($response->streamedContent())))
        ->map(fn ($frame) => json_decode(substr($frame, 6), true, flags: JSON_THROW_ON_ERROR));

    expect($events->where('type', 'activity')->values()->all())->toBe([
        ['type' => 'activity', 'id' => 'tool-1', 'task' => 'create_booking', 'status' => 'running'],
        ['type' => 'activity', 'id' => 'tool-1', 'task' => 'create_booking', 'status' => 'completed'],
    ]);
    expect($events->last()['response'])->toContain('Booking request created', 'Staff will confirm weight');
    expect($response->streamedContent())->not->toContain('voice-booking', 'CreateBookingTool', 'arguments', 'tool_results');
    $this->assertDatabaseCount('bookings', 1);
    $this->assertDatabaseHas('bookings', ['customer_id' => $user->id, 'intake_status' => 'awaiting_intake']);
    BubblesAssistantAgent::assertPrompted('Book wash and pay cash.');
    Transcription::assertGenerated(fn () => true);
});

test('voice greetings reach the agent with first name guidance and retain conversation history', function (string $role, string $language, string $message, string $expected) {
    config(['ai.providers.openai.key' => 'test-key']);
    $user = User::factory()->{$role}()->create(['name' => 'Jamie Test']);
    Transcription::fake([$message])->preventStrayTranscriptions();
    BubblesAssistantAgent::fake([$expected])->preventStrayPrompts();
    $audio = UploadedFile::fake()->createWithContent('greeting.m4a', 'fake audio', 'audio/m4a');

    $response = $this->actingAs($user)->postJson('/api/v1/bubbles/voice', ['audio' => $audio, 'language' => $language], [
        'Accept' => 'text/event-stream',
    ])->assertOk();

    $events = collect(explode("\n\n", trim($response->streamedContent())))
        ->map(fn ($frame) => json_decode(substr($frame, 6), true, flags: JSON_THROW_ON_ERROR));
    $result = $events->last();
    expect($result['response'])->toBe($expected);
    expect($result['conversation_id'])->toBeUuid();
    expect(ConversationMessage::where('conversation_id', $result['conversation_id'])->where('role', 'user')->sole()->content)->toBe(trim($message));
    expect(ConversationMessage::where('conversation_id', $result['conversation_id'])->where('role', 'assistant')->sole()->content)->toBe($expected);
    BubblesAssistantAgent::assertPrompted(fn ($prompt) => $prompt->prompt === trim($message)
        && str_contains((string) $prompt->agent->instructions(), 'first name, Jamie,')
        && str_contains((string) $prompt->agent->instructions(), 'do not call tools for a greeting alone'));
    Transcription::assertGenerated(fn () => true);
})->with([
    ['staff', 'en', 'Hello Bubbles', 'Hello Jamie, how can I help with your laundry today?'],
    ['customer', 'en', '  HELLO, Bubbles! ', 'Hello Jamie, how can I help with your laundry today?'],
    ['staff', 'tl', 'Kumusta Bubbles.', 'Kumusta Jamie, ano ang maitutulong ko sa paglalaba mo?'],
    ['customer', 'tl', 'Hi', 'Kumusta Jamie, ano ang maitutulong ko sa paglalaba mo?'],
]);

test('voice greetings with a question or action still reach the AI agent', function (string $message) {
    $user = User::factory()->staff()->create();
    Transcription::fake([$message])->preventStrayTranscriptions();
    BubblesAssistantAgent::fake(['AI answer for the full request.'])->preventStrayPrompts();
    $audio = UploadedFile::fake()->createWithContent('command.m4a', 'fake audio', 'audio/m4a');

    $response = $this->actingAs($user)->postJson('/api/v1/bubbles/voice', ['audio' => $audio], ['Accept' => 'text/event-stream'])->assertOk();

    $events = collect(explode("\n\n", trim($response->streamedContent())))
        ->map(fn ($frame) => json_decode(substr($frame, 6), true, flags: JSON_THROW_ON_ERROR));
    expect($events->last()['response'])->toBe('AI answer for the full request.');
    BubblesAssistantAgent::assertPrompted($message);
})->with(['Hello Bubbles, create a booking.', 'Hi, how many washers are available?', 'Hello Bubbles. Cancel my booking.', 'Kumusta Bubbles, magkano ang laba?']);

test('a voice greeting cannot bypass an existing pending confirmation', function () {
    config(['ai.providers.openai.key' => 'test-key']);
    $user = User::factory()->staff()->create();
    $conversationId = app(ConversationStore::class)->storeConversation(Conversation::participantType($user), $user->id, 'Voice test');
    $key = app(BubblesConfirmationService::class)->key($user, $conversationId);
    $pending = [
        'expires_at' => now()->addMinutes(5)->timestamp, 'receipt_key' => 'voice-test-receipt', 'valid' => true,
        'preview' => ['code' => 'W-01', 'previous_status' => 'available', 'status' => 'maintenance', 'effects' => ['maintenance']],
    ];
    Cache::put($key, $pending, now()->addMinutes(5));
    Transcription::fake(['Hello Bubbles'])->preventStrayTranscriptions();
    Http::preventStrayRequests();
    $audio = UploadedFile::fake()->createWithContent('greeting.m4a', 'fake audio', 'audio/m4a');

    $response = $this->actingAs($user)->postJson('/api/v1/bubbles/voice', ['audio' => $audio, 'conversation_id' => $conversationId], ['Accept' => 'text/event-stream'])->assertOk();

    $events = collect(explode("\n\n", trim($response->streamedContent())))
        ->map(fn ($frame) => json_decode(substr($frame, 6), true, flags: JSON_THROW_ON_ERROR));
    expect($events->last()['response'])->toContain('Change W-01: available -> maintenance.', 'Confirm?');
    expect(Cache::get($key))->toBe($pending);
    Http::assertNothingSent();
});

test('bubbles voice transcribes through OpenAI with the service small model', function () {
    $user = User::factory()->customer()->create();
    config(['ai.providers.openai.key' => 'test-key']);
    Http::preventStrayRequests();
    Http::fake(['https://api.openai.com/v1/audio/transcriptions' => Http::response(['text' => 'Hello Bubbles.'])]);
    BubblesAssistantAgent::fake(['Hello!'])->preventStrayPrompts();
    $audio = UploadedFile::fake()->createWithContent('command.m4a', 'fake audio bytes', 'audio/m4a');

    $this->actingAs($user)->postJson('/api/v1/bubbles/voice', ['audio' => $audio])
        ->assertOk()->assertJsonPath('data.transcription', 'Hello Bubbles.');

    Http::assertSent(fn ($request) => $request->url() === 'https://api.openai.com/v1/audio/transcriptions'
        && collect($request->data())->firstWhere('name', 'model')['contents'] === 'gpt-4o-mini-transcribe');
});

test('staff voice exposes operation controls while customer voice does not', function (string $role) {
    $user = User::factory()->create(['role' => $role]);
    Transcription::fake(['Pause the operation.'])->preventStrayTranscriptions();
    BubblesAssistantAgent::fake(['Please confirm whether to pause the operation.'])->preventStrayPrompts();
    $audio = UploadedFile::fake()->createWithContent('command.m4a', 'fake audio bytes', 'audio/m4a');

    $this->actingAs($user)->postJson('/api/v1/bubbles/voice', ['audio' => $audio])
        ->assertOk()
        ->assertJsonPath('data.transcription', 'Pause the operation.');

    BubblesAssistantAgent::assertPrompted(function ($prompt) use ($role) {
        $tools = collect($prompt->agent->tools());

        return $tools->contains(fn ($tool) => $tool instanceof ChangeOperationStatusTool) === ($role !== 'customer');
    });
})->with(['staff', 'admin', 'customer']);

test('bubbles voice uses the selected language and preserves Tagalog transcription', function () {
    $user = User::factory()->customer()->create();
    UserSetting::factory()->for($user)->create(['preferred_language' => 'en']);
    Transcription::fake(['Magkano ang laba?'])->preventStrayTranscriptions();
    BubblesAssistantAgent::fake(['P80 bawat load ang laba.'])->preventStrayPrompts();
    $audio = UploadedFile::fake()->createWithContent('command.m4a', 'fake audio bytes', 'audio/m4a');

    $this->actingAs($user)->postJson('/api/v1/bubbles/voice', ['audio' => $audio, 'language' => 'tl'])
        ->assertOk()->assertJsonPath('data.transcription', 'Magkano ang laba?')
        ->assertJsonPath('data.response', 'P80 bawat load ang laba.');

    BubblesAssistantAgent::assertPrompted(fn ($prompt) => $prompt->prompt === 'Magkano ang laba?'
        && str_contains((string) $prompt->agent->instructions(), 'Tagalog (tl)'));
    Transcription::assertGenerated(fn () => true);
});

test('bubbles voice returns Tagalog guidance for an empty recording using the saved language', function () {
    $user = User::factory()->customer()->create();
    UserSetting::factory()->for($user)->create(['preferred_language' => 'tl']);
    Transcription::fake(['   ']);
    BubblesAssistantAgent::fake()->preventStrayPrompts();
    $audio = UploadedFile::fake()->createWithContent('silence.m4a', 'fake audio bytes', 'audio/m4a');

    $this->actingAs($user)->postJson('/api/v1/bubbles/voice', ['audio' => $audio])
        ->assertOk()->assertJsonPath('data.transcription', '')
        ->assertJsonPath('data.response', 'Hindi ko gaanong narinig. Pakisubukang magsalita ulit!');

    BubblesAssistantAgent::assertNeverPrompted();
});

test('bubbles voice returns Tagalog guidance when transcription fails', function () {
    $user = User::factory()->customer()->create();
    Transcription::fake(function () {
        throw new RuntimeException('Test transcription failure');
    });
    BubblesAssistantAgent::fake()->preventStrayPrompts();
    $audio = UploadedFile::fake()->createWithContent('command.m4a', 'fake audio bytes', 'audio/m4a');

    $this->actingAs($user)->postJson('/api/v1/bubbles/voice', ['audio' => $audio, 'language' => 'tl'])
        ->assertOk()->assertJsonPath('data.transcription', '')
        ->assertJsonPath('data.response', 'Hindi ko maproseso ang voice command. Pakisubukang magsalita ulit o magpadala ng text message.');

    BubblesAssistantAgent::assertNeverPrompted();
});

test('bubbles voice rejects unsupported response languages with 422', function () {
    $user = User::factory()->customer()->create();
    Transcription::fake();
    $audio = UploadedFile::fake()->createWithContent('command.m4a', 'fake audio bytes', 'audio/m4a');

    $this->actingAs($user)->postJson('/api/v1/bubbles/voice', ['audio' => $audio, 'language' => 'fr'])
        ->assertUnprocessable()->assertJsonValidationErrors('language');

    Transcription::assertNothingGenerated();
});

test('unauthenticated users cannot access bubbles voice endpoint', function () {
    $file = UploadedFile::fake()->create('voice.m4a', 50, 'audio/m4a');

    $response = $this->postJson('/api/v1/bubbles/voice', [
        'audio' => $file,
    ]);

    $response->assertUnauthorized();
});

test('bubbles voice endpoint validates audio file input', function () {
    $customer = User::factory()->customer()->create();
    $this->actingAs($customer);

    // Missing audio
    $response = $this->postJson('/api/v1/bubbles/voice', []);
    $response->assertUnprocessable();
    $response->assertJsonValidationErrors(['audio']);

    // Invalid file mime type (e.g. text/plain or invalid extension)
    $invalidFile = UploadedFile::fake()->create('notes.txt', 10, 'text/plain');
    $response = $this->postJson('/api/v1/bubbles/voice', [
        'audio' => $invalidFile,
    ]);
    $response->assertUnprocessable();
    $response->assertJsonValidationErrors(['audio']);
});

test('customer can upload voice command and receive transcribed response', function () {
    $customer = User::factory()->customer()->create();
    $this->actingAs($customer);

    Transcription::fake([
        'What time do you close tonight?',
    ]);

    BubblesAssistantAgent::fake([
        'CleanQo operates from 8:00 AM to 10:00 PM daily.',
    ]);

    $audioFile = UploadedFile::fake()->createWithContent('command.m4a', 'fake audio bytes', 'audio/m4a');

    $response = $this->postJson('/api/v1/bubbles/voice', [
        'audio' => $audioFile,
    ]);

    $response->assertOk()
        ->assertJson([
            'success' => true,
            'message' => 'Voice command processed successfully.',
            'data' => [
                'transcription' => 'What time do you close tonight?',
                'response' => 'CleanQo operates from 8:00 AM to 10:00 PM daily.',
            ],
        ]);

    Transcription::assertGenerated(fn () => true);
    BubblesAssistantAgent::assertPrompted(fn ($prompt) => $prompt->contains('What time do you close tonight?'));
});

test('bubbles voice endpoint handles empty transcription gracefully', function () {
    $customer = User::factory()->customer()->create();
    $this->actingAs($customer);

    Transcription::fake([
        '   ',
    ]);

    $audioFile = UploadedFile::fake()->createWithContent('silence.m4a', 'silence bytes', 'audio/m4a');

    $response = $this->postJson('/api/v1/bubbles/voice', [
        'audio' => $audioFile,
    ]);

    $response->assertOk()
        ->assertJson([
            'success' => true,
            'data' => [
                'transcription' => '',
            ],
        ]);

    expect($response->json('data.response'))->toContain("I couldn't quite catch");
});

test('staff can use bubbles voice command', function () {
    $staff = User::factory()->staff()->create();
    $this->actingAs($staff);

    Transcription::fake([
        'How many machines need unloading?',
    ]);

    BubblesAssistantAgent::fake([
        'There is 1 machine in Bay 3 that finished its cycle and needs unloading.',
    ]);

    $audioFile = UploadedFile::fake()->createWithContent('staff_command.m4a', 'staff audio bytes', 'audio/m4a');

    $response = $this->postJson('/api/v1/bubbles/voice', [
        'audio' => $audioFile,
    ]);

    $response->assertOk()
        ->assertJson([
            'success' => true,
            'data' => [
                'transcription' => 'How many machines need unloading?',
                'response' => 'There is 1 machine in Bay 3 that finished its cycle and needs unloading.',
            ],
        ]);
});

test('bubbles voice streams the transcript before reply chunks', function () {
    $user = User::factory()->customer()->create();
    Transcription::fake(['Magkano ang laba?'])->preventStrayTranscriptions();
    BubblesAssistantAgent::fake(['P80 bawat load.'])->preventStrayPrompts();
    $audio = UploadedFile::fake()->createWithContent('command.m4a', 'fake audio bytes', 'audio/m4a');
    $response = $this->actingAs($user)->postJson('/api/v1/bubbles/voice', [
        'audio' => $audio, 'language' => 'tl',
    ], ['Accept' => 'text/event-stream']);
    $response->assertOk()->assertStreamed();
    $events = collect(explode("\n\n", trim($response->streamedContent())))
        ->map(fn ($frame) => json_decode(substr($frame, 6), true, flags: JSON_THROW_ON_ERROR));
    expect($events[1])->toBe(['type' => 'transcription', 'transcription' => 'Magkano ang laba?']);
    expect($events->where('type', 'delta')->pluck('delta')->implode(''))->toBe('P80 bawat load.');
    expect($events->last()['response'])->toBe('P80 bawat load.');
    expect($events->last()['conversation_id'])->toBeUuid();
    Transcription::assertGenerated(fn () => true);
    BubblesAssistantAgent::assertPrompted('Magkano ang laba?');
});

test('bubbles voice streams guidance for silence without running the agent', function () {
    $user = User::factory()->customer()->create();
    Transcription::fake(['   ']);
    BubblesAssistantAgent::fake()->preventStrayPrompts();
    $audio = UploadedFile::fake()->createWithContent('silence.m4a', 'fake audio bytes', 'audio/m4a');
    $response = $this->actingAs($user)->postJson('/api/v1/bubbles/voice', [
        'audio' => $audio, 'language' => 'tl',
    ], ['Accept' => 'text/event-stream']);
    $response->assertStreamed();
    $events = collect(explode("\n\n", trim($response->streamedContent())))
        ->map(fn ($frame) => json_decode(substr($frame, 6), true, flags: JSON_THROW_ON_ERROR));
    expect($events->pluck('type')->all())->toBe(['start', 'transcription', 'complete']);
    expect($events->last()['response'])->toBe('Hindi ko gaanong narinig. Pakisubukang magsalita ulit!');
    expect($events->last()['conversation_id'])->toBeNull();
    Transcription::assertGenerated(fn () => true);
    BubblesAssistantAgent::assertNeverPrompted();
});

test('bubbles voice streams a translated transcription error without running the agent', function () {
    $user = User::factory()->customer()->create();
    Transcription::fake(function () {
        throw new RuntimeException('Private transcription detail');
    });
    BubblesAssistantAgent::fake()->preventStrayPrompts();
    $audio = UploadedFile::fake()->createWithContent('command.m4a', 'fake audio bytes', 'audio/m4a');
    $response = $this->actingAs($user)->postJson('/api/v1/bubbles/voice', [
        'audio' => $audio, 'language' => 'tl',
    ], ['Accept' => 'text/event-stream']);
    $response->assertStreamed();
    $events = collect(explode("\n\n", trim($response->streamedContent())))
        ->map(fn ($frame) => json_decode(substr($frame, 6), true, flags: JSON_THROW_ON_ERROR));
    expect($events->pluck('type')->all())->toBe(['start', 'error']);
    expect($events->last()['message'])->toBe('Hindi ko maproseso ang voice command. Pakisubukang magsalita ulit o magpadala ng text message.');
    Transcription::assertGenerated(fn () => true);
    BubblesAssistantAgent::assertNeverPrompted();
});

test('voice status confirmations obey the selected language and reject ambiguous transcripts', function (string $language, string $question) {
    $user = User::factory()->customer()->create();
    $booking = Booking::factory()->create(['customer_id' => $user->id, 'status' => BookingStatus::PENDING]);
    config(['ai.providers.openai.key' => 'test-key']);
    Http::fake(['*' => Http::sequence()->push([
        'id' => 'resp_voice_status', 'status' => 'completed', 'model' => 'gpt-4.1-mini',
        'output' => [['id' => 'fc_voice', 'call_id' => 'voice_action', 'type' => 'function_call',
            'name' => 'ChangeBookingStatusTool',
            'arguments' => json_encode(['code' => $booking->booking_code, 'status' => 'cancelled'])]],
        'usage' => ['input_tokens' => 1, 'output_tokens' => 1, 'total_tokens' => 2],
    ])->push([
        'id' => 'resp_voice_confirmed', 'status' => 'completed',
        'output' => [['type' => 'message', 'role' => 'assistant', 'content' => [['type' => 'output_text', 'text' => 'Done.']]]],
        'usage' => ['input_tokens' => 1, 'output_tokens' => 1, 'total_tokens' => 2],
    ])]);
    Transcription::fake(['Cancel '.$booking->booking_code, 'Maybe yes, is it finished?', 'Oo, ituloy.'])->preventStrayTranscriptions();
    $audio = UploadedFile::fake()->createWithContent('command.m4a', 'fake audio bytes', 'audio/m4a');

    $first = $this->actingAs($user)->postJson('/api/v1/bubbles/voice', ['audio' => $audio, 'language' => $language])->assertOk();
    expect($first->json('data.response'))->toContain($question);
    $conversation = $first->json('data.conversation_id');

    $this->postJson('/api/v1/bubbles/voice', ['audio' => $audio, 'language' => $language, 'conversation_id' => $conversation])
        ->assertOk()->assertJsonPath('data.response', $first->json('data.response'));
    expect($booking->fresh()->status)->toBe(BookingStatus::PENDING);

    $last = $this->postJson('/api/v1/bubbles/voice', ['audio' => $audio, 'language' => $language, 'conversation_id' => $conversation])->assertOk();
    expect($last->json('data.response'))->toContain($language === 'tl' ? 'Nabago na' : 'Updated');
    expect($booking->fresh()->status)->toBe(BookingStatus::CANCELLED);
    Http::assertSentCount(1);
})->with([['en', 'Confirm?'], ['tl', 'Itutuloy?']]);

test('voice rate limits give retry guidance without retrying or exposing provider details', function (string $language, bool $streaming) {
    $user = User::factory()->customer()->create();
    config(['ai.providers.openai.key' => 'sk-test-private-key']);
    Http::preventStrayRequests();
    Http::fake(['https://api.openai.com/v1/audio/transcriptions' => Http::response([
        'error' => ['code' => 'rate_limit_exceeded', 'message' => 'Limit reached sk-test-private-key Bearer other-secret'],
    ], 429, ['retry-after' => '12', 'x-request-id' => 'req_voice_limit'])]);
    BubblesAssistantAgent::fake()->preventStrayPrompts();
    $audio = UploadedFile::fake()->createWithContent('command.m4a', 'private audio bytes', 'audio/m4a');
    $expected = $language === 'tl'
        ? 'Busy ang voice ni Bubbles ngayon. Maghintay ng 12 segundo bago subukan ulit, o magpadala ng text message.'
        : 'Bubbles voice is busy right now. Please wait 12 seconds before trying again, or send a text message.';

    $response = $this->actingAs($user)->postJson('/api/v1/bubbles/voice', ['audio' => $audio, 'language' => $language],
        $streaming ? ['Accept' => 'text/event-stream'] : []);

    if ($streaming) {
        $frames = collect(explode("\n\n", trim($response->streamedContent())))
            ->map(fn ($frame) => json_decode(substr($frame, 6), true));
        expect($frames->pluck('type')->all())->toBe(['start', 'error']);
        expect($frames->last()['message'])->toBe($expected);
    } else {
        $response->assertOk()->assertJsonPath('data.response', $expected)->assertJsonPath('data.transcription', '');
    }
    Http::assertSentCount(1);
    BubblesAssistantAgent::assertNeverPrompted();
})->with([['en', false], ['tl', false], ['en', true], ['tl', true]]);

test('voice billing limits do not tell users to wait for a rate limit', function (string $code) {
    $user = User::factory()->customer()->create();
    config(['ai.providers.openai.key' => 'test-key']);
    Http::preventStrayRequests();
    Http::fake(['https://api.openai.com/v1/audio/transcriptions' => Http::response([
        'error' => ['code' => $code, 'message' => 'Private billing details'],
    ], 429)]);
    BubblesAssistantAgent::fake()->preventStrayPrompts();
    $audio = UploadedFile::fake()->createWithContent('command.m4a', 'fake audio bytes', 'audio/m4a');

    $this->actingAs($user)->postJson('/api/v1/bubbles/voice', ['audio' => $audio])
        ->assertOk()->assertJsonPath('data.response', 'Voice is temporarily unavailable. Please send a text message or contact staff.');

    Http::assertSentCount(1);
    BubblesAssistantAgent::assertNeverPrompted();
})->with(['insufficient_quota', 'credit_balance_exhausted', 'organization_spend_limit_exceeded', 'project_spend_limit_exceeded', 'organization_usage_limit_exceeded']);

test('voice throttling without retry timing gives general guidance', function () {
    $user = User::factory()->customer()->create();
    config(['ai.providers.openai.key' => 'test-key']);
    Http::preventStrayRequests();
    Http::fake(['https://api.openai.com/v1/audio/transcriptions' => Http::response([
        'error' => ['code' => 'rate_limit_exceeded'],
    ], 429)]);
    BubblesAssistantAgent::fake()->preventStrayPrompts();
    $audio = UploadedFile::fake()->createWithContent('command.m4a', 'fake audio bytes', 'audio/m4a');

    $this->actingAs($user)->postJson('/api/v1/bubbles/voice', ['audio' => $audio])
        ->assertOk()->assertJsonPath('data.response', 'Bubbles voice is busy right now. Please try again shortly, or send a text message.');

    Http::assertSentCount(1);
    BubblesAssistantAgent::assertNeverPrompted();
});
