<?php

use App\Enums\BookingServiceType;
use App\Enums\BookingSlotStatus;
use App\Enums\BookingStatus;
use App\Enums\MachineStatus;
use App\Enums\Role;
use App\Models\Booking;
use App\Models\Machine;
use App\Models\User;
use Illuminate\Support\Carbon;

beforeEach(function () {
    $this->admin = User::factory()->create(['role' => Role::ADMIN]);
    $this->employee = User::factory()->create(['role' => Role::EMPLOYEE, 'name' => 'Maria Santos']);
    $this->customer = User::factory()->create(['role' => Role::CUSTOMER, 'name' => 'Sarah Jenkins']);

    $this->machine1 = Machine::factory()->create([
        'code' => 'M-01',
        'name' => 'Titan Washer-Dryer 1',
        'status' => MachineStatus::AVAILABLE,
        'capacity_kg' => 8.00,
    ]);

    $this->machine2 = Machine::factory()->create([
        'code' => 'M-02',
        'name' => 'Titan Washer-Dryer 2',
        'status' => MachineStatus::AVAILABLE,
        'capacity_kg' => 8.00,
    ]);
});

test('admin can render bookings dashboard with live machine slots and metrics', function () {
    $this->actingAs($this->admin)
        ->get(route('bookings.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('bookings/index')
            ->has('bookings.data')
            ->has('metrics')
            ->has('employees')
            ->has('machines')
        );
});

test('creates dropoff booking with available slot and morning same day pickup', function () {
    Carbon::setTestNow(Carbon::create(2026, 9, 3, 9, 30, 0)); // 9:30 AM Morning

    $response = $this->actingAs($this->admin)
        ->post(route('bookings.store'), [
            'customer_name' => 'Juan Dela Cruz',
            'customer_phone' => '+63 917 123 4567',
            'service_type' => BookingServiceType::WASH_AND_DRY_AND_FOLD->value,
            'weight_kg' => 8.00,
            'assigned_machine_id' => $this->machine1->id,
            'has_available_slot' => true,
        ]);

    $response->assertRedirect();

    $booking = Booking::latest('id')->first();
    expect($booking)->not->toBeNull()
        ->and($booking->customer_name)->toBe('Juan Dela Cruz')
        ->and((float) $booking->total_amount)->toBe(275.00)
        ->and($booking->slot_status)->toBe(BookingSlotStatus::SLOT_SECURED)
        ->and($booking->estimated_pickup_at->hour)->toBe(16) // 4:30 PM same day
        ->and($booking->estimated_pickup_at->minute)->toBe(30)
        ->and($booking->estimated_pickup_at->isSameDay(Carbon::now()))->toBeTrue();
});

test('creates dropoff booking with available slot and afternoon next day pickup', function () {
    Carbon::setTestNow(Carbon::create(2026, 9, 3, 14, 0, 0)); // 2:00 PM Afternoon

    $response = $this->actingAs($this->admin)
        ->post(route('bookings.store'), [
            'customer_name' => 'Elena Gomez',
            'service_type' => BookingServiceType::WASH_AND_DRY_AND_FOLD->value,
            'weight_kg' => 16.00, // 2 loads
            'has_available_slot' => true,
        ]);

    $response->assertRedirect();

    $booking = Booking::latest('id')->first();
    expect($booking)->not->toBeNull()
        ->and((float) $booking->total_amount)->toBe(550.00) // 2 loads * 275
        ->and($booking->loads_count)->toBe(2)
        ->and($booking->estimated_pickup_at->isTomorrow())->toBeTrue()
        ->and($booking->estimated_pickup_at->hour)->toBe(10) // 10:30 AM next day
        ->and($booking->estimated_pickup_at->minute)->toBe(30);
});

test('creates self service booking with immediate machine grab', function () {
    Carbon::setTestNow(Carbon::create(2026, 9, 3, 10, 0, 0));

    $response = $this->actingAs($this->admin)
        ->post(route('bookings.store'), [
            'customer_name' => 'Michael Reyes',
            'service_type' => BookingServiceType::WASH_AND_DRY->value,
            'weight_kg' => 7.50,
            'assigned_machine_id' => $this->machine2->id,
        ]);

    $response->assertRedirect();

    $booking = Booking::latest('id')->first();
    expect($booking)->not->toBeNull()
        ->and($booking->service_type)->toBe(BookingServiceType::WASH_AND_DRY)
        ->and((float) $booking->total_amount)->toBe(160.00)
        ->and($booking->status)->toBe(BookingStatus::IN_PROGRESS);

    // Verify machine was started for self-service
    $this->machine2->refresh();
    expect($this->machine2->status)->toBe(MachineStatus::RUNNING)
        ->and($this->machine2->current_customer_name)->toBe('Michael Reyes');
});

test('creates dropoff booking with wash and dry package and reserves machine without starting cycle immediately', function () {
    Carbon::setTestNow(Carbon::create(2026, 9, 3, 10, 0, 0));

    $response = $this->actingAs($this->admin)
        ->post(route('bookings.store'), [
            'customer_name' => 'Dropoff Wash & Dry Customer',
            'service_mode' => 'drop_off',
            'service_type' => BookingServiceType::WASH_AND_DRY->value,
            'weight_kg' => 8.00,
            'assigned_machine_id' => $this->machine1->id,
            'assigned_employee_id' => $this->employee->id,
            'has_available_slot' => true,
        ]);

    $response->assertRedirect();

    $booking = Booking::latest('id')->first();
    expect($booking)->not->toBeNull()
        ->and($booking->service_mode->value)->toBe('drop_off')
        ->and($booking->service_type)->toBe(BookingServiceType::WASH_AND_DRY)
        ->and((float) $booking->total_amount)->toBe(160.00)
        ->and($booking->status)->toBe(BookingStatus::ASSIGNED); // Assigned, NOT In Progress!

    // Verify machine is RESERVED, NOT RUNNING!
    $this->machine1->refresh();
    expect($this->machine1->status)->toBe(MachineStatus::RESERVED)
        ->and($this->machine1->current_customer_name)->toBe('Dropoff Wash & Dry Customer');
});

test('creates wash only and dry only bookings accurately', function () {
    $responseWash = $this->actingAs($this->admin)
        ->post(route('bookings.store'), [
            'customer_name' => 'Wash Customer',
            'service_type' => BookingServiceType::WASH->value,
            'weight_kg' => 8.00,
        ]);
    $responseWash->assertRedirect();

    $bookingWash = Booking::latest('id')->first();
    expect($bookingWash->service_type)->toBe(BookingServiceType::WASH)
        ->and((float) $bookingWash->total_amount)->toBe(80.00);

    $responseDry = $this->actingAs($this->admin)
        ->post(route('bookings.store'), [
            'customer_name' => 'Dry Customer',
            'service_type' => BookingServiceType::DRY->value,
            'weight_kg' => 8.00,
        ]);
    $responseDry->assertRedirect();

    $bookingDry = Booking::latest('id')->first();
    expect($bookingDry->service_type)->toBe(BookingServiceType::DRY)
        ->and((float) $bookingDry->total_amount)->toBe(80.00);
});

test('admin can assign employee and machine to pending booking', function () {
    $booking = Booking::factory()->create([
        'status' => BookingStatus::PENDING,
        'service_type' => BookingServiceType::WASH_AND_DRY_AND_FOLD,
        'assigned_employee_id' => null,
        'assigned_machine_id' => null,
    ]);

    $response = $this->actingAs($this->admin)
        ->put(route('bookings.assign', $booking), [
            'assigned_employee_id' => $this->employee->id,
            'assigned_machine_id' => $this->machine1->id,
        ]);

    $response->assertRedirect();

    $booking->refresh();
    expect($booking->assigned_employee_id)->toBe($this->employee->id)
        ->and($booking->assigned_machine_id)->toBe($this->machine1->id)
        ->and($booking->status)->toBe(BookingStatus::ASSIGNED);
});

test('can progress booking lifecycle to completed', function () {
    $booking = Booking::factory()->create([
        'status' => BookingStatus::IN_PROGRESS,
    ]);

    $response = $this->actingAs($this->admin)
        ->put(route('bookings.update-status', $booking), [
            'status' => BookingStatus::READY_FOR_PICKUP->value,
            'notes' => 'Folded in bag 5',
        ]);

    $response->assertRedirect();
    $booking->refresh();
    expect($booking->status)->toBe(BookingStatus::READY_FOR_PICKUP);

    $this->actingAs($this->admin)
        ->put(route('bookings.update-status', $booking), [
            'status' => BookingStatus::COMPLETED->value,
        ]);

    $booking->refresh();
    expect($booking->status)->toBe(BookingStatus::COMPLETED)
        ->and($booking->claimed_at)->not->toBeNull()
        ->and($booking->payment_status)->toBe('paid');
});

test('can filter bookings by status and search query', function () {
    Booking::factory()->create([
        'booking_code' => 'BKG-20260903-SEARCHTEST',
        'customer_name' => 'UniqueCustomerName123',
        'status' => BookingStatus::PENDING,
    ]);

    $this->actingAs($this->admin)
        ->get(route('bookings.index', ['search' => 'UniqueCustomerName123']))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('bookings/index')
            ->has('bookings.data', 1)
            ->where('bookings.data.0.customer_name', 'UniqueCustomerName123')
        );
});
