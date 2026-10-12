<?php

namespace App\Listeners;

use App\Enums\BookingStatus;
use App\Events\BookingStatusUpdated;
use App\Events\CustomerBookingStatusUpdated;
use Throwable;

class NotifyCustomerOfBookingStatus
{
    /**
     * Create the event listener.
     */
    public function __construct() {}

    /**
     * Handle the event.
     */
    public function handle(BookingStatusUpdated $event): void
    {
        $payload = $event->payload;

        if ($payload['customer_id'] === null
            || ! in_array($payload['status'], [BookingStatus::READY_FOR_PICKUP->value, BookingStatus::COMPLETED->value], true)) {
            return;
        }

        try {
            CustomerBookingStatusUpdated::dispatch($payload);
        } catch (Throwable $exception) {
            report($exception);
        }
    }
}
