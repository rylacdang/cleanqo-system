<?php

use App\Enums\BookingServiceType;
use App\Enums\BookingSlotStatus;
use App\Enums\BookingStatus;
use App\Enums\MachineStatus;
use App\Enums\Role;
use App\Models\Booking;
use App\Models\Machine;
use App\Models\Supply;
use App\Models\User;
use App\Models\UserProfile;
use App\Services\Booking\BookingIntakeService;
use App\Services\Booking\BookingService;

beforeEach(function () {
    $this->customer = User::factory()->create(['role' => Role::CUSTOMER, 'name' => 'Alice Guo']);
    $this->otherCustomer = User::factory()->create(['role' => Role::CUSTOMER, 'name' => 'Bob Lee']);
    $this->staff = User::factory()->create(['role' => Role::STAFF, 'name' => 'Staff Dan']);

    $this->machine = Machine::factory()->washer(1)->create([
        'code' => 'W-01',
        'name' => 'Bay 1 - Washer',
        'status' => MachineStatus::AVAILABLE,
        'capacity_kg' => 8.00,
    ]);
});

test('booking detail includes the assigned staff phone or null', function (?string $phone) {
    if ($phone !== null) {
        UserProfile::factory()->for($this->staff)->create(['phone' => $phone]);
    }
    $booking = Booking::factory()->create([
        'customer_id' => $this->customer->id,
        'assigned_staff_id' => $this->staff->id,
    ]);

    $this->actingAs($this->customer)->getJson("/api/v1/customer/bookings/{$booking->id}")
        ->assertOk()
        ->assertJsonPath('data.assigned_staff.id', $this->staff->id)
        ->assertJsonPath('data.assigned_staff.phone', $phone);
})->with(['saved phone' => ['09123456789'], 'missing phone' => [null]]);

test('customer can list only their own bookings', function () {
    // Booking belonging to this customer
    Booking::factory()->create([
        'customer_id' => $this->customer->id,
        'customer_name' => $this->customer->name,
        'status' => BookingStatus::PENDING,
    ]);

    // Booking belonging to another customer
    Booking::factory()->create([
        'customer_id' => $this->otherCustomer->id,
        'customer_name' => $this->otherCustomer->name,
        'status' => BookingStatus::PENDING,
    ]);

    $response = $this->actingAs($this->customer)
        ->getJson('/api/v1/customer/bookings');

    $response->assertOk()
        ->assertJsonPath('data.total', 1)
        ->assertJsonPath('data.data.0.customer_name', 'Alice Guo');
});

test('customer creates a request with a rate and pending final pricing', function () {
    $response = $this->actingAs($this->customer)
        ->postJson('/api/v1/customer/bookings', [
            'service_type' => BookingServiceType::WASH_AND_DRY->value,
            'weight_kg' => 8.00,
            'payment_method' => 'cash',
            'special_notes' => 'Separate darks and whites please',
        ]);

    $response->assertCreated()
        ->assertJsonPath('data.customer_id', $this->customer->id)
        ->assertJsonPath('data.service_type', BookingServiceType::WASH_AND_DRY->value)
        ->assertJsonPath('data.status', BookingStatus::PENDING->value)
        ->assertJsonPath('data.assigned_staff', null)
        ->assertJsonPath('data.total_amount', null);

    $this->assertDatabaseHas('bookings', [
        'customer_id' => $this->customer->id,
        'status' => BookingStatus::PENDING->value,
        'total_amount' => null,
    ]);
});

test('customer bookings use the profile phone unless another contact is provided', function (?string $phone, string $expectedPhone) {
    UserProfile::factory()->for($this->customer)->create(['phone' => '09123456789']);

    $this->actingAs($this->customer)->postJson('/api/v1/customer/bookings', [
        'service_type' => BookingServiceType::WASH_AND_DRY->value,
        'weight_kg' => 8.00,
        'customer_phone' => $phone,
    ])->assertCreated()->assertJsonPath('data.customer_phone', $expectedPhone);

    $this->assertDatabaseHas('bookings', ['customer_id' => $this->customer->id, 'customer_phone' => $expectedPhone]);
})->with([
    'profile fallback' => [null, '09123456789'],
    'explicit contact' => ['09987654321', '09987654321'],
]);

test('customer machine preferences are ignored until intake', function () {
    $response = $this->actingAs($this->customer)
        ->postJson('/api/v1/customer/bookings', [
            'service_type' => BookingServiceType::WASH_AND_DRY->value,
            'service_mode' => 'drop_off',
            'weight_kg' => 8.00,
            'assigned_machine_id' => $this->machine->id,
            'payment_method' => 'cash',
        ]);

    $response->assertCreated()
        ->assertJsonPath('data.assigned_machine', null);

    $this->machine->refresh();
    expect($this->machine->status)->toBe(MachineStatus::AVAILABLE);
});

test('customer requests add-ons without consuming stock', function () {
    $detergent = Supply::factory()->create([
        'name' => 'Breeze Scoop',
        'stock' => 10,
        'unit_price' => 20.00,
    ]);

    $response = $this->actingAs($this->customer)
        ->postJson('/api/v1/customer/bookings', [
            'service_type' => BookingServiceType::WASH->value,
            'weight_kg' => 8.00,
            'items' => [
                ['supply_id' => $detergent->id, 'quantity' => 2],
            ],
        ]);

    $response->assertCreated()
        ->assertJsonPath('data.total_amount', null)
        ->assertJsonPath('data.supplies_total', 40);

    $detergent->refresh();
    expect($detergent->stock)->toBe(10);
});

test('customer can request add-ons whose availability staff will resolve', function () {
    $limitedSupply = Supply::factory()->create([
        'name' => 'Rare Softener',
        'stock' => 1,
        'unit_price' => 25.00,
    ]);

    $response = $this->actingAs($this->customer)
        ->postJson('/api/v1/customer/bookings', [
            'service_type' => BookingServiceType::WASH->value,
            'weight_kg' => 8.00,
            'items' => [
                ['supply_id' => $limitedSupply->id, 'quantity' => 5],
            ],
        ]);

    $response->assertCreated()->assertJsonPath('data.total_amount', null);

    $limitedSupply->refresh();
    expect($limitedSupply->stock)->toBe(1);
});

test('customer can view their own booking details', function () {
    $booking = Booking::factory()->create([
        'customer_id' => $this->customer->id,
        'status' => BookingStatus::PENDING,
    ]);

    $response = $this->actingAs($this->customer)
        ->getJson("/api/v1/customer/bookings/{$booking->id}");

    $response->assertOk()
        ->assertJsonPath('data.id', $booking->id);
});

test('customer cannot view another customers booking', function () {
    $otherBooking = Booking::factory()->create([
        'customer_id' => $this->otherCustomer->id,
        'status' => BookingStatus::PENDING,
    ]);

    $response = $this->actingAs($this->customer)
        ->getJson("/api/v1/customer/bookings/{$otherBooking->id}");

    $response->assertForbidden();
});

test('customer can cancel their own pending request without changing stock', function () {
    $this->machine->update(['status' => MachineStatus::MAINTENANCE]);

    $detergent = Supply::factory()->create([
        'name' => 'Ariel Scoop',
        'stock' => 10,
        'unit_price' => 20.00,
    ]);

    // First create the booking with supplies
    $createResponse = $this->actingAs($this->customer)
        ->postJson('/api/v1/customer/bookings', [
            'service_type' => BookingServiceType::WASH->value,
            'weight_kg' => 8.00,
            'items' => [
                ['supply_id' => $detergent->id, 'quantity' => 3],
            ],
        ]);

    $bookingId = $createResponse->json('data.id');
    $detergent->refresh();
    expect($detergent->stock)->toBe(10);

    // Cancel the pending booking
    $cancelResponse = $this->actingAs($this->customer)
        ->postJson("/api/v1/customer/bookings/{$bookingId}/cancel");

    $cancelResponse->assertOk()
        ->assertJsonPath('data.status', BookingStatus::CANCELLED->value);

    // Stock should be returned to original 10
    $detergent->refresh();
    expect($detergent->stock)->toBe(10);
});

test('customer can retrieve in-stock supplies for add-on selection', function () {
    Supply::factory()->create(['name' => 'Available Detergent', 'stock' => 15]);
    Supply::factory()->create(['name' => 'Empty Detergent', 'stock' => 0]);

    $response = $this->actingAs($this->customer)
        ->getJson('/api/v1/supplies');

    $response->assertOk();
    $names = collect($response->json('data'))->pluck('name');
    expect($names)->toContain('Available Detergent')
        ->and($names)->not->toContain('Empty Detergent');
});

test('customer can retrieve machine list from machines endpoint', function () {
    $response = $this->actingAs($this->customer)
        ->getJson('/api/v1/machines');

    $response->assertOk()
        ->assertJsonStructure([
            'data' => [
                'machines' => [
                    '*' => ['id', 'code', 'name', 'status', 'capacity_kg'],
                ],
            ],
        ]);
});

test('customer can start self-service cycle on assigned machine', function () {
    $booking = Booking::factory()->create([
        'customer_id' => $this->customer->id,
        'customer_name' => $this->customer->name,
        'service_mode' => 'self_service',
        'service_type' => BookingServiceType::WASH->value,
        'status' => BookingStatus::ASSIGNED,
        'assigned_machine_id' => $this->machine->id,
    ]);

    $response = $this->actingAs($this->customer)
        ->patchJson("/api/v1/customer/bookings/{$booking->id}/status", [
            'status' => BookingStatus::IN_PROGRESS->value,
            'notes' => 'Customer started washer.',
        ]);

    $response->assertOk()
        ->assertJsonPath('data.status', BookingStatus::IN_PROGRESS->value);

    $this->machine->refresh();
    expect($this->machine->status)->toBe(MachineStatus::RUNNING);
});

test('customer can complete self-service session when awaiting unload and machine is released', function () {
    $this->machine->update([
        'status' => MachineStatus::COMPLETED,
        'current_order_reference' => 'BK-TEST-1',
    ]);

    $booking = Booking::factory()->create([
        'booking_code' => 'BK-TEST-1',
        'customer_id' => $this->customer->id,
        'customer_name' => $this->customer->name,
        'service_mode' => 'self_service',
        'status' => BookingStatus::READY_FOR_PICKUP,
        'assigned_machine_id' => $this->machine->id,
    ]);

    $response = $this->actingAs($this->customer)
        ->patchJson("/api/v1/customer/bookings/{$booking->id}/status", [
            'status' => BookingStatus::COMPLETED->value,
            'notes' => 'Customer unloaded machine.',
        ]);

    $response->assertOk()
        ->assertJsonPath('data.status', BookingStatus::COMPLETED->value);

    $this->machine->refresh();
    expect($this->machine->status)->toBe(MachineStatus::AVAILABLE);
});

test('customer cannot update status on drop-off bookings', function () {
    $dropOffBooking = Booking::factory()->create([
        'customer_id' => $this->customer->id,
        'customer_name' => $this->customer->name,
        'service_mode' => 'drop_off',
        'status' => BookingStatus::ASSIGNED,
        'assigned_machine_id' => $this->machine->id,
    ]);

    $response = $this->actingAs($this->customer)
        ->patchJson("/api/v1/customer/bookings/{$dropOffBooking->id}/status", [
            'status' => BookingStatus::IN_PROGRESS->value,
        ]);

    $response->assertForbidden();
});

test('customer cannot update another customer self-service booking', function () {
    $otherBooking = Booking::factory()->create([
        'customer_id' => $this->otherCustomer->id,
        'service_mode' => 'self_service',
        'status' => BookingStatus::ASSIGNED,
        'assigned_machine_id' => $this->machine->id,
    ]);

    $response = $this->actingAs($this->customer)
        ->patchJson("/api/v1/customer/bookings/{$otherBooking->id}/status", [
            'status' => BookingStatus::IN_PROGRESS->value,
        ]);

    $response->assertForbidden();
});

test('customer cannot cancel another customer booking', function () {
    $otherBooking = Booking::factory()->create([
        'customer_id' => $this->otherCustomer->id,
        'status' => BookingStatus::PENDING,
    ]);

    $response = $this->actingAs($this->customer)
        ->postJson("/api/v1/customer/bookings/{$otherBooking->id}/cancel");

    $response->assertForbidden();
});

test('customer cannot cancel non-pending booking', function () {
    $inProgressBooking = Booking::factory()->create([
        'customer_id' => $this->customer->id,
        'status' => BookingStatus::IN_PROGRESS,
    ]);

    $response = $this->actingAs($this->customer)
        ->postJson("/api/v1/customer/bookings/{$inProgressBooking->id}/cancel");

    $response->assertUnprocessable();
});

test('customer self-service wash dry fold starts each stage explicitly', function () {
    $dryer = Machine::factory()->dryer(2)->available()->create();
    $washerCycles = $this->machine->total_cycles_count;
    $dryerCycles = $dryer->total_cycles_count;

    $response = $this->actingAs($this->customer)->postJson('/api/v1/customer/bookings', [
        'service_type' => BookingServiceType::WASH_AND_DRY_AND_FOLD->value,
        'service_mode' => 'self_service',
        'weight_kg' => 8,
        'assigned_washer_id' => $this->machine->id,
        'assigned_dryer_id' => $dryer->id,
    ]);

    $response->assertCreated()
        ->assertJsonPath('data.status', BookingStatus::PENDING->value)
        ->assertJsonPath('data.intake_status', 'awaiting_intake');

    app(BookingIntakeService::class)->confirm(Booking::findOrFail($response->json('data.id')), ['weight_kg' => 8, 'loads_count' => 1], $this->staff->id);

    expect($this->machine->refresh()->status)->toBe(MachineStatus::RESERVED)
        ->and($this->machine->total_cycles_count)->toBe($washerCycles)
        ->and($dryer->refresh()->status)->toBe(MachineStatus::RESERVED)
        ->and($dryer->total_cycles_count)->toBe($dryerCycles);

    $bookingId = $response->json('data.id');
    foreach ([
        [BookingStatus::WASHING, MachineStatus::RUNNING, MachineStatus::RESERVED],
        [BookingStatus::DRYING, MachineStatus::AVAILABLE, MachineStatus::RUNNING],
        [BookingStatus::FOLDING, MachineStatus::AVAILABLE, MachineStatus::AVAILABLE],
        [BookingStatus::READY_FOR_PICKUP, MachineStatus::AVAILABLE, MachineStatus::AVAILABLE],
        [BookingStatus::COMPLETED, MachineStatus::AVAILABLE, MachineStatus::AVAILABLE],
    ] as [$status, $washerStatus, $dryerStatus]) {
        $this->patchJson("/api/v1/customer/bookings/{$bookingId}/status", ['status' => $status->value])
            ->assertOk()
            ->assertJsonPath('data.status', $status->value);

        expect($this->machine->refresh()->status)->toBe($washerStatus)
            ->and($dryer->refresh()->status)->toBe($dryerStatus);
    }

    expect($this->machine->total_cycles_count)->toBe($washerCycles + 1)
        ->and($dryer->total_cycles_count)->toBe($dryerCycles + 1)
        ->and(Booking::findOrFail($bookingId)->statusHistory()->count())->toBe(7);
});

test('customer self-service bookings reserve machines until the customer starts', function (BookingServiceType $type, BookingStatus $firstStage) {
    $dryer = Machine::factory()->dryer(2)->available()->create();

    $response = $this->actingAs($this->customer)->postJson('/api/v1/customer/bookings', [
        'service_type' => $type->value,
        'service_mode' => 'self_service',
        'weight_kg' => 8,
    ]);

    $response->assertCreated()->assertJsonPath('data.status', BookingStatus::PENDING->value);
    app(BookingIntakeService::class)->confirm(Booking::findOrFail($response->json('data.id')), ['weight_kg' => 8, 'loads_count' => 1], $this->staff->id);
    $machine = $type === BookingServiceType::DRY ? $dryer : $this->machine;
    expect($machine->refresh()->status)->toBe(MachineStatus::RESERVED);

    $bookingId = $response->json('data.id');
    $this->patchJson("/api/v1/customer/bookings/{$bookingId}/status", ['status' => $firstStage->value])
        ->assertOk()->assertJsonPath('data.status', $firstStage->value);

    expect($machine->refresh()->status)->toBe(MachineStatus::RUNNING);
})->with([
    'wash only' => [BookingServiceType::WASH, BookingStatus::WASHING],
    'dry only' => [BookingServiceType::DRY, BookingStatus::DRYING],
    'wash and dry' => [BookingServiceType::WASH_AND_DRY, BookingStatus::WASHING],
]);

test('customer cannot skip self-service wash dry fold stages', function (BookingStatus $current, BookingStatus $next) {
    $dryer = Machine::factory()->dryer(2)->available()->create();
    $booking = Booking::factory()->create([
        'customer_id' => $this->customer->id,
        'service_mode' => 'self_service',
        'service_type' => BookingServiceType::WASH_AND_DRY_AND_FOLD,
        'status' => $current,
        'assigned_machine_id' => $this->machine->id,
        'assigned_washer_id' => $this->machine->id,
        'assigned_dryer_id' => $dryer->id,
    ]);

    $this->actingAs($this->customer)
        ->patchJson("/api/v1/customer/bookings/{$booking->id}/status", ['status' => $next->value])
        ->assertUnprocessable();

    expect($booking->refresh()->status)->toBe($current)
        ->and($booking->statusHistory()->count())->toBe(0)
        ->and($this->machine->refresh()->status)->toBe(MachineStatus::AVAILABLE)
        ->and($dryer->refresh()->status)->toBe(MachineStatus::AVAILABLE);
})->with([
    'pending to drying' => [BookingStatus::PENDING, BookingStatus::DRYING],
    'pending to folding' => [BookingStatus::PENDING, BookingStatus::FOLDING],
    'washing to folding' => [BookingStatus::WASHING, BookingStatus::FOLDING],
    'legacy in progress to folding' => [BookingStatus::IN_PROGRESS, BookingStatus::FOLDING],
    'washing to ready' => [BookingStatus::WASHING, BookingStatus::READY_FOR_PICKUP],
    'washing to completed' => [BookingStatus::WASHING, BookingStatus::COMPLETED],
    'drying to ready' => [BookingStatus::DRYING, BookingStatus::READY_FOR_PICKUP],
    'drying to completed' => [BookingStatus::DRYING, BookingStatus::COMPLETED],
    'folding to completed' => [BookingStatus::FOLDING, BookingStatus::COMPLETED],
]);

test('customer can wash while dryer is queued but cannot start an unassigned dryer', function () {
    $response = $this->actingAs($this->customer)->postJson('/api/v1/customer/bookings', [
        'service_type' => BookingServiceType::WASH_AND_DRY_AND_FOLD->value,
        'service_mode' => 'self_service',
        'weight_kg' => 8,
    ]);

    $response->assertCreated()->assertJsonPath('data.slot_status', BookingSlotStatus::QUEUED_WAITING->value);
    $bookingId = $response->json('data.id');
    app(BookingIntakeService::class)->confirm(Booking::findOrFail($bookingId), ['weight_kg' => 8, 'loads_count' => 1], $this->staff->id);
    $this->patchJson("/api/v1/customer/bookings/{$bookingId}/status", ['status' => BookingStatus::WASHING->value])
        ->assertOk()->assertJsonPath('data.status', BookingStatus::WASHING->value);

    $dryer = Machine::factory()->dryer(2)->available()->create();
    $this->patchJson("/api/v1/customer/bookings/{$bookingId}/status", ['status' => BookingStatus::DRYING->value])
        ->assertUnprocessable();

    expect(Booking::findOrFail($bookingId)->status)->toBe(BookingStatus::WASHING)
        ->and($this->machine->refresh()->status)->toBe(MachineStatus::RUNNING)
        ->and($dryer->refresh()->status)->toBe(MachineStatus::AVAILABLE);

    app(BookingService::class)->assignQueuedMachines(Booking::findOrFail($bookingId));
    $this->patchJson("/api/v1/customer/bookings/{$bookingId}/status", ['status' => BookingStatus::DRYING->value])
        ->assertOk()->assertJsonPath('data.status', BookingStatus::DRYING->value);
    expect($dryer->refresh()->status)->toBe(MachineStatus::RUNNING);
});

test('customer cannot start washing without an assigned washer even when one is available', function () {
    $dryer = Machine::factory()->dryer(2)->available()->create();
    $booking = Booking::factory()->create([
        'customer_id' => $this->customer->id,
        'service_mode' => 'self_service',
        'service_type' => BookingServiceType::WASH_AND_DRY_AND_FOLD,
        'status' => BookingStatus::PENDING,
        'slot_status' => BookingSlotStatus::QUEUED_WAITING,
        'assigned_machine_id' => $dryer->id,
        'assigned_washer_id' => null,
        'assigned_dryer_id' => $dryer->id,
    ]);

    $this->actingAs($this->customer)
        ->patchJson("/api/v1/customer/bookings/{$booking->id}/status", ['status' => BookingStatus::WASHING->value])
        ->assertUnprocessable();

    expect($booking->refresh()->status)->toBe(BookingStatus::PENDING)
        ->and($booking->assigned_washer_id)->toBeNull()
        ->and($booking->statusHistory()->count())->toBe(0)
        ->and($this->machine->refresh()->status)->toBe(MachineStatus::AVAILABLE);
});
