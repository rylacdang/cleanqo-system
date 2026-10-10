<?php

namespace App\Services;

use App\Models\Booking;
use App\Repositories\Booking\BookingRepositoryInterface;
use App\Repositories\Operation\OperationRepositoryInterface;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;

class BookingQueueService
{
    public function __construct(
        private readonly BookingRepositoryInterface $bookings,
        private readonly OperationRepositoryInterface $operations,
    ) {}

    /**
     * Read customer orders and their current overall priority positions without locking allocation.
     *
     * @return array{bookings: Collection<int, Booking>, queue: array<int, array{position: int, bookings_ahead: int, waiting_for: list<string>, priority_label: string}>, operation_is_open: bool, observed_at: string}
     */
    public function snapshot(int $customerId, string $filter = 'active', ?string $bookingCode = null): array
    {
        return DB::transaction(function () use ($customerId, $filter, $bookingCode): array {
            $operationIsOpen = (bool) $this->operations->status()->is_open;
            $bookings = $this->bookings->getForCustomerAssistant($customerId, $filter, $bookingCode);
            $positions = $this->bookings->getQueuePositions($bookings);
            $queue = [];

            foreach ($bookings as $booking) {
                $position = $positions[$booking->id] ?? null;

                if ($position === null) {
                    continue;
                }

                $waitingFor = [];

                if ($booking->service_type->requiresWasher() && $booking->assigned_washer_id === null) {
                    $waitingFor[] = 'washer';
                }

                if ($booking->service_type->requiresDryer() && $booking->assigned_dryer_id === null) {
                    $waitingFor[] = 'dryer';
                }

                $queue[$booking->id] = [
                    'position' => $position,
                    'bookings_ahead' => $position - 1,
                    'waiting_for' => $waitingFor,
                    'priority_label' => $booking->queue_priority->label(),
                ];
            }

            return [
                'bookings' => $bookings,
                'queue' => $queue,
                'operation_is_open' => $operationIsOpen,
                'observed_at' => now()->toIso8601String(),
            ];
        });
    }
}
