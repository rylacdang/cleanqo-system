<?php

use App\Enums\BookingServiceMode;
use App\Enums\BookingServiceType;
use App\Enums\BookingSlotStatus;
use App\Enums\BookingStatus;
use App\Enums\MachineStatus;
use App\Events\BookingStatusUpdated;
use App\Events\CustomerBookingStatusUpdated;
use App\Models\Booking;
use App\Models\Machine;
use App\Models\User;
use App\Services\Booking\MachineCycleManager;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Queue;

test('staff can open a completed booking by ticket code', function () {
    $staff = User::factory()->staff()->create();
    $booking = Booking::factory()->create([
        'assigned_staff_id' => $staff->id,
        'status' => BookingStatus::COMPLETED,
    ]);

    $this->actingAs($staff)->getJson("/api/v1/staff/bookings/code/{$booking->booking_code}")
        ->assertOk()
        ->assertJsonPath('data.id', $booking->id)
        ->assertJsonPath('data.booking_code', $booking->booking_code);
});

test('staff cannot open another staff members booking by ticket code', function () {
    $staff = User::factory()->staff()->create();
    $otherStaff = User::factory()->staff()->create();
    $booking = Booking::factory()->create(['assigned_staff_id' => $otherStaff->id]);

    $this->actingAs($staff)->getJson("/api/v1/staff/bookings/code/{$booking->booking_code}")
        ->assertForbidden();
});

test('customers cannot use the staff booking code lookup', function () {
    $customer = User::factory()->customer()->create();
    $booking = Booking::factory()->create(['customer_id' => $customer->id]);

    $this->actingAs($customer)->getJson("/api/v1/staff/bookings/code/{$booking->booking_code}")
        ->assertForbidden();
});

test('booking code lookup requires authentication', function () {
    $this->getJson('/api/v1/staff/bookings/code/BKG-20261005-1001')
        ->assertUnauthorized();
});

test('staff booking code lookup returns 404 for an unknown ticket', function () {
    $staff = User::factory()->staff()->create();

    $this->actingAs($staff)->getJson('/api/v1/staff/bookings/code/BKG-20261005-MISSING')
        ->assertNotFound();
});

test('staff list groups active drop offs before self service across pages and includes loyalty points', function () {
    $staff = User::factory()->staff()->create();
    $customer = User::factory()->customer()->create(['loyalty_points' => 30]);
    $dropOff = Booking::factory()->create([
        'customer_id' => $customer->id,
        'service_mode' => BookingServiceMode::DROP_OFF,
        'status' => BookingStatus::ASSIGNED,
    ]);
    $selfService = Booking::factory()->create([
        'service_mode' => BookingServiceMode::SELF_SERVICE,
        'status' => BookingStatus::ASSIGNED,
    ]);
    $completed = Booking::factory()->create([
        'customer_id' => $customer->id,
        'service_mode' => BookingServiceMode::DROP_OFF,
        'status' => BookingStatus::COMPLETED,
    ]);

    $this->actingAs($staff)->getJson('/api/v1/staff/bookings?per_page=1')
        ->assertOk()
        ->assertJsonPath('data.data.0.id', $dropOff->id)
        ->assertJsonPath('data.data.0.customer_loyalty_points', 30);

    $this->getJson('/api/v1/staff/bookings?per_page=1&page=2')
        ->assertOk()
        ->assertJsonPath('data.data.0.id', $selfService->id)
        ->assertJsonPath('data.data.0.customer_loyalty_points', null);

    $this->getJson('/api/v1/staff/bookings?per_page=1&page=3')
        ->assertOk()
        ->assertJsonPath('data.data.0.id', $completed->id)
        ->assertJsonPath('data.data.0.customer_loyalty_points', 30);

    $this->getJson("/api/v1/staff/bookings/{$dropOff->id}")
        ->assertOk()
        ->assertJsonPath('data.customer_loyalty_points', 30);
});

test('starting an assigned booking repairs an old untimed running machine without restarting valid cycles', function () {
    $this->freezeTime();
    $staff = User::factory()->staff()->create();
    $machine = Machine::factory()->washer(1)->create([
        'status' => MachineStatus::RUNNING,
        'total_cycles_count' => 0,
        'current_cycle_mode' => null,
        'current_cycle_started_at' => null,
        'current_cycle_ends_at' => null,
    ]);
    $booking = Booking::factory()->create([
        'assigned_staff_id' => $staff->id,
        'assigned_machine_id' => $machine->id,
        'assigned_washer_id' => $machine->id,
        'service_type' => BookingServiceType::WASH,
        'service_mode' => BookingServiceMode::DROP_OFF,
        'status' => BookingStatus::ASSIGNED,
    ]);
    $machine->update(['current_order_reference' => $booking->booking_code]);

    $this->actingAs($staff)->patchJson("/api/v1/staff/bookings/{$booking->id}/status", ['status' => 'washing'])
        ->assertOk()->assertJsonPath('data.status', 'washing');

    $machine->refresh();
    expect($machine->current_cycle_started_at->toIso8601String())->toBe(now()->toIso8601String());
    expect($machine->current_cycle_ends_at->toIso8601String())->toBe(now()->addMinutes(37)->toIso8601String());
    expect($machine->total_cycles_count)->toBe(1);
    $endsAt = $machine->current_cycle_ends_at->toIso8601String();
    $this->travel(1)->minutes();
    app(MachineCycleManager::class)->start($machine->id, $booking->refresh());
    expect($machine->refresh()->current_cycle_ends_at->toIso8601String())->toBe($endsAt);
    expect($machine->total_cycles_count)->toBe(1);
});

test('staff receives 422 when the cycle machine has not been assigned', function (BookingServiceType $service, BookingStatus $current, BookingStatus $next, bool $selectMachine) {
    Queue::fake();
    $staff = User::factory()->staff()->create();
    $isDryer = $next === BookingStatus::DRYING || ($next === BookingStatus::IN_PROGRESS && $service === BookingServiceType::DRY);
    $machine = $isDryer
        ? Machine::factory()->dryer(1)->available()->create()
        : Machine::factory()->washer(1)->available()->create();
    $booking = Booking::factory()->create([
        'assigned_staff_id' => $staff->id,
        'service_mode' => BookingServiceMode::DROP_OFF,
        'service_type' => $service,
        'status' => $current,
        'slot_status' => BookingSlotStatus::QUEUED_WAITING,
    ]);
    $payload = ['status' => $next->value];
    if ($selectMachine) {
        $payload['machine_id'] = $machine->id;
    }

    $response = $this->actingAs($staff)->patchJson("/api/v1/staff/bookings/{$booking->id}/status", $payload);

    $type = $isDryer ? 'dryer' : 'washer';
    $response->assertUnprocessable()->assertJsonPath('message', "Waiting for an assigned {$type}. Please wait for machine assignment before starting this cycle.");
    $this->assertDatabaseHas('bookings', [
        'id' => $booking->id,
        'status' => $current->value,
        'slot_status' => BookingSlotStatus::QUEUED_WAITING->value,
        'assigned_washer_id' => null,
        'assigned_dryer_id' => null,
    ]);
    $this->assertDatabaseHas('machines', [
        'id' => $machine->id,
        'status' => MachineStatus::AVAILABLE->value,
        'current_order_reference' => null,
    ]);
    $this->assertDatabaseMissing('booking_status_histories', ['booking_id' => $booking->id]);
    Queue::assertNothingPushed();
})->with([
    'wash start' => [BookingServiceType::WASH, BookingStatus::ASSIGNED, BookingStatus::WASHING, false],
    'wash in progress' => [BookingServiceType::WASH, BookingStatus::ASSIGNED, BookingStatus::IN_PROGRESS, false],
    'dry start' => [BookingServiceType::DRY, BookingStatus::ASSIGNED, BookingStatus::DRYING, false],
    'dry in progress' => [BookingServiceType::DRY, BookingStatus::ASSIGNED, BookingStatus::IN_PROGRESS, false],
    'dryer transfer' => [BookingServiceType::WASH_AND_DRY, BookingStatus::WASHING, BookingStatus::DRYING, false],
    'explicit machine cannot bypass queue' => [BookingServiceType::WASH, BookingStatus::ASSIGNED, BookingStatus::WASHING, true],
]);

test('staff can start an assigned stage even while another machine type is queued', function (BookingServiceType $service, BookingStatus $next, bool $legacyAssignment) {
    $this->freezeTime();
    $staff = User::factory()->staff()->create();
    $isDryer = $service === BookingServiceType::DRY;
    $machine = $isDryer
        ? Machine::factory()->dryer(1)->available()->create(['total_cycles_count' => 0])
        : Machine::factory()->washer(1)->available()->create(['total_cycles_count' => 0]);
    $booking = Booking::factory()->create([
        'assigned_staff_id' => $staff->id,
        'assigned_machine_id' => $machine->id,
        'assigned_washer_id' => ! $legacyAssignment && ! $isDryer ? $machine->id : null,
        'assigned_dryer_id' => ! $legacyAssignment && $isDryer ? $machine->id : null,
        'service_mode' => BookingServiceMode::DROP_OFF,
        'service_type' => $service,
        'status' => BookingStatus::ASSIGNED,
        'slot_status' => $isDryer ? BookingSlotStatus::SLOT_SECURED : BookingSlotStatus::QUEUED_WAITING,
    ]);
    $machine->update(['status' => MachineStatus::RESERVED, 'current_order_reference' => $booking->booking_code]);
    Event::fake([BookingStatusUpdated::class, CustomerBookingStatusUpdated::class]);

    $response = $this->actingAs($staff)->patchJson("/api/v1/staff/bookings/{$booking->id}/status", ['status' => $next->value]);

    $response->assertOk()->assertJsonPath('data.status', $next->value);
    $this->assertDatabaseHas('bookings', ['id' => $booking->id, 'status' => $next->value]);
    $this->assertDatabaseHas('machines', [
        'id' => $machine->id,
        'status' => MachineStatus::RUNNING->value,
        'current_order_reference' => $booking->booking_code,
        'total_cycles_count' => 1,
    ]);
    $this->assertDatabaseHas('booking_status_histories', ['booking_id' => $booking->id, 'new_status' => $next->value]);
    Event::assertDispatched(BookingStatusUpdated::class, fn ($event) => $event->payload['booking_id'] === $booking->id
        && $event->payload['status'] === $next->value);
    Event::assertNotDispatched(CustomerBookingStatusUpdated::class);
    $duration = $isDryer ? 40 : 37;
    $this->getJson('/api/v1/machines')
        ->assertOk()
        ->assertJsonPath('data.machines.0.id', $machine->id)
        ->assertJsonPath('data.machines.0.status', 'running')
        ->assertJsonPath('data.machines.0.current_cycle.mode', $isDryer ? 'dry' : 'wash')
        ->assertJsonPath('data.machines.0.current_cycle.started_at', now()->toIso8601String())
        ->assertJsonPath('data.machines.0.current_cycle.ends_at', now()->addMinutes($duration)->toIso8601String())
        ->assertJsonPath('data.machines.0.current_cycle.duration_minutes', $duration)
        ->assertJsonPath('data.machines.0.current_cycle.remaining_seconds', $duration * 60);
})->with([
    'washer while dryer queued' => [BookingServiceType::WASH_AND_DRY, BookingStatus::WASHING, false],
    'wash in progress while dryer queued' => [BookingServiceType::WASH_AND_DRY, BookingStatus::IN_PROGRESS, false],
    'dryer assigned' => [BookingServiceType::DRY, BookingStatus::DRYING, false],
    'dry in progress' => [BookingServiceType::DRY, BookingStatus::IN_PROGRESS, false],
    'legacy washer assignment' => [BookingServiceType::WASH_AND_DRY, BookingStatus::WASHING, true],
    'legacy dryer assignment' => [BookingServiceType::DRY, BookingStatus::DRYING, true],
]);
