<?php

namespace App\Ai\Tools;

use App\Enums\BookingServiceMode;
use App\Enums\BookingServiceType;
use Illuminate\Contracts\JsonSchema\JsonSchema;
use Laravel\Ai\Contracts\Tool;
use Laravel\Ai\Tools\Request;
use Stringable;

class GetServiceInfoTool implements Tool
{
    /**
     * Get the description of the tool's purpose.
     */
    public function description(): Stringable|string
    {
        return 'Get CleanQo laundry service types, pricing, durations, and service modes. Use this when a user asks about available services, prices, or how services work.';
    }

    /**
     * Execute the tool.
     */
    public function handle(Request $request): Stringable|string
    {
        $services = collect(BookingServiceType::cases())->map(fn (BookingServiceType $type) => [
            'name' => $type->label(),
            'price_per_load' => 'P'.number_format($type->pricePerLoad(), 2),
            'duration_minutes' => $type->defaultDurationMinutes(),
            'max_weight_kg' => 8.0,
        ]);

        $modes = collect(BookingServiceMode::cases())->map(fn (BookingServiceMode $mode) => [
            'mode' => $mode->label(),
            'description' => match ($mode) {
                BookingServiceMode::DROP_OFF => 'Staff handles everything — drop off your laundry and pick up when ready.',
                BookingServiceMode::SELF_SERVICE => 'Operate the machines yourself at the shop.',
            },
        ]);

        return (string) json_encode([
            'services' => $services->values()->all(),
            'service_modes' => $modes->values()->all(),
            'payment_methods' => ['Cash (counter)', 'GCash'],
        ]);
    }

    /**
     * Get the tool's schema definition.
     */
    public function schema(JsonSchema $schema): array
    {
        return [];
    }
}
