<?php

namespace App\Jobs;

use App\Exceptions\OperationsPausedException;
use App\Repositories\Booking\BookingRepositoryInterface;
use App\Repositories\Operation\OperationRepositoryInterface;
use App\Services\BookingService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\Attributes\Backoff;
use Illuminate\Queue\Attributes\Queue;
use Illuminate\Queue\Attributes\Timeout;
use Illuminate\Queue\Attributes\Tries;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;

#[Queue('machine-assignment')]
#[Tries(3)]
#[Backoff(5, 15, 30)]
#[Timeout(60)]
class AssignQueuedBookings implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    private const int BATCH_SIZE = 10;

    /**
     * Create a new job instance.
     */
    public function __construct(
        public readonly int $afterId = 0
    ) {}

    /**
     * Assign available machines to queued bookings in FIFO order.
     */
    public function handle(BookingRepositoryInterface $bookingRepo, BookingService $bookingService, OperationRepositoryInterface $operationRepo): void
    {
        if (! $operationRepo->status()->is_open) {
            return;
        }

        $bookings = $bookingRepo->getQueuedBookings(limit: self::BATCH_SIZE, afterId: $this->afterId);

        try {
            foreach ($bookings as $booking) {
                $bookingService->assignQueuedMachines($booking);
            }
        } catch (OperationsPausedException) {
            return;
        }

        if ($bookings->count() === self::BATCH_SIZE) {
            self::dispatch((int) $bookings->last()->id)->afterCommit();
        }
    }
}
