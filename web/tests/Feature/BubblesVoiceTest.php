<?php

use App\Ai\Agents\BubblesAssistantAgent;
use App\Ai\Tools\ChangeOperationStatusTool;
use App\Enums\BookingStatus;
use App\Models\Booking;
use App\Models\User;
use App\Models\UserSetting;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Laravel\Ai\Transcription;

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
    config(['ai.providers.groq.key' => 'test-key']);
    Http::fake(['*' => Http::sequence()->push([
        'id' => 'voice-status', 'object' => 'chat.completion', 'created' => 1, 'model' => 'openai/gpt-oss-120b',
        'choices' => [['index' => 0, 'finish_reason' => 'tool_calls', 'message' => [
            'role' => 'assistant', 'content' => null, 'tool_calls' => [[
                'id' => 'voice_action', 'type' => 'function', 'function' => [
                    'name' => 'ChangeBookingStatusTool',
                    'arguments' => json_encode(['code' => $booking->booking_code, 'status' => 'cancelled']),
                ],
            ]],
        ]]],
        'usage' => ['prompt_tokens' => 1, 'completion_tokens' => 1, 'total_tokens' => 2],
    ])->push([
        'id' => 'voice-confirmed', 'choices' => [['index' => 0, 'finish_reason' => 'stop', 'message' => ['role' => 'assistant', 'content' => 'Done.']]],
        'usage' => ['prompt_tokens' => 1, 'completion_tokens' => 1, 'total_tokens' => 2],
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
    Http::assertSentCount(2);
})->with([['en', 'Confirm?'], ['tl', 'Itutuloy?']]);
