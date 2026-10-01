<?php

use App\Ai\Agents\BubblesAssistantAgent;
use App\Ai\Tools\CreateBookingTool;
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
use App\Models\UserProfile;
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

    // Message too long (> 1000 characters)
    $response = $this->postJson('/api/v1/bubbles', [
        'message' => str_repeat('a', 1001),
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

test('get machine status tool separates available machines from completed ones needing unloading', function () {
    Machine::factory()->washer(1)->available()->create(['code' => 'W-01']);
    Machine::factory()->washer(5)->completed()->create(['code' => 'W-05']);
    Machine::factory()->dryer(2)->running()->create(['code' => 'D-02']);

    $tool = new GetMachineStatusTool;
    $result = json_decode((string) $tool->handle(new ToolRequest([])), true);

    expect($result)->toHaveKeys(['summary', 'available_machines', 'needs_unloading', 'in_use', 'machines'])
        ->and($result['summary']['available'])->toBe(1)
        ->and($result['summary']['needs_unloading'])->toBe(1)
        ->and(collect($result['available_machines'])->pluck('code')->all())->toBe(['W-01'])
        ->and(collect($result['needs_unloading'])->pluck('code')->all())->toBe(['W-05'])
        ->and(collect($result['available_machines'])->pluck('code')->all())->not->toContain('W-05');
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

test('lookup booking tool uses profile phone and retains the historical contact fallback', function (bool $hasProfile, string $expectedPhone) {
    $customer = User::factory()->create();

    if ($hasProfile) {
        UserProfile::factory()->for($customer)->create(['phone' => '09123456789']);
    }

    $booking = Booking::factory()->for($customer, 'customer')->create(['customer_phone' => '09987654321']);
    $tool = new LookupBookingTool;

    $result = json_decode((string) $tool->handle(new ToolRequest(['booking_code' => $booking->booking_code])), true);

    expect($result['customer']['phone'])->toBe($expectedPhone);
})->with([
    'saved profile' => [true, '09123456789'],
    'historical contact' => [false, '09987654321'],
]);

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

test('agent tools list includes create booking tool for customer and staff', function () {
    $customer = User::factory()->customer()->create();
    $customerAgent = new BubblesAssistantAgent($customer);
    $customerToolClasses = array_map(fn ($t) => get_class($t), (array) $customerAgent->tools());

    expect($customerToolClasses)->toContain(CreateBookingTool::class)
        ->and($customerToolClasses)->toContain(GetServiceInfoTool::class)
        ->and($customerToolClasses)->toContain(GetMachineStatusTool::class)
        ->and($customerToolClasses)->toContain(GetCustomerBookingsTool::class);

    $staff = User::factory()->staff()->create();
    $staffAgent = new BubblesAssistantAgent($staff);
    $staffToolClasses = array_map(fn ($t) => get_class($t), (array) $staffAgent->tools());

    expect($staffToolClasses)->toContain(CreateBookingTool::class)
        ->and($staffToolClasses)->toContain(LookupBookingTool::class)
        ->and($staffToolClasses)->toContain(GetSupplyLevelsTool::class);
});

test('create booking tool creates booking for authenticated customer', function () {
    $customer = User::factory()->customer()->create([
        'name' => 'John Customer',
    ]);

    $tool = new CreateBookingTool($customer);
    $result = json_decode((string) $tool->handle(new ToolRequest([
        'service_type' => 'wash_and_dry',
        'weight_kg' => 7.5,
        'payment_method' => 'cash',
        'special_notes' => 'Handle with care',
    ])), true);

    expect($result)->toHaveKey('success', true)
        ->and($result)->toHaveKey('booking_code')
        ->and($result['customer_name'])->toBe('John Customer')
        ->and($result['service_type'])->toBe('Wash & Dry')
        ->and($result['weight_kg'])->toEqual(7.5)
        ->and($result['loads_count'])->toBe(1)
        ->and($result['total_amount'])->toBe('P160.00')
        ->and($result['payment_method'])->toBe('Cash')
        ->and($result['payment_status'])->toBe('Unpaid');

    $this->assertDatabaseHas('bookings', [
        'booking_code' => $result['booking_code'],
        'customer_id' => $customer->id,
        'service_type' => BookingServiceType::WASH_AND_DRY->value,
    ]);
});

test('create booking tool enforces customer identity and cannot spoof customer id', function () {
    $customer = User::factory()->customer()->create();
    $otherCustomer = User::factory()->customer()->create();

    $tool = new CreateBookingTool($customer);
    $result = json_decode((string) $tool->handle(new ToolRequest([
        'service_type' => 'wash',
        'customer_id' => $otherCustomer->id, // Attempt to spoof
        'payment_status' => 'paid',          // Attempt to mark paid
    ])), true);

    expect($result)->toHaveKey('success', true);

    $this->assertDatabaseHas('bookings', [
        'booking_code' => $result['booking_code'],
        'customer_id' => $customer->id, // Bound to authenticated customer
        'payment_status' => 'unpaid',
        'assigned_staff_id' => null,
    ]);
});

test('create booking tool creates walk in booking for staff member with assigned staff id', function () {
    $staff = User::factory()->staff()->create([
        'name' => 'Staff Member Alice',
    ]);

    $tool = new CreateBookingTool($staff);
    $result = json_decode((string) $tool->handle(new ToolRequest([
        'service_type' => 'wash_and_dry_and_fold',
        'customer_name' => 'Walk-in Maria Santos',
        'customer_phone' => '09171234567',
        'weight_kg' => 12.0,
        'payment_method' => 'cash',
        'payment_status' => 'paid',
    ])), true);

    expect($result)->toHaveKey('success', true)
        ->and($result['customer_name'])->toBe('Walk-in Maria Santos')
        ->and($result['customer_phone'])->toBe('09171234567')
        ->and($result['loads_count'])->toBe(2)
        ->and($result['total_amount'])->toBe('P550.00') // 2 * 275
        ->and($result['payment_status'])->toBe('Paid');

    $this->assertDatabaseHas('bookings', [
        'booking_code' => $result['booking_code'],
        'customer_name' => 'Walk-in Maria Santos',
        'assigned_staff_id' => $staff->id,
        'loads_count' => 2,
        'payment_status' => 'paid',
    ]);
});

test('create booking tool validates invalid service type', function () {
    $customer = User::factory()->customer()->create();
    $tool = new CreateBookingTool($customer);

    $result = json_decode((string) $tool->handle(new ToolRequest([
        'service_type' => 'invalid_service_type',
    ])), true);

    expect($result)->toHaveKey('success', false)
        ->and($result['error'])->toContain('Invalid service_type');
});

test('create booking tool deducts supply stock and attaches add on items', function () {
    $customer = User::factory()->customer()->create();

    $supply = Supply::factory()->create([
        'name' => 'Liquid Detergent Pods',
        'category' => SupplyCategory::DETERGENT,
        'stock' => 10,
        'unit_price' => 20.00,
    ]);

    $tool = new CreateBookingTool($customer);
    $result = json_decode((string) $tool->handle(new ToolRequest([
        'service_type' => 'wash',
        'weight_kg' => 8.0,
        'items' => [
            ['supply_id' => $supply->id, 'quantity' => 2],
        ],
    ])), true);

    expect($result)->toHaveKey('success', true)
        ->and($result['total_amount'])->toBe('P120.00') // 80 wash + 2*20 supply
        ->and($result['items'])->toHaveCount(1)
        ->and($result['items'][0]['name'])->toBe('Liquid Detergent Pods')
        ->and($result['items'][0]['quantity'])->toBe(2);

    expect($supply->fresh()->stock)->toBe(8);
});

test('create booking tool returns validation error when stock is insufficient', function () {
    $customer = User::factory()->customer()->create();

    $supply = Supply::factory()->create([
        'name' => 'Limited Bleach',
        'category' => SupplyCategory::BLEACH,
        'stock' => 1,
        'unit_price' => 25.00,
    ]);

    $tool = new CreateBookingTool($customer);
    $result = json_decode((string) $tool->handle(new ToolRequest([
        'service_type' => 'wash',
        'items' => [
            ['supply_id' => $supply->id, 'quantity' => 5],
        ],
    ])), true);

    expect($result)->toHaveKey('success', false)
        ->and($result['error'])->toContain('Insufficient stock');
});

test('create booking tool auto-assigns available washer and dryer when not provided', function () {
    $washer = Machine::factory()->washer()->available()->create([
        'code' => 'W1',
        'stack_bay' => 1,
    ]);
    $dryer = Machine::factory()->dryer()->available()->create([
        'code' => 'D1',
        'stack_bay' => 1,
    ]);

    $customer = User::factory()->customer()->create();
    $tool = new CreateBookingTool($customer);

    $result = json_decode((string) $tool->handle(new ToolRequest([
        'service_type' => 'wash_and_dry',
        'weight_kg' => 8.0,
    ])), true);

    expect($result)->toHaveKey('success', true)
        ->and($result['washer'])->toBe('W1')
        ->and($result['dryer'])->toBe('D1')
        ->and($result['bay'])->toBe('Bay 1');

    $this->assertDatabaseHas('bookings', [
        'booking_code' => $result['booking_code'],
        'assigned_washer_id' => $washer->id,
        'assigned_dryer_id' => $dryer->id,
    ]);

    expect($washer->fresh()->status)->toBe(MachineStatus::RESERVED)
        ->and($dryer->fresh()->status)->toBe(MachineStatus::RESERVED)
        ->and($result['service_mode'])->toBe('Drop-off (Full Service)');
});

test('staff intake booking is immediately assigned without needing to claim', function () {
    $staff = User::factory()->staff()->create([
        'name' => 'Intake Staffer Bob',
    ]);

    $washer = Machine::factory()->washer()->available()->create([
        'code' => 'W2',
        'stack_bay' => 2,
    ]);

    $tool = new CreateBookingTool($staff);
    $result = json_decode((string) $tool->handle(new ToolRequest([
        'service_type' => 'wash',
        'customer_name' => 'Walk-in Customer Jane',
        'customer_phone' => '09181234567',
        'weight_kg' => 8.0,
    ])), true);

    expect($result)->toHaveKey('success', true)
        ->and($result['status_value'])->toBe(BookingStatus::ASSIGNED->value)
        ->and($result['assigned_staff'])->toBe('Intake Staffer Bob');

    $booking = Booking::where('booking_code', $result['booking_code'])->firstOrFail();

    expect($booking->status)->toBe(BookingStatus::ASSIGNED)
        ->and($booking->assigned_staff_id)->toBe($staff->id)
        ->and($booking->accepted_at)->not->toBeNull();
});

test('create booking tool saves customer phone and name properly when provided', function () {
    $customer = User::factory()->customer()->create([
        'name' => 'Default Account Name',
    ]);

    $tool = new CreateBookingTool($customer);
    $result = json_decode((string) $tool->handle(new ToolRequest([
        'service_type' => 'wash_and_dry',
        'customer_name' => 'John Doe',
        'customer_phone' => '09123456789',
        'weight_kg' => 8.0,
    ])), true);

    expect($result)->toHaveKey('success', true)
        ->and($result['customer_name'])->toBe('John Doe')
        ->and($result['customer_phone'])->toBe('09123456789');

    $this->assertDatabaseHas('bookings', [
        'booking_code' => $result['booking_code'],
        'customer_name' => 'John Doe',
        'customer_phone' => '09123456789',
    ]);
});

test('create booking tool supports phone aliases like phone or phone_number', function () {
    $staff = User::factory()->staff()->create();
    $tool = new CreateBookingTool($staff);

    $result = json_decode((string) $tool->handle(new ToolRequest([
        'service_type' => 'wash_and_dry_and_fold',
        'name' => 'John Doe',
        'phone' => '09123456789',
        'weight_kg' => 8.0,
    ])), true);

    expect($result)->toHaveKey('success', true)
        ->and($result['customer_name'])->toBe('John Doe')
        ->and($result['customer_phone'])->toBe('09123456789');

    $this->assertDatabaseHas('bookings', [
        'booking_code' => $result['booking_code'],
        'customer_name' => 'John Doe',
        'customer_phone' => '09123456789',
    ]);
});
