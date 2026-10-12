<?php

use App\Enums\BookingServiceMode;
use App\Enums\BookingServiceType;
use App\Enums\BookingStatus;
use App\Enums\MachineStatus;
use App\Events\BookingStatusUpdated;
use App\Events\CustomerBookingStatusUpdated;
use App\Models\Booking;
use App\Models\Machine;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;

test('staff status updates notify only the booking owner with a safe payload', function (string $status) {
    $customer = User::factory()->customer()->create();
    $staff = User::factory()->staff()->create();
    $booking = Booking::factory()->create([
        'customer_id' => $customer->id,
        'assigned_staff_id' => $staff->id,
        'service_mode' => BookingServiceMode::DROP_OFF,
        'service_type' => BookingServiceType::WASH_AND_DRY_AND_FOLD,
        'status' => BookingStatus::FOLDING,
    ]);
    Event::fake([CustomerBookingStatusUpdated::class]);

    $this->actingAs($staff)->patchJson("/api/v1/staff/bookings/{$booking->id}/status", ['status' => $status])
        ->assertOk()->assertJsonPath('data.status', $status);

    $this->assertDatabaseHas('bookings', ['id' => $booking->id, 'status' => $status]);
    Event::assertDispatched(CustomerBookingStatusUpdated::class, function ($event) use ($booking, $customer, $status) {
        return $event->broadcastAs() === 'customer.booking.status.updated'
            && array_map(fn ($channel) => $channel->name, $event->broadcastOn()) === ['private-App.Models.User.'.$customer->id]
            && $event->broadcastWith() === [
                'customer_id' => $customer->id,
                'booking_id' => $booking->id,
                'booking_code' => $booking->booking_code,
                'status' => $status,
                'service_mode' => 'drop_off',
            ];
    });
})->with(['ready_for_pickup', 'completed']);

test('machine actions notify self service customers when laundry is ready or completed', function (string $machineStatus, string $bookingStatus, string $expected) {
    $customer = User::factory()->customer()->create();
    $staff = User::factory()->staff()->create();
    $machine = Machine::factory()->washer()->create([
        'status' => $machineStatus === 'completed' ? MachineStatus::RUNNING : MachineStatus::COMPLETED,
    ]);
    $booking = Booking::factory()->create([
        'customer_id' => $customer->id,
        'assigned_washer_id' => $machine->id,
        'assigned_machine_id' => $machine->id,
        'service_mode' => BookingServiceMode::SELF_SERVICE,
        'service_type' => BookingServiceType::WASH,
        'status' => BookingStatus::from($bookingStatus),
    ]);
    $machine->update(['current_order_reference' => $booking->booking_code]);
    Event::fake([CustomerBookingStatusUpdated::class]);

    $this->actingAs($staff)->patchJson("/api/v1/staff/machines/{$machine->id}/status", ['status' => $machineStatus])
        ->assertOk();

    $this->assertDatabaseHas('bookings', ['id' => $booking->id, 'status' => $expected]);
    Event::assertDispatched(CustomerBookingStatusUpdated::class, fn ($event) => $event->payload['customer_id'] === $customer->id
        && $event->payload['booking_id'] === $booking->id
        && $event->payload['service_mode'] === 'self_service'
        && $event->payload['status'] === $expected);
})->with([
    ['completed', 'washing', 'ready_for_pickup'],
    ['available', 'ready_for_pickup', 'completed'],
]);

test('non-notifiable booking changes do not send customer alerts', function (string $scenario) {
    $customer = User::factory()->customer()->create();
    $booking = Booking::factory()->create([
        'customer_id' => $scenario === 'guest' ? null : $customer->id,
        'status' => $scenario === 'unchanged' ? BookingStatus::READY_FOR_PICKUP : BookingStatus::FOLDING,
    ]);
    Event::fake([CustomerBookingStatusUpdated::class]);

    $previousStatus = $booking->status;
    $booking->update($scenario === 'processing'
        ? ['status' => BookingStatus::DRYING]
        : ['status' => BookingStatus::READY_FOR_PICKUP, 'special_notes' => 'Updated pickup notes']);
    BookingStatusUpdated::dispatchAfterCommit($booking, $previousStatus);

    Event::assertNotDispatched(CustomerBookingStatusUpdated::class);
})->with(['guest', 'unchanged', 'processing']);

test('customer alerts wait for commit and are discarded after rollback', function () {
    $customer = User::factory()->customer()->create();
    $booking = Booking::factory()->create(['customer_id' => $customer->id, 'status' => BookingStatus::FOLDING]);
    Event::fake([CustomerBookingStatusUpdated::class]);

    DB::beginTransaction();
    $booking->update(['status' => BookingStatus::READY_FOR_PICKUP]);
    BookingStatusUpdated::dispatchAfterCommit($booking, BookingStatus::FOLDING);
    Event::assertNotDispatched(CustomerBookingStatusUpdated::class);
    DB::rollBack();

    $this->assertDatabaseHas('bookings', ['id' => $booking->id, 'status' => 'folding']);
    Event::assertNotDispatched(CustomerBookingStatusUpdated::class);
});

test('a status change dispatches only once after its transaction commits', function () {
    $customer = User::factory()->customer()->create();
    $booking = Booking::factory()->create(['customer_id' => $customer->id, 'status' => BookingStatus::FOLDING]);
    Event::fake([CustomerBookingStatusUpdated::class]);

    DB::transaction(function () use ($booking) {
        $booking->update(['status' => BookingStatus::READY_FOR_PICKUP]);
        BookingStatusUpdated::dispatchAfterCommit($booking, BookingStatus::FOLDING);
        $booking->update(['special_notes' => 'Collect at counter']);
        Event::assertNotDispatched(CustomerBookingStatusUpdated::class);
    });

    Event::assertDispatchedTimes(CustomerBookingStatusUpdated::class, 1);
});

test('invalid status transitions do not send customer alerts', function () {
    $customer = User::factory()->customer()->create();
    $staff = User::factory()->staff()->create();
    $booking = Booking::factory()->create([
        'customer_id' => $customer->id,
        'assigned_staff_id' => $staff->id,
        'status' => BookingStatus::CANCELLED,
    ]);
    Event::fake([CustomerBookingStatusUpdated::class]);

    $this->actingAs($staff)->patchJson("/api/v1/staff/bookings/{$booking->id}/status", ['status' => 'ready_for_pickup'])
        ->assertUnprocessable();

    $this->assertDatabaseHas('bookings', ['id' => $booking->id, 'status' => 'cancelled']);
    Event::assertNotDispatched(CustomerBookingStatusUpdated::class);
});
