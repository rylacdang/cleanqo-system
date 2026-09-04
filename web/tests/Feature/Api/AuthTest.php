<?php

use App\Enums\Role;
use App\Models\User;

test('customer can login via api and receives redirect to home', function () {
    $user = User::factory()->customer()->create([
        'email' => 'customer@cleanqo.ph',
        'password' => 'SecurePass123!',
    ]);

    $response = $this->postJson('/api/v1/auth/login', [
        'email' => 'customer@cleanqo.ph',
        'password' => 'SecurePass123!',
        'device_name' => 'expo-client',
    ]);

    $response->assertOk()
        ->assertJsonStructure([
            'success',
            'message',
            'data' => [
                'user' => ['id', 'name', 'email', 'role'],
                'token',
                'redirect_to',
            ],
        ])
        ->assertJson([
            'success' => true,
            'data' => [
                'user' => [
                    'id' => $user->id,
                    'email' => 'customer@cleanqo.ph',
                    'role' => Role::CUSTOMER->value,
                ],
                'redirect_to' => '/home',
            ],
        ]);
});

test('staff user can login via api and receives redirect to staff dashboard', function () {
    $staff = User::factory()->staff()->create([
        'email' => 'staff@cleanqo.ph',
        'password' => 'StaffPass123!',
    ]);

    $response = $this->postJson('/api/v1/auth/login', [
        'email' => 'staff@cleanqo.ph',
        'password' => 'StaffPass123!',
        'device_name' => 'expo-tablet',
    ]);

    $response->assertOk()
        ->assertJson([
            'success' => true,
            'data' => [
                'user' => [
                    'id' => $staff->id,
                    'email' => 'staff@cleanqo.ph',
                    'role' => Role::STAFF->value,
                ],
                'redirect_to' => '/staff',
            ],
        ]);
});

test('api login returns validation error on invalid credentials', function () {
    $user = User::factory()->customer()->create([
        'email' => 'user@cleanqo.ph',
        'password' => 'CorrectPassword123!',
    ]);

    $response = $this->postJson('/api/v1/auth/login', [
        'email' => 'user@cleanqo.ph',
        'password' => 'WrongPassword',
    ]);

    $response->assertUnprocessable()
        ->assertJsonValidationErrors(['email']);
});

test('authenticated user can access me endpoint and logout via api', function () {
    $user = User::factory()->customer()->create();
    $token = $user->createToken('test-token')->plainTextToken;

    $meResponse = $this->withHeader('Authorization', 'Bearer '.$token)
        ->getJson('/api/v1/auth/me');

    $meResponse->assertOk()
        ->assertJson([
            'success' => true,
            'data' => [
                'user' => [
                    'id' => $user->id,
                    'email' => $user->email,
                ],
            ],
        ]);

    $logoutResponse = $this->withHeader('Authorization', 'Bearer '.$token)
        ->postJson('/api/v1/auth/logout');

    $logoutResponse->assertOk()
        ->assertJson([
            'success' => true,
        ]);

    expect($user->fresh()->tokens()->count())->toBe(0);
});
