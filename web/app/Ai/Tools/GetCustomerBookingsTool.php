<?php

namespace App\Ai\Tools;

use App\Http\Resources\CustomerBookingAssistantResource;
use App\Models\Booking;
use App\Models\User;
use App\Services\Booking\BookingQueueService;
use Illuminate\Contracts\JsonSchema\JsonSchema;
use Laravel\Ai\Contracts\Tool;
use Laravel\Ai\Tools\Request;
use Stringable;

class GetCustomerBookingsTool implements Tool
{
    public function __construct(
        private readonly User $user,
        private readonly BookingQueueService $queueService,
    ) {}

    /**
     * Get the description of the tool's purpose.
     */
    public function description(): Stringable|string
    {
        return 'Get the authenticated customer\'s laundry bookings, live overall queue positions, machines still needed, and order status. Call fresh for every queue, order, laundry status, or history question, including follow-ups. Use booking_code only for an exact reference provided by the customer; never request another customer\'s details.';
    }

    /**
     * Execute the tool.
     */
    public function handle(Request $request): Stringable|string
    {
        if (! $this->user->isCustomer()) {
            return (string) json_encode(['error' => 'Only customers can look up their own bookings.']);
        }

        $filter = (string) ($request['filter'] ?? 'active');
        $bookingCode = trim((string) ($request['booking_code'] ?? ''));

        if (! in_array($filter, ['active', 'recent'], true) || mb_strlen($bookingCode) > 128) {
            return (string) json_encode(['error' => 'Use an active or recent filter and a booking code of at most 128 characters.']);
        }

        $snapshot = $this->queueService->snapshot($this->user->id, $filter, $bookingCode !== '' ? $bookingCode : null);
        $bookings = $snapshot['bookings'];

        $result = [
            'count' => $bookings->count(),
            'operation_is_open' => $snapshot['operation_is_open'],
            'observed_at' => $snapshot['observed_at'],
            'bookings' => $bookings->map(fn (Booking $booking): array => (
                new CustomerBookingAssistantResource($booking, $snapshot['queue'][$booking->id] ?? null)
            )->resolve())->all(),
        ];

        if ($bookings->isEmpty()) {
            $result['message'] = $bookingCode !== ''
                ? 'No matching booking found for your account'
                : 'No bookings found for your account.';
        }

        return (string) json_encode($result);
    }

    /**
     * Get the tool's schema definition.
     */
    public function schema(JsonSchema $schema): array
    {
        return [
            'filter' => $schema->string()
                ->enum(['active', 'recent'])
                ->description('Filter bookings: "active" for current orders, "recent" for last 10 orders'),
            'booking_code' => $schema->string()
                ->description('Optional exact booking reference supplied by the customer. Finds only their own order, including older or completed orders.'),
        ];
    }
}
