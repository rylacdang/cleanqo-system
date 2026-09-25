<?php

use App\Ai\Agents\BubblesAssistantAgent;
use App\Ai\Tools\GetCustomerBookingsTool;
use App\Ai\Tools\GetMachineStatusTool;
use App\Ai\Tools\GetServiceInfoTool;
use App\Ai\Tools\GetSupplyLevelsTool;
use App\Ai\Tools\LookupBookingTool;
use App\Enums\BookingServiceMode;
use App\Enums\BookingServiceType;
use App\Enums\BookingStatus;
use App\Enums\MachineStatus;
use App\Enums\SupplyCategory;
use App\Models\Booking;
use App\Models\Machine;
use App\Models\Supply;
use App\Models\User;
use Laravel\Ai\Tools\Request as ToolRequest;

test('unauthenticated users cannot access bubbles chat endpoint', function () {
    $response = $this->postJson('/api/v1/bubbles', [
        'message' => 'Hello Bubbles',
    ]);

    $response->assertUnauthorized();
});

test('bubbles chat endpoint validates message input', function () {
    $customer = User::factory()->customer()->create();
    $this->actingAs($customer);

    // Missing message
    $response = $this->postJson('/api/v1/bubbles', []);
    $response->assertUnprocessable();
    $response->assertJsonValidationErrors(['message']);

    // Message too long (> 500 characters)
    $response = $this->postJson('/api/v1/bubbles', [
        'message' => str_repeat('a', 501),
    ]);
    $response->assertUnprocessable();
    $response->assertJsonValidationErrors(['message']);
});

test('customer can send message and receive response from bubbles', function () {
    $customer = User::factory()->customer()->create();
    $this->actingAs($customer);

    BubblesAssistantAgent::fake([
        'We offer Wash Only, Dry Only, Wash & Dry, and Wash, Dry & Fold at CleanQo.',
    ]);

    $response = $this->postJson('/api/v1/bubbles', [
        'message' => 'What services do you offer?',
    ]);

    $response->assertOk()
        ->assertJson([
            'success' => true,
            'message' => 'Bubbles responded successfully.',
            'data' => [
                'response' => 'We offer Wash Only, Dry Only, Wash & Dry, and Wash, Dry & Fold at CleanQo.',
            ],
        ]);

    BubblesAssistantAgent::assertPrompted(fn ($prompt) => $prompt->contains('What services do you offer?'));
});

test('staff can send message and receive response from bubbles', function () {
    $staff = User::factory()->staff()->create();
    $this->actingAs($staff);

    BubblesAssistantAgent::fake([
        'There are currently 2 pending bookings in the queue.',
    ]);

    $response = $this->postJson('/api/v1/bubbles', [
        'message' => 'How many pending bookings are there?',
    ]);

    $response->assertOk()
        ->assertJson([
            'success' => true,
            'message' => 'Bubbles responded successfully.',
            'data' => [
                'response' => 'There are currently 2 pending bookings in the queue.',
            ],
        ]);
});

test('get service info tool returns accurate pricing and services', function () {
    $tool = new GetServiceInfoTool;
    $result = json_decode((string) $tool->handle(new ToolRequest([])), true);

    expect($result)->toHaveKeys(['services', 'service_modes', 'payment_methods'])
        ->and($result['payment_methods'])->toBe(['Cash (counter)', 'GCash'])
        ->and($result['services'])->toHaveCount(4);

    $washOnly = collect($result['services'])->firstWhere('name', 'Wash Only');
    expect($washOnly['price_per_load'])->toBe('P80.00')
        ->and($washOnly['max_weight_kg'])->toEqual(8.0);
});

test('get customer bookings tool only returns bookings for authenticated customer', function () {
    $customer1 = User::factory()->customer()->create();
    $customer2 = User::factory()->customer()->create();

    $booking1 = Booking::factory()->create([
        'customer_id' => $customer1->id,
        'status' => BookingStatus::PENDING,
        'service_type' => BookingServiceType::WASH,
        'service_mode' => BookingServiceMode::SELF_SERVICE,
        'weight_kg' => 6.0,
        'total_amount' => 80.0,
    ]);

    $booking2 = Booking::factory()->create([
        'customer_id' => $customer2->id,
        'status' => BookingStatus::PENDING,
    ]);

    $tool = new GetCustomerBookingsTool($customer1);
    $result = json_decode((string) $tool->handle(new ToolRequest(['filter' => 'active'])), true);

    expect($result['count'])->toBe(1)
        ->and($result['bookings'][0]['booking_code'])->toBe($booking1->booking_code);
});

test('get machine status tool returns summary and details', function () {
    Machine::factory()->create([
        'code' => 'W1',
        'status' => MachineStatus::AVAILABLE,
        'stack_bay' => 1,
    ]);
    Machine::factory()->create([
        'code' => 'D1',
        'status' => MachineStatus::RUNNING,
        'stack_bay' => 1,
    ]);

    $tool = new GetMachineStatusTool;
    $result = json_decode((string) $tool->handle(new ToolRequest([])), true);

    expect($result)->toHaveKeys(['summary', 'machines'])
        ->and($result['summary']['available'])->toBeGreaterThanOrEqual(1)
        ->and($result['summary']['running'])->toBeGreaterThanOrEqual(1);
});

test('get supply levels tool returns stock status', function () {
    Supply::factory()->create([
        'name' => 'Test Detergent',
        'category' => SupplyCategory::DETERGENT,
        'stock' => 2,
        'min_stock_alert' => 5,
        'unit_price' => 15.0,
    ]);

    $tool = new GetSupplyLevelsTool;
    $result = json_decode((string) $tool->handle(new ToolRequest([])), true);

    expect($result)->toHaveKeys(['total_supplies', 'low_stock_count', 'supplies'])
        ->and($result['low_stock_count'])->toBeGreaterThanOrEqual(1);

    $testSupply = collect($result['supplies'])->firstWhere('name', 'Test Detergent');
    expect($testSupply['is_low'])->toBeTrue()
        ->and($testSupply['unit_price'])->toBe('P15.00');
});

test('lookup booking tool finds booking by reference code', function () {
    $booking = Booking::factory()->create([
        'booking_code' => 'BKG-20260925-TEST',
        'status' => BookingStatus::WASHING,
        'service_type' => BookingServiceType::WASH_AND_DRY,
        'service_mode' => BookingServiceMode::DROP_OFF,
        'weight_kg' => 7.5,
        'total_amount' => 160.0,
    ]);

    $tool = new LookupBookingTool;
    $result = json_decode((string) $tool->handle(new ToolRequest(['booking_code' => 'BKG-20260925-TEST'])), true);

    expect($result)->toHaveKey('booking_code')
        ->and($result['booking_code'])->toBe('BKG-20260925-TEST')
        ->and($result['status'])->toBe(BookingStatus::WASHING->label());
});

test('lookup booking tool returns error when booking is not found', function () {
    $tool = new LookupBookingTool;
    $result = json_decode((string) $tool->handle(new ToolRequest(['booking_code' => 'NON-EXISTENT'])), true);

    expect($result)->toHaveKey('error');
});

test('rate limiting triggers 429 when burst limit of 5 requests per 10 seconds is exceeded', function () {
    $customer = User::factory()->customer()->create();
    $this->actingAs($customer);

    BubblesAssistantAgent::fake([
        'Response 1', 'Response 2', 'Response 3', 'Response 4', 'Response 5', 'Response 6',
    ]);

    for ($i = 0; $i < 5; $i++) {
        $response = $this->postJson('/api/v1/bubbles', ['message' => "Message {$i}"]);
        $response->assertOk();
    }

    $response = $this->postJson('/api/v1/bubbles', ['message' => 'Message 6']);
    $response->assertStatus(429);
});
