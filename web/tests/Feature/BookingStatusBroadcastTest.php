<?php

use App\Enums\BookingStatus;
use App\Events\BookingStatusUpdated;
use App\Models\Booking;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;

test('each status transition syncs staff and the booking owner', function (string $status) {
    $customer = User::factory()->customer()->create();
    $booking = Booking::factory()->create([
        'customer_id' => $customer->id,
        'status' => BookingStatus::ASSIGNED,
    ]);
    Event::fake([BookingStatusUpdated::class]);

    $booking->update(['status' => BookingStatus::from($status)]);
    BookingStatusUpdated::dispatchAfterCommit($booking, BookingStatus::ASSIGNED);

    Event::assertDispatched(BookingStatusUpdated::class, fn ($event) => $event->broadcastAs() === 'booking.status.updated'
        && $event->broadcastWith()['booking_id'] === $booking->id
        && $event->broadcastWith()['status'] === $status
        && array_map(fn ($channel) => $channel->name, $event->broadcastOn()) === [
            'private-bookings.staff',
            'private-App.Models.User.'.$customer->id,
        ]);
})->with(['pending', 'in_progress', 'washing', 'drying', 'folding', 'ready_for_pickup', 'completed', 'cancelled']);

test('assignment dispatches a status sync', function () {
    $booking = Booking::factory()->create(['status' => BookingStatus::PENDING]);
    Event::fake([BookingStatusUpdated::class]);

    $booking->update(['status' => BookingStatus::ASSIGNED]);
    BookingStatusUpdated::dispatchAfterCommit($booking, BookingStatus::PENDING);

    Event::assertDispatched(BookingStatusUpdated::class, fn ($event) => $event->payload['status'] === 'assigned');
});

test('guest booking status changes sync only staff', function () {
    $booking = Booking::factory()->create(['customer_id' => null, 'status' => BookingStatus::ASSIGNED]);
    Event::fake([BookingStatusUpdated::class]);

    $booking->update(['status' => BookingStatus::WASHING]);
    BookingStatusUpdated::dispatchAfterCommit($booking, BookingStatus::ASSIGNED);

    Event::assertDispatched(BookingStatusUpdated::class, fn ($event) => $event->payload['customer_id'] === null
        && array_map(fn ($channel) => $channel->name, $event->broadcastOn()) === ['private-bookings.staff']);
});

test('unchanged status does not broadcast another sync', function () {
    $booking = Booking::factory()->create(['status' => BookingStatus::WASHING]);
    Event::fake([BookingStatusUpdated::class]);

    $booking->update(['status' => BookingStatus::WASHING, 'special_notes' => 'Separate whites']);
    BookingStatusUpdated::dispatchAfterCommit($booking, BookingStatus::WASHING);

    Event::assertNotDispatched(BookingStatusUpdated::class);
});

test('status sync waits for commit and discards rolled back changes', function () {
    $booking = Booking::factory()->create(['status' => BookingStatus::ASSIGNED]);
    Event::fake([BookingStatusUpdated::class]);

    DB::beginTransaction();
    $booking->update(['status' => BookingStatus::WASHING]);
    BookingStatusUpdated::dispatchAfterCommit($booking, BookingStatus::ASSIGNED);
    Event::assertNotDispatched(BookingStatusUpdated::class);
    DB::rollBack();

    Event::assertNotDispatched(BookingStatusUpdated::class);
    $this->assertDatabaseHas('bookings', ['id' => $booking->id, 'status' => 'assigned']);
});

test('status sync dispatches once after commit', function () {
    $booking = Booking::factory()->create(['status' => BookingStatus::ASSIGNED]);
    Event::fake([BookingStatusUpdated::class]);

    DB::transaction(function () use ($booking) {
        $booking->update(['status' => BookingStatus::WASHING]);
        BookingStatusUpdated::dispatchAfterCommit($booking, BookingStatus::ASSIGNED);
        $booking->update(['special_notes' => 'Separate whites']);
        Event::assertNotDispatched(BookingStatusUpdated::class);
    });

    Event::assertDispatchedTimes(BookingStatusUpdated::class, 1);
});

test('saving a booking directly does not automatically dispatch status events', function () {
    $booking = Booking::factory()->create(['status' => BookingStatus::ASSIGNED]);
    Event::fake([BookingStatusUpdated::class]);

    $booking->update(['status' => BookingStatus::WASHING]);

    Event::assertNotDispatched(BookingStatusUpdated::class);
});
