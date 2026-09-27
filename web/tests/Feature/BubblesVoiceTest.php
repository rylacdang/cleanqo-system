<?php

use App\Ai\Agents\BubblesAssistantAgent;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Laravel\Ai\Transcription;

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
