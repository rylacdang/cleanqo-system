<?php

use App\Ai\Tools\CreateBookingTool;
use App\Models\User;
use App\Rules\PhilippineMobileNumber;
use Illuminate\Support\Facades\Validator;
use Laravel\Ai\Tools\Request as ToolRequest;

test('phone rule accepts only eleven ASCII digits starting with 09', function (mixed $phone, bool $valid) {
    $validator = Validator::make(['phone' => $phone], ['phone' => [new PhilippineMobileNumber]]);

    expect($validator->passes())->toBe($valid);
})->with([
    'valid' => ['09123456789', true],
    'short' => ['0912345678', false],
    'long' => ['091234567890', false],
    'wrong prefix' => ['08123456789', false],
    'country code' => ['+639123456789', false],
    'hyphens' => ['0912-345-6789', false],
    'spaces' => ['0912 345 6789', false],
    'leading space' => [' 09123456789', false],
    'trailing newline' => ["09123456789\n", false],
    'letters' => ['0912345678a', false],
    'non ASCII digits' => ['09１２３４５６７８９', false],
    'numeric value' => [9123456789, false],
]);

test('phone writes return 422 for invalid contact numbers without persisting them', function (string $role, string $uri, string $field, string $phone) {
    $user = User::factory()->{$role}()->create();
    $payload = [$field => $phone, 'customer_name' => 'Phone Test', 'service_type' => 'wash', 'weight_kg' => 8];

    $response = $this->actingAs($user)->json($field === 'phone' ? 'PATCH' : 'POST', $uri, $payload);

    $response->assertUnprocessable()->assertJsonValidationErrors([
        $field => 'Phone number must be exactly 11 digits starting with 09, with no spaces or hyphens.',
    ]);
    $this->assertDatabaseCount('bookings', 0);
    $this->assertDatabaseMissing('user_profiles', ['user_id' => $user->id, 'phone' => $phone]);
})->with([
    'profile' => ['customer', '/api/v1/profile', 'phone'],
    'customer booking' => ['customer', '/api/v1/customer/bookings', 'customer_phone'],
    'staff booking' => ['staff', '/api/v1/staff/bookings', 'customer_phone'],
    'web booking' => ['admin', '/bookings', 'customer_phone'],
])->with(['0912-345-6789', '0912345678', '08123456789', ' 09123456789', '09123456789 ']);

test('AI booking removes voice separators before saving the same digits', function (string $role, string $field, string $phone) {
    $user = User::factory()->{$role}()->create();
    $tool = new CreateBookingTool($user);

    $result = json_decode((string) $tool->handle(new ToolRequest([
        'service_type' => 'wash', 'customer_name' => 'Voice Test', 'weight_kg' => 8,
        $field => $phone,
    ])), true);

    expect($result)->toHaveKey('success', true)
        ->and($result['customer_phone'])->toBe('09123456789');
    $this->assertDatabaseHas('bookings', ['booking_code' => $result['booking_code'], 'customer_phone' => '09123456789']);
})->with(['customer', 'staff'])->with(['customer_phone', 'phone_number'])->with([
    '0912-345-6789', '0912 345 6789', '(0912) 345–6789',
]);

test('AI booking rejects invalid digits instead of guessing a number', function (string $phone) {
    $tool = new CreateBookingTool(User::factory()->customer()->create());

    $result = json_decode((string) $tool->handle(new ToolRequest([
        'service_type' => 'wash', 'customer_phone' => $phone,
    ])), true);

    expect($result)->toHaveKey('success', false)
        ->and($result['error'])->toContain('exactly 11 digits starting with 09');
    $this->assertDatabaseCount('bookings', 0);
})->with(['0912-345-678', '0912-345-67890', '0812-345-6789', '+639123456789', '0912345678a']);
