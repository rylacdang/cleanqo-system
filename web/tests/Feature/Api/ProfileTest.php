<?php

use App\Enums\Language;
use App\Enums\Theme;
use App\Models\User;
use App\Models\UserProfile;
use App\Models\UserSetting;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Exceptions;
use Illuminate\Support\Facades\Schema;
use Laravel\Sanctum\Sanctum;
use Laravel\Socialite\Facades\Socialite;
use Laravel\Socialite\Two\AbstractProvider;
use Laravel\Socialite\Two\User as SocialUser;

test('profile settings return 401 without authentication', function (string $method, string $uri) {
    $this->json($method, $uri)->assertUnauthorized();
})->with([
    'profile' => ['PATCH', '/api/v1/profile'],
    'preferences' => ['PATCH', '/api/v1/settings/preferences'],
    'password' => ['PUT', '/api/v1/settings/password'],
    'deletion' => ['DELETE', '/api/v1/profile'],
]);

test('profile settings return 403 for admins', function (string $method, string $uri) {
    $user = User::factory()->admin()->create();
    Sanctum::actingAs($user);

    $this->json($method, $uri)->assertForbidden();

    $this->assertModelExists($user);
})->with([
    'profile' => ['PATCH', '/api/v1/profile'],
    'preferences' => ['PATCH', '/api/v1/settings/preferences'],
    'password' => ['PUT', '/api/v1/settings/password'],
    'deletion' => ['DELETE', '/api/v1/profile'],
]);

test('customers and staff can update only their own allowed profile fields', function (string $role) {
    $user = User::factory()->{$role}()->has(UserProfile::factory()->state(['phone' => '09123456789']), 'profile')->create();
    $otherUser = User::factory()->create();
    $original = $user->refresh()->getAttributes();
    Sanctum::actingAs($user);

    $this->patchJson('/api/v1/profile', [
        'name' => 'Updated Name',
        'id' => $otherUser->id,
        'role' => 'admin',
        'password' => 'InjectedPassword123!',
        'provider_name' => 'facebook',
        'provider_id' => 'injected-id',
        'email_verified_at' => null,
        'preferred_language' => 'tl',
    ])->assertOk()->assertJsonPath('data.user.name', 'Updated Name');

    $user->refresh();
    expect($user->name)->toBe('Updated Name');
    expect($user->getAttributes())->toMatchArray([
        'id' => $original['id'],
        'email' => $original['email'],
        'role' => $original['role'],
        'password' => $original['password'],
        'provider_name' => $original['provider_name'],
        'provider_id' => $original['provider_id'],
        'email_verified_at' => $original['email_verified_at'],
    ]);
    expect($user->profile->phone)->toBe('09123456789');
    expect($user->settings->preferred_language)->toBe(Language::ENGLISH);
    expect($otherUser->fresh()->name)->toBe($otherUser->name);
})->with(['customer', 'staff']);

test('changing email clears verification and saves phone', function () {
    $user = User::factory()->create();
    Sanctum::actingAs($user);

    $this->patchJson('/api/v1/profile', [
        'email' => 'updated@example.com',
        'phone' => '09123456789',
    ])->assertOk()
        ->assertJsonPath('data.user.email', 'updated@example.com')
        ->assertJsonPath('data.user.phone', '09123456789')
        ->assertJsonPath('data.user.email_verified_at', null);

    $this->assertDatabaseHas('users', [
        'id' => $user->id,
        'email' => 'updated@example.com',
        'email_verified_at' => null,
    ]);
    $this->assertDatabaseHas('user_profiles', ['user_id' => $user->id, 'phone' => '09123456789']);
});

test('saving the same email preserves verification', function () {
    $user = User::factory()->create();
    $verifiedAt = $user->email_verified_at;
    Sanctum::actingAs($user);

    $this->patchJson('/api/v1/profile', ['email' => $user->email])->assertOk();

    expect($user->fresh()->email_verified_at->equalTo($verifiedAt))->toBeTrue();
});

test('a duplicate email returns 422 without changing the profile', function () {
    $user = User::factory()->create();
    $otherUser = User::factory()->create();
    Sanctum::actingAs($user);

    $this->patchJson('/api/v1/profile', [
        'name' => 'Should not save',
        'email' => $otherUser->email,
    ])->assertUnprocessable()->assertJsonValidationErrors('email');

    expect($user->fresh()->name)->toBe($user->name);
    expect($user->fresh()->email)->toBe($user->email);
});

test('invalid profile details return 422', function (string $field, mixed $value) {
    $user = User::factory()->create();
    Sanctum::actingAs($user);

    $this->patchJson('/api/v1/profile', [$field => $value])
        ->assertUnprocessable()->assertJsonValidationErrors($field);

    expect($user->fresh()->name)->toBe($user->name);
})->with([
    'empty name' => ['name', ''],
    'long name' => ['name', str_repeat('a', 256)],
    'invalid email' => ['email', 'invalid'],
    'long email' => ['email', str_repeat('a', 244).'@example.com'],
    'numeric phone' => ['phone', 9123456789],
    'long phone' => ['phone', str_repeat('1', 51)],
]);

test('phone can be cleared', function (mixed $value) {
    $user = User::factory()->has(UserProfile::factory()->state(['phone' => '09123456789']), 'profile')->create();
    Sanctum::actingAs($user);

    $this->patchJson('/api/v1/profile', ['phone' => $value])
        ->assertOk()->assertJsonPath('data.user.phone', null);

    expect($user->fresh()->profile->phone)->toBeNull();
})->with([null, '']);

test('language preferences persist for customers and staff', function (string $role, string $language) {
    $user = User::factory()->{$role}()->create();
    Sanctum::actingAs($user);

    $this->patchJson('/api/v1/settings/preferences', [
        'preferred_language' => $language,
        'name' => 'Should not save',
        'role' => 'admin',
    ])->assertOk()->assertJsonPath('data.user.preferred_language', $language);

    expect($user->fresh()->settings->preferred_language->value)->toBe($language);
    $this->assertDatabaseHas('user_settings', ['user_id' => $user->id, 'preferred_language' => $language]);
    expect($user->fresh()->name)->toBe($user->name);
    expect($user->fresh()->role->value)->toBe($role);
    $this->getJson('/api/v1/auth/me')->assertOk()->assertJsonPath('data.user.preferred_language', $language);
})->with(['customer', 'staff'])->with(['en', 'tl']);

test('invalid language preferences return 422', function (mixed $language) {
    $user = User::factory()->create();
    Sanctum::actingAs($user);

    $this->patchJson('/api/v1/settings/preferences', ['preferred_language' => $language])
        ->assertUnprocessable()->assertJsonValidationErrors('preferred_language');

    expect($user->fresh()->settings->preferred_language)->toBe(Language::ENGLISH);
})->with([
    'null' => [null],
    'unsupported code' => ['fr'],
    'display label' => ['Tagalog'],
    'array' => [['tl']],
]);

test('registration immediately returns default profile settings without sensitive fields', function () {
    $this->postJson('/api/v1/auth/register', [
        'name' => 'New Customer',
        'email' => 'new@example.com',
        'password' => 'Password123!',
    ])->assertCreated()
        ->assertJsonPath('data.user.preferred_language', 'en')
        ->assertJsonPath('data.user.theme', 'light')
        ->assertJsonPath('data.user.timezone', 'Asia/Manila')
        ->assertJsonPath('data.user.phone', null)
        ->assertJsonPath('data.user.has_password', true)
        ->assertJsonMissingPath('data.user.password')
        ->assertJsonMissingPath('data.user.two_factor_secret');

    $this->assertDatabaseHas('users', ['email' => 'new@example.com']);
});

test('login returns saved language and phone settings', function () {
    $user = User::factory()
        ->has(UserProfile::factory()->state(['phone' => '09123456789']), 'profile')
        ->has(UserSetting::factory()->state(['preferred_language' => Language::TAGALOG]), 'settings')
        ->create();

    $this->postJson('/api/v1/auth/login', [
        'email' => $user->email,
        'password' => 'password',
    ])->assertOk()
        ->assertJsonPath('data.user.preferred_language', 'tl')
        ->assertJsonPath('data.user.phone', '09123456789')
        ->assertJsonPath('data.user.has_password', true);
});

test('social login preserves saved preferences and identifies passwordless accounts', function () {
    $user = User::factory()->has(UserSetting::factory()->state(['preferred_language' => Language::TAGALOG]), 'settings')->create([
        'password' => null,
        'provider_name' => 'google',
        'provider_id' => 'google-id',
    ]);
    $provider = Mockery::mock(AbstractProvider::class);
    $provider->shouldReceive('userFromToken')->once()->with('social-token')
        ->andReturn((new SocialUser)->map(['id' => 'google-id', 'name' => $user->name, 'email' => $user->email]));
    Socialite::shouldReceive('driver')->once()->with('google')->andReturn($provider);

    $this->postJson('/api/v1/auth/social/google', ['token' => 'social-token'])
        ->assertOk()
        ->assertJsonPath('data.user.preferred_language', 'tl')
        ->assertJsonPath('data.user.has_password', false);

    expect($user->fresh()->settings->preferred_language)->toBe(Language::TAGALOG);
});

test('repeated profile and preference updates keep one row per account and ignore another owner', function () {
    $user = User::factory()->create();
    $otherUser = User::factory()
        ->has(UserProfile::factory()->state(['phone' => '09999999999']), 'profile')
        ->has(UserSetting::factory()->state(['preferred_language' => Language::TAGALOG]), 'settings')
        ->create();
    Sanctum::actingAs($user);

    $this->patchJson('/api/v1/profile', ['phone' => '09123456789', 'user_id' => $otherUser->id])->assertOk();
    $this->patchJson('/api/v1/profile', ['phone' => '09876543210', 'user_id' => $otherUser->id])->assertOk();
    $this->patchJson('/api/v1/settings/preferences', ['preferred_language' => 'tl', 'user_id' => $otherUser->id])->assertOk();
    $this->patchJson('/api/v1/settings/preferences', ['preferred_language' => 'en', 'user_id' => $otherUser->id])->assertOk();

    expect($user->profile()->count())->toBe(1);
    expect($user->settings()->count())->toBe(1);
    $this->assertDatabaseHas('user_profiles', ['user_id' => $user->id, 'phone' => '09876543210']);
    $this->assertDatabaseHas('user_settings', ['user_id' => $user->id, 'preferred_language' => 'en']);
    $this->assertDatabaseHas('user_profiles', ['user_id' => $otherUser->id, 'phone' => '09999999999']);
    $this->assertDatabaseHas('user_settings', ['user_id' => $otherUser->id, 'preferred_language' => 'tl']);
});

test('failed profile persistence rolls back account changes and email verification', function () {
    $user = User::factory()->create();
    $verifiedAt = $user->email_verified_at;
    Sanctum::actingAs($user);
    UserProfile::creating(function (): void {
        throw new RuntimeException('Simulated profile failure.');
    });
    Exceptions::fake();

    $this->patchJson('/api/v1/profile', ['email' => 'changed@example.com', 'phone' => '09123456789'])->assertInternalServerError();

    expect($user->fresh()->email)->toBe($user->email);
    expect($user->fresh()->email_verified_at->equalTo($verifiedAt))->toBeTrue();
    $this->assertDatabaseMissing('user_profiles', ['user_id' => $user->id]);
    Exceptions::assertReported(RuntimeException::class);
});

test('customers and staff can save and read expanded profile details', function (string $role) {
    $user = User::factory()->{$role}()->create();
    Sanctum::actingAs($user);
    $details = [
        'phone' => '09123456789',
        'avatar_path' => 'avatars/customer.jpg',
        'birthday' => '2000-04-15',
        'address_line_1' => '123 Sample Street',
        'address_line_2' => 'Unit 4',
        'city' => 'Quezon City',
        'province' => 'Metro Manila',
        'postal_code' => '1100',
    ];

    $response = $this->patchJson('/api/v1/profile', $details)->assertOk();
    $me = $this->getJson('/api/v1/auth/me')->assertOk();

    foreach ($details as $field => $value) {
        $response->assertJsonPath('data.user.'.$field, $value);
        $me->assertJsonPath('data.user.'.$field, $value);
    }

    $this->assertDatabaseHas('user_profiles', ['user_id' => $user->id, 'city' => 'Quezon City', 'avatar_path' => 'avatars/customer.jpg']);
    expect($user->fresh()->profile->birthday->format('Y-m-d'))->toBe('2000-04-15');
    expect($user->fresh()->getAttributes())->not->toHaveKey('city');
})->with(['customer', 'staff']);

test('optional profile details can be cleared without changing omitted values', function (string $field, string $value) {
    $user = User::factory()->has(UserProfile::factory()->state([$field => $value, 'phone' => '09123456789']), 'profile')->create();
    Sanctum::actingAs($user);

    $this->patchJson('/api/v1/profile', [$field => null])->assertOk()->assertJsonPath('data.user.'.$field, null);

    $this->assertDatabaseHas('user_profiles', ['user_id' => $user->id, $field => null, 'phone' => '09123456789']);
})->with([
    'avatar' => ['avatar_path', 'avatars/customer.jpg'],
    'birthday' => ['birthday', '2000-04-15'],
    'address line one' => ['address_line_1', '123 Sample Street'],
    'address line two' => ['address_line_2', 'Unit 4'],
    'city' => ['city', 'Quezon City'],
    'province' => ['province', 'Metro Manila'],
    'postal code' => ['postal_code', '1100'],
]);

test('invalid expanded profile fields return 422 without saving account changes', function (string $field, mixed $value) {
    $user = User::factory()->create();
    Sanctum::actingAs($user);

    $this->patchJson('/api/v1/profile', [$field => $value, 'name' => 'Should not save'])
        ->assertUnprocessable()->assertJsonValidationErrors($field);

    expect($user->fresh()->name)->toBe($user->name);
    $this->assertDatabaseMissing('user_profiles', ['user_id' => $user->id]);
})->with([
    'avatar type' => ['avatar_path', ['avatars/customer.jpg']],
    'avatar length' => ['avatar_path', str_repeat('a', 256)],
    'birthday format' => ['birthday', '15/04/2000'],
    'future birthday' => ['birthday', '2999-01-01'],
    'invalid birthday' => ['birthday', '2000-02-30'],
    'address one length' => ['address_line_1', str_repeat('a', 256)],
    'address two type' => ['address_line_2', 123],
    'city length' => ['city', str_repeat('a', 101)],
    'province length' => ['province', str_repeat('a', 101)],
    'postal length' => ['postal_code', str_repeat('1', 21)],
]);

test('customers and staff can update all settings and read them through auth me', function (string $role) {
    $user = User::factory()->{$role}()->create();
    Sanctum::actingAs($user);

    $this->patchJson('/api/v1/settings/preferences', [
        'preferred_language' => 'tl',
        'theme' => 'dark',
        'timezone' => 'Asia/Singapore',
    ])->assertOk()
        ->assertJsonPath('data.user.preferred_language', 'tl')
        ->assertJsonPath('data.user.theme', 'dark')
        ->assertJsonPath('data.user.timezone', 'Asia/Singapore');

    $this->getJson('/api/v1/auth/me')->assertOk()
        ->assertJsonPath('data.user.theme', 'dark')
        ->assertJsonPath('data.user.timezone', 'Asia/Singapore');
    $this->assertDatabaseHas('user_settings', ['user_id' => $user->id, 'preferred_language' => 'tl', 'theme' => 'dark', 'timezone' => 'Asia/Singapore']);
})->with(['customer', 'staff']);

test('theme and timezone can be changed independently without resetting other preferences', function (array $payload, string $theme, string $timezone) {
    $user = User::factory()->has(UserSetting::factory()->state(['preferred_language' => Language::TAGALOG, 'theme' => Theme::DARK, 'timezone' => 'Asia/Manila']), 'settings')->create();
    $otherUser = User::factory()->has(UserSetting::factory(), 'settings')->create();
    Sanctum::actingAs($user);

    $this->patchJson('/api/v1/settings/preferences', [...$payload, 'user_id' => $otherUser->id, 'role' => 'admin'])->assertOk();

    $this->assertDatabaseHas('user_settings', ['user_id' => $user->id, 'preferred_language' => 'tl', 'theme' => $theme, 'timezone' => $timezone]);
    $this->assertDatabaseHas('user_settings', ['user_id' => $otherUser->id, 'preferred_language' => 'en', 'theme' => 'light', 'timezone' => 'Asia/Manila']);
    expect($user->fresh()->role->value)->toBe('customer');
})->with([
    'system theme' => [['theme' => 'system'], 'system', 'Asia/Manila'],
    'light theme' => [['theme' => 'light'], 'light', 'Asia/Manila'],
    'timezone' => [['timezone' => 'UTC'], 'dark', 'UTC'],
]);

test('invalid settings return 422 without saving other preferences', function (string $field, mixed $value) {
    $user = User::factory()->create();
    Sanctum::actingAs($user);

    $this->patchJson('/api/v1/settings/preferences', ['preferred_language' => 'tl', $field => $value])
        ->assertUnprocessable()->assertJsonValidationErrors($field);

    $this->assertDatabaseMissing('user_settings', ['user_id' => $user->id]);
})->with([
    'unknown theme' => ['theme', 'blue'],
    'null theme' => ['theme', null],
    'array theme' => ['theme', ['dark']],
    'unknown timezone' => ['timezone', 'Invalid/Timezone'],
    'null timezone' => ['timezone', null],
    'array timezone' => ['timezone', ['UTC']],
    'long timezone' => ['timezone', str_repeat('a', 65)],
]);

test('empty preferences return 422 without creating settings', function () {
    $user = User::factory()->create();
    Sanctum::actingAs($user);

    $this->patchJson('/api/v1/settings/preferences', [])->assertUnprocessable()->assertJsonValidationErrors('preferred_language');

    $this->assertDatabaseMissing('user_settings', ['user_id' => $user->id]);
});

test('profile and settings migrations can be rolled back independently from accounts', function () {
    $profileMigration = require glob(database_path('migrations/*_create_user_profiles_table.php'))[0];
    $settingsMigration = require glob(database_path('migrations/*_create_user_settings_table.php'))[0];
    $user = User::factory()->has(UserProfile::factory(), 'profile')->has(UserSetting::factory(), 'settings')->create();

    $settingsMigration->down();

    $this->assertModelExists($user);
    $this->assertDatabaseHas('user_profiles', ['user_id' => $user->id]);
    expect(Schema::hasTable('user_settings'))->toBeFalse();
    $settingsMigration->up();
    UserSetting::factory()->for($user)->create();

    $profileMigration->down();

    $this->assertModelExists($user);
    $this->assertDatabaseHas('user_settings', ['user_id' => $user->id]);
    expect(Schema::hasTable('user_profiles'))->toBeFalse();
    $profileMigration->up();
    expect(Schema::hasColumn('users', 'phone'))->toBeFalse();
    expect(Schema::hasColumn('users', 'preferred_language'))->toBeFalse();
});

test('profile records persist personal details and cast birthdays', function () {
    $profile = UserProfile::factory()->create([
        'phone' => '09123456789',
        'avatar_path' => 'avatars/customer.jpg',
        'birthday' => '2000-04-15',
        'address_line_1' => '123 Sample Street',
        'address_line_2' => 'Unit 4',
        'city' => 'Quezon City',
        'province' => 'Metro Manila',
        'postal_code' => '1100',
    ]);

    expect($profile->fresh()->birthday)->toBeInstanceOf(CarbonImmutable::class);
    expect($profile->fresh()->birthday->format('Y-m-d'))->toBe('2000-04-15');
    $this->assertDatabaseHas('user_profiles', [
        'user_id' => $profile->user_id,
        'phone' => '09123456789',
        'avatar_path' => 'avatars/customer.jpg',
        'address_line_1' => '123 Sample Street',
        'address_line_2' => 'Unit 4',
        'city' => 'Quezon City',
        'province' => 'Metro Manila',
        'postal_code' => '1100',
    ]);
});

test('settings use the same defaults before and after persistence', function () {
    $user = User::factory()->create();

    expect($user->settings->preferred_language)->toBe(Language::ENGLISH);
    expect($user->settings->theme)->toBe(Theme::LIGHT);
    expect($user->settings->timezone)->toBe('Asia/Manila');

    Sanctum::actingAs($user);
    $this->patchJson('/api/v1/settings/preferences', ['timezone' => 'UTC'])->assertOk()
        ->assertJsonPath('data.user.preferred_language', 'en')
        ->assertJsonPath('data.user.theme', 'light')
        ->assertJsonPath('data.user.timezone', 'UTC');

    $this->assertDatabaseHas('user_settings', [
        'user_id' => $user->id,
        'preferred_language' => 'en',
        'theme' => 'light',
        'timezone' => 'UTC',
    ]);
    expect($user->fresh()->settings->theme)->toBe(Theme::LIGHT);
});

test('new database settings default to light when no theme is supplied', function () {
    $user = User::factory()->create();

    DB::table('user_settings')->insert(['user_id' => $user->id]);

    $this->assertDatabaseHas('user_settings', ['user_id' => $user->id, 'theme' => 'light']);
});

test('language updates preserve the saved theme and timezone', function () {
    $user = User::factory()->has(UserSetting::factory()->state(['theme' => Theme::DARK, 'timezone' => 'Asia/Singapore']), 'settings')->create();
    Sanctum::actingAs($user);

    $this->patchJson('/api/v1/settings/preferences', ['preferred_language' => 'tl'])->assertOk();

    $this->assertDatabaseHas('user_settings', [
        'user_id' => $user->id,
        'preferred_language' => 'tl',
        'theme' => 'dark',
        'timezone' => 'Asia/Singapore',
    ]);
    expect($user->fresh()->settings->theme)->toBe(Theme::DARK);
});
