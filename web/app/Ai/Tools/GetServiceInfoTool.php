<?php

namespace App\Ai\Tools;

use App\Enums\BookingServiceMode;
use App\Enums\BookingServiceType;
use App\Models\Supply;
use App\Repositories\Operation\OperationRepositoryInterface;
use Illuminate\Contracts\JsonSchema\JsonSchema;
use Laravel\Ai\Contracts\Tool;
use Laravel\Ai\Tools\Request;
use Stringable;

class GetServiceInfoTool implements Tool
{
    /**
     * Read shop availability alongside service information.
     */
    public function __construct(
        private readonly OperationRepositoryInterface $operationRepo
    ) {}

    /**
     * Get the description of the tool's purpose.
     */
    public function description(): Stringable|string
    {
        return 'Get live CleanQo operation status, available add-on supplies, and detailed service information. Required before offering or creating a booking. Answer general shop questions from the agent instructions without this tool unless fresh operational data is needed.';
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

        $supplies = Supply::query()
            ->where('stock', '>', 0)
            ->orderBy('category')
            ->orderBy('name')
            ->get(['id', 'name', 'category', 'stock', 'unit_price', 'unit'])
            ->map(fn (Supply $s) => [
                'id' => $s->id,
                'name' => $s->name,
                'category' => $s->category->value,
                'unit_price' => 'P'.number_format((float) $s->unit_price, 2),
                'stock' => $s->stock,
                'unit' => $s->unit,
            ]);

        $isOpen = $this->operationRepo->status()->is_open;

        return (string) json_encode([
            'operation_is_open' => $isOpen,
            'closure_note' => $isOpen ? null : 'Operation temporarily closed. Do not offer new bookings. Existing booking lookup and chat remain available. Pickup estimates may be delayed.',
            'services' => $services->values()->all(),
            'service_modes' => $modes->values()->all(),
            'payment_methods' => ['Cash (counter)', 'GCash'],
            'drop_off_pickup_policy' => [
                'before_noon' => 'Drop off before 12:00 noon: pickup at 4:30 PM the same day.',
                'from_noon' => 'Drop off at 12:00 noon or later: pickup at 8:00 AM the next day.',
                'basis' => 'Physical drop-off and staff-confirmed intake, not online booking request time. Awaiting-intake orders have no confirmed pickup time.',
            ],
            'available_supplies' => $supplies->values()->all(),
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
