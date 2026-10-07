<?php

namespace App\Events;

use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class CustomerBookingStatusUpdated implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    /**
     * Capture only the customer-facing status update.
     *
     * @param  array{customer_id: int, booking_id: int, booking_code: string, status: string, service_mode: string}  $payload
     */
    public function __construct(public readonly array $payload) {}

    /**
     * Deliver the update only to the booking owner's private channel.
     *
     * @return array<int, PrivateChannel>
     */
    public function broadcastOn(): array
    {
        return [new PrivateChannel('App.Models.User.'.$this->payload['customer_id'])];
    }

    /**
     * Return the safe payload without exposing the booking model.
     */
    public function broadcastWith(): array
    {
        return $this->payload;
    }

    /**
     * Name the customer notification event.
     */
    public function broadcastAs(): string
    {
        return 'customer.booking.status.updated';
    }
}
