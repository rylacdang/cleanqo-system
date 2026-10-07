<?php

namespace App\Events;

use Illuminate\Broadcasting\Channel;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class LoyaltyPointsUpdated implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    /**
     * Create a new event instance.
     *
     * @param  array{customer_id: int, booking_id: int, points_awarded: int, loyalty_points: int, loyalty_priority_eligible: bool, affected_booking_ids: array<int, int>}  $payload
     */
    public function __construct(public readonly array $payload) {}

    /**
     * Get the authorized channels for the account and operational update.
     *
     * @return array<int, Channel>
     */
    public function broadcastOn(): array
    {
        return [
            new PrivateChannel('App.Models.User.'.$this->payload['customer_id']),
            new PrivateChannel('bookings.staff'),
        ];
    }

    /**
     * Get the data to broadcast.
     *
     * @return array<string, mixed>
     */
    public function broadcastWith(): array
    {
        return $this->payload;
    }

    /**
     * Get the event name.
     */
    public function broadcastAs(): string
    {
        return 'loyalty.points.updated';
    }
}
