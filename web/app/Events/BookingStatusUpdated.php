<?php

namespace App\Events;

use App\Enums\BookingStatus;
use App\Models\Booking;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\DB;
use Throwable;

class BookingStatusUpdated implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    /**
     * Create a new event instance.
     */
    public function __construct(public readonly array $payload) {}

    /**
     * Get the channels the event should broadcast on.
     *
     * @return array<int, PrivateChannel>
     */
    public function broadcastOn(): array
    {
        $channels = [new PrivateChannel('bookings.staff')];

        if ($this->payload['customer_id'] !== null) {
            $channels[] = new PrivateChannel('App.Models.User.'.$this->payload['customer_id']);
        }

        return $channels;
    }

    /**
     * Get the data to broadcast.
     */
    public function broadcastWith(): array
    {
        return $this->payload;
    }

    /**
     * The event's broadcast name.
     */
    public function broadcastAs(): string
    {
        return 'booking.status.updated';
    }

    /**
     * Dispatch a saved status change after the transaction commits.
     */
    public static function dispatchAfterCommit(Booking $booking, ?BookingStatus $previousStatus = null): void
    {
        if ($previousStatus === $booking->status) {
            return;
        }

        $payload = [
            'customer_id' => $booking->customer_id ? (int) $booking->customer_id : null,
            'booking_id' => (int) $booking->id,
            'booking_code' => $booking->booking_code,
            'status' => $booking->status->value,
            'service_mode' => $booking->service_mode->value,
        ];

        DB::afterCommit(function () use ($payload): void {
            try {
                self::dispatch($payload);
            } catch (Throwable $exception) {
                report($exception);
            }
        });
    }
}
