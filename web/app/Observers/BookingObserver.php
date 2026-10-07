<?php

namespace App\Observers;

use App\Enums\BookingStatus;
use App\Events\CustomerBookingStatusUpdated;
use App\Models\Booking;
use Illuminate\Support\Facades\DB;
use Throwable;

class BookingObserver
{
    /**
     * Notify the customer once a real ready or completed transition commits.
     */
    public function updated(Booking $booking): void
    {
        if (! $booking->wasChanged('status') || ! $booking->customer_id
            || ! in_array($booking->status, [BookingStatus::READY_FOR_PICKUP, BookingStatus::COMPLETED], true)) {
            return;
        }

        $payload = [
            'customer_id' => (int) $booking->customer_id,
            'booking_id' => (int) $booking->id,
            'booking_code' => $booking->booking_code,
            'status' => $booking->status->value,
            'service_mode' => $booking->service_mode->value,
        ];

        DB::afterCommit(function () use ($payload): void {
            try {
                CustomerBookingStatusUpdated::dispatch($payload);
            } catch (Throwable $exception) {
                report($exception);
            }
        });
    }
}
