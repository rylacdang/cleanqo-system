<?php

namespace App\Jobs;

use App\Repositories\Booking\BookingRepositoryInterface;
use App\Services\BookingService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\Attributes\Queue;
use Illuminate\Queue\Attributes\Tries;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;

#[Queue('machine-assignment')]
#[Tries(3)]
class AssignQueuedBookings implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    /**
     * Create a new job instance.
     */
    public function __construct(
        public readonly int $afterId = 0
    ) {}

    /**
     * Assign available machines to queued bookings in FIFO order.
     */
    public function handle(BookingRepositoryInterface $bookingRepo, BookingService $bookingService): void
    {
        $bookings = $bookingRepo->getQueuedBookings(afterId: $this->afterId);

        foreach ($bookings as $booking) {
            $bookingService->assignQueuedMachines($booking);
        }

        if ($bookings->count() === 50) {
            self::dispatch((int) $bookings->last()->id)->afterCommit();
        }
    }
}
