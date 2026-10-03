<?php

namespace App\Ai\Tools;

use App\Models\Booking;
use App\Models\BookingItem;
use Illuminate\Contracts\JsonSchema\JsonSchema;
use Laravel\Ai\Contracts\Tool;
use Laravel\Ai\Tools\Request;
use Stringable;

class LookupBookingTool implements Tool
{
    /**
     * Get the description of the tool's purpose.
     */
    public function description(): Stringable|string
    {
        return 'Look up any booking by its booking code (e.g., BKG-20260925-A1B2). Staff only. Use when staff asks about a specific booking or customer order.';
    }

    /**
     * Execute the tool.
     */
    public function handle(Request $request): Stringable|string
    {
        $code = trim((string) ($request['booking_code'] ?? ''));

        if ($code === '') {
            return (string) json_encode(['error' => 'A valid booking_code is required.']);
        }

        $booking = Booking::query()
            ->where('booking_code', $code)
            ->with([
                'customer:id,name',
                'customer.profile:id,user_id,phone',
                'assignedStaff:id,name',
                'assignedWasher:id,code',
                'assignedDryer:id,code',
                'items.supply:id,name,unit_price',
            ])
            ->first();

        if (! $booking) {
            return (string) json_encode(['error' => "No booking found with code: {$code}"]);
        }

        return (string) json_encode([
            'booking_code' => $booking->booking_code,
            'status' => $booking->status->label(),
            'service_type' => $booking->service_type->label(),
            'service_mode' => $booking->service_mode->label(),
            'intake_status' => $booking->intake_status->value,
            'weight_kg' => $booking->weight_kg === null ? null : (float) $booking->weight_kg,
            'loads_count' => $booking->loads_count,
            'total_amount' => $booking->total_amount === null ? null : 'P'.number_format((float) $booking->total_amount, 2),
            'payment_status' => $booking->payment_status,
            'payment_method' => $booking->payment_method,
            'customer' => [
                'name' => $booking->customer?->name ?? $booking->customer_name,
                'phone' => $booking->customer?->profile->phone ?? $booking->customer_phone,
            ],
            'staff' => $booking->assignedStaff?->name ?? 'Unassigned',
            'washer' => $booking->assignedWasher?->code,
            'dryer' => $booking->assignedDryer?->code,
            'special_notes' => $booking->special_notes,
            'items' => $booking->items->map(fn (BookingItem $item) => [
                'supply' => $item->supply?->name,
                'quantity' => $item->quantity,
                'subtotal' => 'P'.number_format((float) $item->subtotal, 2),
            ])->all(),
            'created_at' => $booking->created_at?->toDateTimeString(),
        ]);
    }

    /**
     * Get the tool's schema definition.
     */
    public function schema(JsonSchema $schema): array
    {
        return [
            'booking_code' => $schema->string()
                ->description('The booking reference code, e.g. BKG-20260925-A1B2')
                ->required(),
        ];
    }
}
