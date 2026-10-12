<?php

namespace App\Services\Booking;

use App\Enums\BookingIntakeStatus;
use App\Enums\BookingServiceMode;
use App\Enums\BookingServiceType;
use App\Enums\BookingSlotStatus;
use App\Enums\BookingStatus;
use App\Events\BookingStatusUpdated;
use App\Jobs\AssignQueuedBookings;
use App\Models\Booking;
use App\Repositories\Booking\BookingRepositoryInterface;
use App\Services\LoyaltyService;
use App\Services\OperationService;
use Illuminate\Support\Carbon;
use Illuminate\Validation\ValidationException;

class BookingIntakeService
{
    public function __construct(
        private readonly OperationService $operationServices,
        private readonly LoyaltyService $loyaltyServices,
        private readonly BookingRepositoryInterface $bookings,
        private readonly BookingCalculator $calculator,
        private readonly BookingSupplyService $supplies,
        private readonly MachineAllocator $allocator,
        private readonly MachineCycleManager $cycles,
    ) {}

    /**
     * Customer requests record intent only, including requests from older clients and AI.
     */
    public function createRequest(array $data, int $customerId): Booking
    {
        return $this->operationServices->transaction(function () use ($data, $customerId) {
            $service = BookingServiceType::from($data['service_type']);
            $mode = BookingServiceMode::from($data['service_mode'] ?? ($service === BookingServiceType::WASH_AND_DRY_AND_FOLD ? 'drop_off' : 'self_service'));
            $items = $this->supplies->quoteItems($data['items'] ?? []);
            $booking = $this->bookings->create([
                'booking_code' => Booking::generateBookingCode(),
                'customer_id' => $customerId,
                'created_by_user_id' => $customerId,
                'queue_priority' => $this->loyaltyServices->resolvePriority($customerId, $customerId),
                'customer_name' => $data['customer_name'],
                'customer_phone' => $data['customer_phone'] ?? null,
                'service_type' => $service,
                'service_mode' => $mode,
                'status' => BookingStatus::PENDING,
                'intake_status' => BookingIntakeStatus::AWAITING_INTAKE,
                'slot_status' => BookingSlotStatus::QUEUED_WAITING,
                'weight_kg' => null,
                'loads_count' => null,
                'total_amount' => null,
                'price_per_load' => $service->pricePerLoad(),
                'payment_status' => 'unpaid',
                'payment_method' => $data['payment_method'] ?? 'cash',
                'special_notes' => $data['special_notes'] ?? null,
            ]);
            $this->bookings->replaceItems($booking, $items);
            $this->bookings->recordStatusChange($booking, $customerId, null, BookingStatus::PENDING, 'created');
            BookingStatusUpdated::dispatchAfterCommit($booking);

            return $booking;
        }, 3);
    }

    /**
     * Lock the request before stock or machines, making retries safe and receipt exclusive.
     */
    public function confirm(Booking $booking, array $data, int $staffId): Booking
    {
        return $this->operationServices->transaction(function () use ($booking, $data, $staffId) {
            $booking = $this->bookings->findForUpdate($booking->id) ?? abort(404);
            [$weight, $loads] = $this->calculator->resolveWeightAndLoads($data);
            $confirmed = $booking->intake_status === BookingIntakeStatus::CONFIRMED;

            if ($booking->assigned_staff_id !== null && $booking->assigned_staff_id !== $staffId) {
                abort(409, 'This laundry has already been received by another staff member.');
            }
            if ($confirmed) {
                if ($booking->assigned_staff_id !== $staffId) {
                    abort(403, 'Only the receiving staff member can correct intake.');
                }
                $requestedItems = $this->quantities($data['items'] ?? $booking->items->toArray());
                if ($requestedItems !== $this->quantities($booking->items->toArray())) {
                    throw ValidationException::withMessages(['items' => 'Add-ons can only be edited before intake is confirmed.']);
                }
                // Replayed confirmation is harmless, including after processing has advanced.
                if ((float) $booking->weight_kg === $weight && $booking->loads_count === $loads) {
                    return $booking;
                }
                if ($booking->payment_status !== 'unpaid' || ! in_array($booking->status, [BookingStatus::PENDING, BookingStatus::ASSIGNED], true)) {
                    abort(422, 'Intake can only be corrected before processing and payment.');
                }
                $before = "{$booking->weight_kg} kg / {$booking->loads_count} loads";
                $this->bookings->update($booking, [
                    'weight_kg' => $weight,
                    'loads_count' => $loads,
                    'total_amount' => $loads * (float) $booking->price_per_load + $booking->items->sum('subtotal'),
                ]);
                $this->bookings->recordStatusChange($booking, $staffId, $booking->status, $booking->status, 'intake_corrected', "{$before} → {$weight} kg / {$loads} loads");

                return $booking->refresh();
            }

            if ($booking->status !== BookingStatus::PENDING) {
                abort(409, 'This request is no longer available for intake.');
            }
            $items = $data['items'] ?? $booking->items->map(fn ($item) => ['supply_id' => $item->supply_id, 'quantity' => $item->quantity])->all();
            if (collect($items)->contains(fn ($item) => empty($item['supply_id']))) {
                throw ValidationException::withMessages(['items' => 'A requested add-on is no longer available.']);
            }
            $supplyResult = $this->supplies->deductForItems($items);
            $arrival = Carbon::now();

            $this->bookings->update($booking, [
                'queue_priority' => $this->loyaltyServices->resolvePriority($booking->customer_id, $booking->created_by_user_id, $booking->queue_priority),
                'intake_status' => BookingIntakeStatus::CONFIRMED,
                'intake_confirmed_at' => $arrival,
                'status' => BookingStatus::ASSIGNED,
            ]);

            $booking->refresh();

            $allocation = $this->allocator->resolveForBooking([], $booking->service_type, $booking->id);
            $washer = $allocation['washer_id'];
            $dryer = $allocation['dryer_id'];
            $this->bookings->update($booking, [
                'weight_kg' => $weight,
                'loads_count' => $loads,
                'price_per_load' => $booking->service_type->pricePerLoad(),
                'total_amount' => $loads * $booking->service_type->pricePerLoad() + $supplyResult['amount'],
                'assigned_staff_id' => $staffId,
                'assigned_washer_id' => $washer,
                'assigned_dryer_id' => $dryer,
                'assigned_machine_id' => $washer ?: $dryer,
                'intake_status' => BookingIntakeStatus::CONFIRMED,
                'intake_confirmed_at' => $arrival,
                'accepted_at' => $arrival,
                'dropped_off_at' => $arrival,
                'estimated_pickup_at' => $this->calculator->calculateEstimatedPickup($booking->service_type, $booking->service_mode, $arrival),
                'status' => BookingStatus::ASSIGNED,
                'slot_status' => $this->allocator->hasRequiredMachines($booking->service_type, $washer, $dryer) ? BookingSlotStatus::SLOT_SECURED : BookingSlotStatus::QUEUED_WAITING,
            ]);
            $this->bookings->replaceItems($booking, $supplyResult['items']);
            foreach (array_unique(array_filter([$washer, $dryer])) as $machineId) {
                $this->cycles->reserve($machineId, $booking);
            }
            $this->bookings->recordStatusChange($booking, $staffId, BookingStatus::PENDING, BookingStatus::ASSIGNED, 'intake_confirmed');
            BookingStatusUpdated::dispatchAfterCommit($booking, BookingStatus::PENDING);
            if ($booking->slot_status === BookingSlotStatus::QUEUED_WAITING) {
                AssignQueuedBookings::dispatch()->afterCommit();
            }

            return $booking->refresh();
        }, 3);
    }

    /**
     * Group and sort add-on quantities by supply ID to compare repeated intake requests.
     */
    private function quantities(array $items): array
    {
        $quantities = [];
        foreach ($items as $item) {
            $id = (int) $item['supply_id'];
            $quantities[$id] = ($quantities[$id] ?? 0) + (int) $item['quantity'];
        }
        ksort($quantities);

        return $quantities;
    }
}
