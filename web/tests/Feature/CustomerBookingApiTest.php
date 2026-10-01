<?php

use App\Enums\BookingServiceType;
use App\Enums\BookingStatus;
use App\Enums\MachineStatus;
use App\Enums\Role;
use App\Models\Booking;
use App\Models\Machine;
use App\Models\Supply;
use App\Models\User;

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

test('customer can create a drop-off booking with valid pricing', function () {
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
        ->assertJsonPath('data.total_amount', 160);

    $this->assertDatabaseHas('bookings', [
        'customer_id' => $this->customer->id,
        'status' => BookingStatus::PENDING->value,
        'total_amount' => 160.00,
    ]);
});

test('customer can create a booking with preferred machine bay and reserves machine', function () {
    $response = $this->actingAs($this->customer)
        ->postJson('/api/v1/customer/bookings', [
            'service_type' => BookingServiceType::WASH_AND_DRY->value,
            'service_mode' => 'drop_off',
            'weight_kg' => 8.00,
            'assigned_machine_id' => $this->machine->id,
            'payment_method' => 'cash',
        ]);

    $response->assertCreated()
        ->assertJsonPath('data.assigned_machine.id', $this->machine->id)
        ->assertJsonPath('data.assigned_machine.code', 'W-01');

    $this->machine->refresh();
    expect($this->machine->status)->toBe(MachineStatus::RESERVED);
});

test('customer can create booking with add-on supplies and stocks are decremented', function () {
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
        ->assertJsonPath('data.total_amount', 120) // 80 wash + (2 * 20)
        ->assertJsonPath('data.supplies_total', 40);

    $detergent->refresh();
    expect($detergent->stock)->toBe(8);
});

test('customer cannot create booking if requested supply exceeds available stock', function () {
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

    $response->assertUnprocessable()
        ->assertJsonValidationErrors('items');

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

test('customer can cancel their own pending booking and items are restocked', function () {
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
    expect($detergent->stock)->toBe(7);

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
