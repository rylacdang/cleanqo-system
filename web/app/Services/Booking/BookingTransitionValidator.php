<?php

namespace App\Services\Booking;

use App\Enums\BookingServiceType;
use App\Enums\BookingStatus;
use App\Models\Booking;

class BookingTransitionValidator
{
    /**
     * Validate the only lifecycle transitions allowed by the booking workflow.
     */
    public function assertValid(Booking $booking, BookingStatus $new): void
    {
        $current = $booking->status;
        if ($current === $new) {
            abort(422, 'The booking is already in this status.');
        }

        $isSelfService = $booking->service_mode->isSelfService();
        $serviceType = $booking->service_type;

        $allowed = match ($current) {
            BookingStatus::PENDING => $isSelfService && $booking->assigned_machine_id
                ? [BookingStatus::ASSIGNED, BookingStatus::IN_PROGRESS, BookingStatus::WASHING, BookingStatus::DRYING, BookingStatus::CANCELLED]
                : [BookingStatus::ASSIGNED, BookingStatus::CANCELLED],
            BookingStatus::ASSIGNED => match ($serviceType) {
                BookingServiceType::DRY => [BookingStatus::DRYING, BookingStatus::IN_PROGRESS, BookingStatus::CANCELLED],
                default => [BookingStatus::WASHING, BookingStatus::IN_PROGRESS, BookingStatus::CANCELLED],
            },
            BookingStatus::WASHING, BookingStatus::IN_PROGRESS => match ($serviceType) {
                BookingServiceType::WASH => [BookingStatus::READY_FOR_PICKUP, BookingStatus::COMPLETED],
                BookingServiceType::WASH_AND_DRY => [BookingStatus::DRYING, BookingStatus::READY_FOR_PICKUP, BookingStatus::COMPLETED],
                BookingServiceType::WASH_AND_DRY_AND_FOLD => [BookingStatus::DRYING, BookingStatus::FOLDING, BookingStatus::READY_FOR_PICKUP, BookingStatus::COMPLETED],
                BookingServiceType::DRY => [BookingStatus::DRYING, BookingStatus::READY_FOR_PICKUP, BookingStatus::COMPLETED],
            },
            BookingStatus::DRYING => match ($serviceType) {
                BookingServiceType::WASH_AND_DRY_AND_FOLD => [BookingStatus::FOLDING, BookingStatus::READY_FOR_PICKUP, BookingStatus::COMPLETED],
                default => [BookingStatus::READY_FOR_PICKUP, BookingStatus::COMPLETED],
            },
            BookingStatus::FOLDING => [BookingStatus::READY_FOR_PICKUP, BookingStatus::COMPLETED],
            BookingStatus::READY_FOR_PICKUP => [BookingStatus::COMPLETED],
            BookingStatus::COMPLETED, BookingStatus::CANCELLED => [],
        };

        if (! in_array($new, $allowed, true)) {
            abort(422, "Cannot transition booking from {$current->value} to {$new->value}.");
        }
    }
}
