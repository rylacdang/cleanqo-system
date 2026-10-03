<?php

namespace App\Ai\Tools;

use App\Models\Booking;
use App\Models\User;
use Illuminate\Contracts\JsonSchema\JsonSchema;
use Laravel\Ai\Contracts\Tool;
use Laravel\Ai\Tools\Request;
use Stringable;

class GetCustomerBookingsTool implements Tool
{
    public function __construct(
        private readonly User $user,
    ) {}

    /**
     * Get the description of the tool's purpose.
     */
    public function description(): Stringable|string
    {
        return 'Get the current customer\'s laundry bookings and order status. Use this when a customer asks about their orders, laundry status, or booking history.';
    }

    /**
     * Execute the tool.
     */
    public function handle(Request $request): Stringable|string
    {
        $filter = (string) ($request['filter'] ?? 'active');

        $query = Booking::query()
            ->where('customer_id', $this->user->id)
            ->with(['assignedStaff:id,name', 'assignedWasher:id,code', 'assignedDryer:id,code']);

        $bookings = match ($filter) {
            'recent' => $query->latest('id')->limit(10)->get(),
            default => $query->whereNotIn('status', ['completed', 'cancelled'])->latest('id')->limit(5)->get(),
        };

        if ($bookings->isEmpty()) {
            return (string) json_encode(['message' => 'No bookings found for your account.', 'bookings' => []]);
        }

        return (string) json_encode([
            'count' => $bookings->count(),
            'bookings' => $bookings->map(fn (Booking $b) => [
                'booking_code' => $b->booking_code,
                'status' => $b->status->label(),
                'service_type' => $b->service_type->label(),
                'service_mode' => $b->service_mode->label(),
                'intake_status' => $b->intake_status->value,
                'estimated_pickup_at' => $b->estimated_pickup_at?->toIso8601String(),
                'weight_kg' => $b->weight_kg === null ? null : (float) $b->weight_kg,
                'total_amount' => $b->total_amount === null ? null : 'P'.number_format((float) $b->total_amount, 2),
                'staff' => $b->assignedStaff?->name ?? 'Not yet assigned',
                'washer' => $b->assignedWasher?->code,
                'dryer' => $b->assignedDryer?->code,
                'created_at' => $b->created_at?->diffForHumans(),
            ])->all(),
        ]);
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
        ];
    }
}
