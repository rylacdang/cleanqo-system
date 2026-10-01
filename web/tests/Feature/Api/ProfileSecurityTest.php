<?php

use App\Enums\BookingStatus;
use App\Jobs\DeleteProfileAttachments;
use App\Models\Booking;
use App\Models\ChatMessage;
use App\Models\Conversation;
use App\Models\User;
use App\Models\UserProfile;
use App\Models\UserSetting;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Exceptions;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;

test('password changes keep the calling token and revoke other devices', function (string $role) {
    $user = User::factory()->{$role}()->create();
    $currentToken = $user->createToken('current-device');
    $otherToken = $user->createToken('other-device');
    $otherUser = User::factory()->create();
    $unrelatedToken = $otherUser->createToken('unrelated-device');

    $this->withToken($currentToken->plainTextToken)->putJson('/api/v1/settings/password', [
        'current_password' => 'password',
        'password' => 'NewPassword123!',
        'password_confirmation' => 'NewPassword123!',
    ])->assertOk()->assertJsonPath('data', null);

    expect(Hash::check('NewPassword123!', $user->fresh()->password))->toBeTrue();
    $this->assertModelExists($currentToken->accessToken);
    $this->assertModelMissing($otherToken->accessToken);
    $this->assertModelExists($unrelatedToken->accessToken);

    Auth::forgetGuards();
    $this->withToken($otherToken->plainTextToken)->getJson('/api/v1/auth/me')->assertUnauthorized();
    Auth::forgetGuards();
    $this->withToken($currentToken->plainTextToken)->getJson('/api/v1/auth/me')->assertOk();
    $this->postJson('/api/v1/auth/login', ['email' => $user->email, 'password' => 'NewPassword123!'])->assertOk();
    $this->postJson('/api/v1/auth/login', ['email' => $user->email, 'password' => 'password'])
        ->assertUnprocessable()->assertJsonValidationErrors('email');
})->with(['customer', 'staff']);

test('a session password change revokes every API token', function () {
    $user = User::factory()->create();
    $token = $user->createToken('mobile-device');
    $this->actingAs($user, 'web');

    $this->putJson('/api/v1/settings/password', [
        'current_password' => 'password',
        'password' => 'NewPassword123!',
        'password_confirmation' => 'NewPassword123!',
    ])->assertOk();

    $this->assertModelMissing($token->accessToken);
    expect(Hash::check('NewPassword123!', $user->fresh()->password))->toBeTrue();
});

test('invalid password changes return 422 without changing credentials or tokens', function (array $payload, string $field) {
    $user = User::factory()->create();
    $token = $user->createToken('current-device');
    $otherToken = $user->createToken('other-device');
    $hash = $user->password;

    $this->withToken($token->plainTextToken)->putJson('/api/v1/settings/password', $payload)
        ->assertUnprocessable()->assertJsonValidationErrors($field);

    expect($user->fresh()->password)->toBe($hash);
    $this->assertModelExists($token->accessToken);
    $this->assertModelExists($otherToken->accessToken);
})->with([
    'missing credentials' => [[], 'current_password'],
    'wrong current password' => [[
        'current_password' => 'wrong', 'password' => 'NewPassword123!', 'password_confirmation' => 'NewPassword123!',
    ], 'current_password'],
    'confirmation mismatch' => [[
        'current_password' => 'password', 'password' => 'NewPassword123!', 'password_confirmation' => 'DifferentPassword123!',
    ], 'password'],
    'short password' => [[
        'current_password' => 'password', 'password' => 'short', 'password_confirmation' => 'short',
    ], 'password'],
]);

test('passwordless social accounts receive a clear 422 for security actions', function (string $method, string $uri, array $payload, string $field, string $message) {
    $user = User::factory()->create(['password' => null, 'provider_name' => 'google', 'provider_id' => 'social-id']);
    $token = $user->createToken('current-device');

    $this->withToken($token->plainTextToken)->json($method, $uri, $payload)
        ->assertUnprocessable()->assertJsonPath('errors.'.$field.'.0', $message);

    $this->assertModelExists($user);
    $this->assertModelExists($token->accessToken);
    expect($user->fresh()->password)->toBeNull();
})->with([
    'password change' => ['PUT', '/api/v1/settings/password', [
        'current_password' => 'password', 'password' => 'NewPassword123!', 'password_confirmation' => 'NewPassword123!',
    ], 'current_password', 'This account uses social sign-in. Setting a password is not supported yet.'],
    'deletion' => ['DELETE', '/api/v1/profile', ['password' => 'password'], 'password', 'This account uses social sign-in. Account deletion requires a local password.'],
]);

test('passwordless social accounts can still edit their profile and language', function () {
    $user = User::factory()->create(['password' => null, 'provider_name' => 'google', 'provider_id' => 'social-id']);
    Sanctum::actingAs($user);

    $this->patchJson('/api/v1/profile', ['name' => 'Updated Social User'])
        ->assertOk()->assertJsonPath('data.user.has_password', false);
    $this->patchJson('/api/v1/settings/preferences', ['preferred_language' => 'tl'])->assertOk();

    expect($user->fresh()->name)->toBe('Updated Social User');
    expect($user->fresh()->settings->preferred_language->value)->toBe('tl');
});

test('security actions return 429 after six attempts', function (string $method, string $uri, array $payload) {
    $user = User::factory()->create();
    Sanctum::actingAs($user);

    for ($attempt = 0; $attempt < 6; $attempt++) {
        $this->json($method, $uri, $payload)->assertUnprocessable();
    }

    $this->json($method, $uri, $payload)->assertTooManyRequests();
    $this->assertModelExists($user);
})->with([
    'password' => ['PUT', '/api/v1/settings/password', ['current_password' => 'wrong']],
    'deletion' => ['DELETE', '/api/v1/profile', ['password' => 'wrong']],
]);

test('account deletion returns 409 for every unfinished booking status', function (string $role, BookingStatus $status) {
    $user = User::factory()->{$role}()->create();
    $booking = Booking::factory()->create([
        $role === 'customer' ? 'customer_id' : 'assigned_staff_id' => $user->id,
        'status' => $status,
    ]);
    $token = $user->createToken('current-device');
    Queue::fake([DeleteProfileAttachments::class]);

    $this->withToken($token->plainTextToken)->deleteJson('/api/v1/profile', ['password' => 'password'])
        ->assertConflict()->assertJsonPath('message', 'Finish or cancel your active bookings before deleting your account.');

    $this->assertModelExists($user);
    $this->assertModelExists($token->accessToken);
    expect($booking->fresh()->status)->toBe($status);
    Queue::assertNotPushed(DeleteProfileAttachments::class);
})->with(['customer', 'staff'])->with([
    BookingStatus::PENDING,
    BookingStatus::ASSIGNED,
    BookingStatus::IN_PROGRESS,
    BookingStatus::WASHING,
    BookingStatus::DRYING,
    BookingStatus::FOLDING,
    BookingStatus::READY_FOR_PICKUP,
]);

test('customers and staff can delete accounts while retaining finished booking records', function (string $role, BookingStatus $status) {
    $user = User::factory()->{$role}()->create();
    $otherUser = User::factory()->create();
    Booking::factory()->create(['customer_id' => $otherUser->id, 'status' => BookingStatus::PENDING]);
    $booking = Booking::factory()->create([
        $role === 'customer' ? 'customer_id' : 'assigned_staff_id' => $user->id,
        'customer_name' => 'Recorded Customer',
        'customer_phone' => '09123456789',
        'status' => $status,
    ]);
    $currentToken = $user->createToken('current-device');
    $otherToken = $user->createToken('other-device');
    Queue::fake([DeleteProfileAttachments::class]);

    $this->withToken($currentToken->plainTextToken)->deleteJson('/api/v1/profile', ['password' => 'password'])
        ->assertOk()->assertJsonPath('data', null);

    $this->assertModelMissing($user);
    $this->assertModelMissing($currentToken->accessToken);
    $this->assertModelMissing($otherToken->accessToken);
    $this->assertDatabaseHas('bookings', [
        'id' => $booking->id,
        $role === 'customer' ? 'customer_id' : 'assigned_staff_id' => null,
        'customer_name' => 'Recorded Customer',
        'customer_phone' => '09123456789',
        'status' => $status->value,
    ]);
    $this->assertModelExists($otherUser);
    Queue::assertNotPushed(DeleteProfileAttachments::class);
    Auth::forgetGuards();
    $this->withToken($currentToken->plainTextToken)->getJson('/api/v1/auth/me')->assertUnauthorized();
})->with(['customer', 'staff'])->with([BookingStatus::COMPLETED, BookingStatus::CANCELLED]);

test('incorrect deletion credentials return 422 and leave the account intact', function (array $payload) {
    $user = User::factory()->create();
    $token = $user->createToken('current-device');
    Queue::fake([DeleteProfileAttachments::class]);

    $this->withToken($token->plainTextToken)->deleteJson('/api/v1/profile', $payload)
        ->assertUnprocessable()->assertJsonValidationErrors('password');

    $this->assertModelExists($user);
    $this->assertModelExists($token->accessToken);
    Queue::assertNotPushed(DeleteProfileAttachments::class);
})->with([
    'missing password' => [[]],
    'incorrect password' => [['password' => 'wrong']],
]);

test('deletion purges account history and queues attachments from both chat participants', function () {
    config(['session.driver' => 'database']);
    $user = User::factory()->has(UserProfile::factory(), 'profile')->has(UserSetting::factory(), 'settings')->create();
    $otherUser = User::factory()->has(UserProfile::factory(), 'profile')->has(UserSetting::factory(), 'settings')->create();
    $conversation = Conversation::create(['user_one_id' => $user->id, 'user_two_id' => $otherUser->id]);
    ChatMessage::create(['conversation_id' => $conversation->id, 'sender_id' => $user->id, 'attachment_path' => 'chat-attachments/own.txt']);
    ChatMessage::create(['conversation_id' => $conversation->id, 'sender_id' => $otherUser->id, 'attachment_path' => 'chat-attachments/other.txt']);
    DB::table('sessions')->insert(['id' => 'deleted-session', 'user_id' => $user->id, 'payload' => '', 'last_activity' => time()]);
    DB::table('sessions')->insert(['id' => 'retained-session', 'user_id' => $otherUser->id, 'payload' => '', 'last_activity' => time()]);
    DB::table('password_reset_tokens')->insert(['email' => $user->email, 'token' => 'reset-token']);
    DB::table('passkeys')->insert(['user_id' => $user->id, 'name' => 'Passkey', 'credential_id' => 'credential', 'credential' => '{}']);
    DB::table('agent_conversations')->insert([
        ['id' => 'deleted-ai-chat', 'participant_type' => $user->getMorphClass(), 'participant_id' => $user->id, 'title' => 'Own chat'],
        ['id' => 'retained-ai-chat', 'participant_type' => $otherUser->getMorphClass(), 'participant_id' => $otherUser->id, 'title' => 'Other chat'],
    ]);
    DB::table('agent_conversation_messages')->insert([
        ['id' => 'deleted-message', 'conversation_id' => 'deleted-ai-chat', 'agent' => 'bubbles', 'role' => 'assistant', 'content' => 'Private reply', 'attachments' => '[]', 'tool_calls' => '[]', 'tool_results' => '[]', 'usage' => '{}', 'meta' => '{}'],
        ['id' => 'retained-message', 'conversation_id' => 'retained-ai-chat', 'agent' => 'bubbles', 'role' => 'assistant', 'content' => 'Other reply', 'attachments' => '[]', 'tool_calls' => '[]', 'tool_results' => '[]', 'usage' => '{}', 'meta' => '{}'],
    ]);
    $token = $user->createToken('current-device');
    $otherToken = $otherUser->createToken('other-device');
    Queue::fake([DeleteProfileAttachments::class]);

    $this->withToken($token->plainTextToken)->deleteJson('/api/v1/profile', ['password' => 'password'])->assertOk();

    $this->assertModelMissing($user);
    $this->assertModelMissing($conversation);
    $this->assertDatabaseMissing('user_profiles', ['user_id' => $user->id]);
    $this->assertDatabaseMissing('user_settings', ['user_id' => $user->id]);
    $this->assertDatabaseHas('user_profiles', ['user_id' => $otherUser->id]);
    $this->assertDatabaseHas('user_settings', ['user_id' => $otherUser->id]);
    $this->assertDatabaseMissing('chat_messages', ['conversation_id' => $conversation->id]);
    $this->assertDatabaseMissing('sessions', ['id' => 'deleted-session']);
    $this->assertDatabaseHas('sessions', ['id' => 'retained-session']);
    $this->assertDatabaseMissing('password_reset_tokens', ['email' => $user->email]);
    $this->assertDatabaseMissing('passkeys', ['user_id' => $user->id]);
    $this->assertDatabaseMissing('agent_conversations', ['id' => 'deleted-ai-chat']);
    $this->assertDatabaseMissing('agent_conversation_messages', ['id' => 'deleted-message']);
    $this->assertDatabaseHas('agent_conversations', ['id' => 'retained-ai-chat']);
    $this->assertDatabaseHas('agent_conversation_messages', ['id' => 'retained-message']);
    $this->assertModelExists($otherToken->accessToken);
    Queue::assertPushed(DeleteProfileAttachments::class, fn (DeleteProfileAttachments $job) => $job->afterCommit && $job->paths === ['chat-attachments/own.txt', 'chat-attachments/other.txt']);
});

test('failed deletion rolls back token and password reset cleanup', function () {
    $user = User::factory()->create();
    $token = $user->createToken('current-device');
    DB::table('password_reset_tokens')->insert(['email' => $user->email, 'token' => 'reset-token']);
    User::deleting(function (): void {
        throw new RuntimeException('Simulated deletion failure.');
    });
    Exceptions::fake();
    Queue::fake([DeleteProfileAttachments::class]);

    $this->withToken($token->plainTextToken)->deleteJson('/api/v1/profile', ['password' => 'password'])->assertInternalServerError();

    $this->assertModelExists($user);
    $this->assertModelExists($token->accessToken);
    $this->assertDatabaseHas('password_reset_tokens', ['email' => $user->email, 'token' => 'reset-token']);
    Queue::assertNotPushed(DeleteProfileAttachments::class);
    Exceptions::assertReported(RuntimeException::class);
});

test('attachment cleanup removes files and can be retried safely', function () {
    Storage::fake('public');
    Storage::disk('public')->put('chat-attachments/deleted.txt', 'private file');
    Storage::disk('public')->put('chat-attachments/retained.txt', 'other file');
    $job = new DeleteProfileAttachments(['chat-attachments/deleted.txt', 'chat-attachments/already-missing.txt']);

    $job->handle();
    $job->handle();

    Storage::disk('public')->assertMissing('chat-attachments/deleted.txt');
    Storage::disk('public')->assertExists('chat-attachments/retained.txt');
});

test('attachment cleanup reports storage failure so the queue can retry', function () {
    Storage::shouldReceive('disk')->once()->with('public')->andReturnSelf();
    Storage::shouldReceive('delete')->once()->with(['chat-attachments/deleted.txt'])->andReturn(false);
    $job = new DeleteProfileAttachments(['chat-attachments/deleted.txt']);

    expect(fn () => $job->handle())->toThrow(RuntimeException::class, 'Profile attachment cleanup failed.');
});
