<?php

namespace App\Events;

use Illuminate\Broadcasting\Channel;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;

class OperationStatusChanged implements ShouldBroadcastNow
{
    use Dispatchable;

    /**
     * Create a new event instance.
     */
    public function __construct(
        public readonly array $status
    ) {}

    /**
     * Get the channels the event should broadcast on.
     *
     * @return array<int, Channel>
     */
    public function broadcastOn(): array
    {
        return [new PrivateChannel('operation')];
    }

    /**
     * Get the data to broadcast.
     *
     * @return array<string, mixed>
     */
    public function broadcastWith(): array
    {
        return $this->status;
    }

    /**
     * The event's broadcast name.
     */
    public function broadcastAs(): string
    {
        return 'operation.status.changed';
    }
}
