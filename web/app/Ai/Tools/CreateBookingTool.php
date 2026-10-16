<?php

namespace App\Ai\Tools;

use App\Enums\BookingServiceMode;
use App\Enums\BookingServiceType;
use App\Exceptions\OperationsPausedException;
use App\Models\Booking;
use App\Models\User;
use App\Rules\PhilippineMobileNumber;
use App\Services\Booking\BookingIntakeService;
use App\Services\Booking\BookingService;
use Illuminate\Contracts\JsonSchema\JsonSchema;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\ValidationException;
use Laravel\Ai\Contracts\Tool;
use Laravel\Ai\Tools\Request;
use Stringable;

class CreateBookingTool implements Tool
{
    public function __construct(
        private readonly User $user,
    ) {}

    /**
     * Get the description of the tool's purpose.
     */
    public function description(): Stringable|string
    {
        return 'Create a new laundry booking for CleanQo after collecting the required details and offering optional add-ons once. Customers may decline or skip add-ons; never require a purchase. For customers, books under their own account. For staff, handles walk-in intake or registered customer booking with optional bay and payment details.';
    }

    /**
     * Execute the tool.
     */
    public function handle(Request $request): Stringable|string
    {
        try {
            $serviceType = (string) ($request['service_type'] ?? '');
            $validTypes = array_column(BookingServiceType::cases(), 'value');

            if (! in_array($serviceType, $validTypes, true)) {
                return (string) json_encode([
                    'success' => false,
                    'error' => "Invalid service_type '{$serviceType}'. Valid options are: ".implode(', ', $validTypes).'.',
                ]);
            }

            $bookingData = [
                'service_type' => $serviceType,
                'auto_assign_machines' => true,
            ];

            $bookingData['service_mode'] = ! empty($request['service_mode'])
                ? (string) $request['service_mode']
                : BookingServiceMode::DROP_OFF->value;

            if (isset($request['weight_kg']) && is_numeric($request['weight_kg'])) {
                $bookingData['weight_kg'] = (float) $request['weight_kg'];
            }

            if (isset($request['loads_count']) && is_numeric($request['loads_count'])) {
                $bookingData['loads_count'] = (int) $request['loads_count'];
            }

            if (! empty($request['payment_method'])) {
                $bookingData['payment_method'] = (string) $request['payment_method'];
            }

            if (! empty($request['special_notes'])) {
                $bookingData['special_notes'] = (string) $request['special_notes'];
            }

            if (! empty($request['assigned_machine_id']) && is_numeric($request['assigned_machine_id'])) {
                $bookingData['assigned_machine_id'] = (int) $request['assigned_machine_id'];
            }

            if (! empty($request['assigned_washer_id']) && is_numeric($request['assigned_washer_id'])) {
                $bookingData['assigned_washer_id'] = (int) $request['assigned_washer_id'];
            }

            if (! empty($request['assigned_dryer_id']) && is_numeric($request['assigned_dryer_id'])) {
                $bookingData['assigned_dryer_id'] = (int) $request['assigned_dryer_id'];
            }

            if (! empty($request['items']) && is_array($request['items'])) {
                $bookingData['items'] = array_values(array_filter(array_map(function ($item) {
                    $supplyId = (int) ($item['supply_id'] ?? 0);
                    $quantity = (int) ($item['quantity'] ?? 1);

                    return $supplyId > 0 && $quantity > 0
                        ? ['supply_id' => $supplyId, 'quantity' => $quantity]
                        : null;
                }, $request['items'])));
            }

            $rawPhone = $request['customer_phone'] ?? $request['phone'] ?? $request['phone_number'] ?? $request['contact_number'] ?? $request['mobile'] ?? null;
            $customerPhone = $rawPhone !== null ? preg_replace('/[\s\p{Z}\p{Pd}()]+/u', '', (string) $rawPhone) : '';
            Validator::make(['customer_phone' => $customerPhone], [
                'customer_phone' => ['nullable', 'string', new PhilippineMobileNumber],
            ])->validate();

            $rawName = $request['customer_name'] ?? $request['name'] ?? $request['guest_name'] ?? null;
            $customerName = $rawName !== null ? trim((string) $rawName) : '';

            // Role-based scoping and security enforcement
            if ($this->user->isCustomer()) {
                // Strictly enforce authenticated customer profile
                $bookingData['customer_id'] = (int) $this->user->id;
                $bookingData['customer_name'] = $customerName !== ''
                    ? $customerName
                    : $this->user->name;
                $bookingData['customer_phone'] = $customerPhone !== ''
                    ? $customerPhone
                    : null;
                $bookingData['assigned_staff_id'] = null;
                $bookingData['payment_status'] = 'unpaid';
            } else {
                if (! isset($request['weight_kg']) || ! is_numeric($request['weight_kg'])) {
                    throw ValidationException::withMessages(['weight_kg' => 'Weight must be between 0.5 and 100 kg.']);
                }
                // Staff or Admin intake
                $bookingData['assigned_staff_id'] = (int) $this->user->id;
                if (empty($bookingData['service_mode'])) {
                    $bookingData['service_mode'] = 'drop_off';
                }
                $bookingData['payment_status'] = ! empty($request['payment_status'])
                    ? (string) $request['payment_status']
                    : 'unpaid';

                $customerId = ! empty($request['customer_id']) ? (int) $request['customer_id'] : null;

                if (! $customerId && $customerPhone !== '') {
                    $previousBooking = Booking::where('customer_phone', $customerPhone)
                        ->whereNotNull('customer_id')
                        ->latest('id')
                        ->first();
                    if ($previousBooking) {
                        $customerId = $previousBooking->customer_id;
                        if ($customerName === '') {
                            $customerName = $previousBooking->customer_name;
                        }
                    }
                }

                $bookingData['customer_id'] = $customerId;
                $bookingData['customer_name'] = $customerName !== '' ? $customerName : 'Walk-in Guest';
                $bookingData['customer_phone'] = $customerPhone !== '' ? $customerPhone : null;
            }

            /** @var BookingService $bookingService */
            $bookingService = app(BookingService::class);
            $booking = $this->user->isCustomer()
                ? app(BookingIntakeService::class)->createRequest($bookingData, (int) $this->user->id)
                : $bookingService->createBooking($bookingData, (int) $this->user->id, false);

            $booking->loadMissing(['assignedStaff', 'assignedWasher', 'assignedDryer', 'items.supply']);

            return (string) json_encode([
                'success' => true,
                'booking_code' => $booking->booking_code,
                'queue_priority' => $booking->queue_priority->value,
                'queue_priority_label' => $booking->queue_priority->label(),
                'status' => $booking->status->label(),
                'status_value' => $booking->status->value,
                'service_type' => $booking->service_type->label(),
                'service_mode' => $booking->service_mode->label(),
                'intake_status' => $booking->intake_status->value,
                'price_per_load' => $booking->price_per_load,
                'weight_kg' => $booking->weight_kg === null ? null : (float) $booking->weight_kg,
                'loads_count' => $booking->loads_count,
                'total_amount' => $booking->total_amount === null ? null : 'P'.number_format((float) $booking->total_amount, 2),
                'payment_method' => ucfirst($booking->payment_method),
                'payment_status' => ucfirst($booking->payment_status),
                'customer_name' => $booking->customer_name,
                'customer_phone' => $booking->customer_phone,
                'assigned_staff' => $booking->assignedStaff?->name ?? ($this->user->isStaff() ? $this->user->name : 'Unassigned (Queue)'),
                'washer' => $booking->assignedWasher?->code,
                'dryer' => $booking->assignedDryer?->code,
                'bay' => $booking->assignedWasher?->stack_bay ?? $booking->assignedDryer?->stack_bay ? 'Bay '.($booking->assignedWasher?->stack_bay ?? $booking->assignedDryer?->stack_bay) : null,
                'washer_details' => $booking->assignedWasher ? "{$booking->assignedWasher->name} ({$booking->assignedWasher->code}, Bay {$booking->assignedWasher->stack_bay})" : null,
                'dryer_details' => $booking->assignedDryer ? "{$booking->assignedDryer->name} ({$booking->assignedDryer->code}, Bay {$booking->assignedDryer->stack_bay})" : null,
                'slot_status' => $booking->slot_status->label(),
                'estimated_pickup_at' => $booking->estimated_pickup_at?->format('M j, Y g:i A'),
                'special_notes' => $booking->special_notes,
                'items' => $booking->items->map(fn ($item) => [
                    'name' => $item->supply_name,
                    'quantity' => $item->quantity,
                    'subtotal' => 'P'.number_format((float) $item->subtotal, 2),
                ])->all(),
            ]);
        } catch (OperationsPausedException $e) {
            return (string) json_encode(['error' => $e->getMessage(), 'code' => 'OPERATION_TEMPORARILY_CLOSED']);
        } catch (ValidationException $e) {
            $errors = collect($e->errors())->flatten()->implode(' ');

            return (string) json_encode([
                'success' => false,
                'error' => "Booking validation error: {$errors}",
            ]);
        } catch (\Throwable $e) {
            return (string) json_encode([
                'success' => false,
                'error' => "Failed to create booking: {$e->getMessage()}",
            ]);
        }
    }

    /**
     * Get the tool's schema definition.
     */
    public function schema(JsonSchema $schema): array
    {
        $fields = [
            'service_type' => $schema->string()
                ->enum(array_column(BookingServiceType::cases(), 'value'))
                ->description('The laundry service type: wash (Wash Only), dry (Dry Only), wash_and_dry (Wash & Dry), wash_and_dry_and_fold (Wash, Dry & Fold)')
                ->required(),
            'service_mode' => $schema->string()
                ->enum(array_column(BookingServiceMode::cases(), 'value'))
                ->description('Service mode: drop_off (staff full service) or self_service (DIY). Defaults to drop_off.'),
            'weight_kg' => $schema->number()
                ->description('Staff-measured laundry weight in kg (0.5–100). Never estimate a customer request.')
                ->required(),
            'loads_count' => $schema->integer()
                ->description('Number of machine loads. If omitted, computed as ceil(weight_kg / 8.0).'),
            'payment_method' => $schema->string()
                ->enum(['cash', 'gcash'])
                ->description('Payment method: "cash" (counter) or "gcash". Default is "cash".'),
            'payment_status' => $schema->string()
                ->enum(['unpaid', 'paid'])
                ->description('Payment status (staff only): "unpaid" or "paid". Default is "unpaid".'),
            'customer_name' => $schema->string()
                ->description('Customer or guest name (e.g. "John Doe"). For logged-in customers, this defaults to their account name automatically. NEVER ask logged-in customers for their name.'),
            'customer_phone' => $schema->string()
                ->description('Customer mobile number: exactly 11 digits starting with 09 (e.g. "09123456789"), without spaces or hyphens. Remove spoken/transcribed separators without changing digits. Optional for logged-in customers; only include if voluntarily provided.'),
            'customer_id' => $schema->integer()
                ->description('Registered customer user ID if known (staff intake only).'),
            'assigned_machine_id' => $schema->integer()
                ->description('Specific machine ID (washer or dryer) if assigned during booking intake.'),
            'assigned_washer_id' => $schema->integer()
                ->description('Specific washer machine ID if assigned.'),
            'assigned_dryer_id' => $schema->integer()
                ->description('Specific dryer machine ID if assigned.'),
            'special_notes' => $schema->string()
                ->description('Special care notes (e.g. delicate items, separate whites, cold wash only).'),
            'items' => $schema->array()
                ->items($schema->object([
                    'supply_id' => $schema->integer()->description('The ID of the add-on supply item')->required(),
                    'quantity' => $schema->integer()->description('The quantity to purchase')->required(),
                ]))
                ->description('Optional add-on supplies explicitly requested by the user, using available supply IDs and chosen quantities. Omit or send an empty array when the user declines or skips add-ons; never add supplies automatically.'),
        ];
        if ($this->user->isCustomer()) {
            unset($fields['weight_kg'], $fields['loads_count'], $fields['assigned_machine_id'], $fields['assigned_washer_id'], $fields['assigned_dryer_id']);
        }

        return $fields;
    }
}
