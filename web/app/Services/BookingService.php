<?php

namespace App\Services;

use App\Enums\BookingServiceMode;
use App\Enums\BookingServiceType;
use App\Enums\BookingSlotStatus;
use App\Enums\BookingStatus;
use App\Enums\MachineCycleMode;
use App\Enums\MachineStatus;
use App\Models\Booking;
use App\Models\Machine;
use App\Repositories\Booking\BookingRepositoryInterface;
use App\Repositories\Machine\MachineRepositoryInterface;
use App\Repositories\Supply\SupplyRepositoryInterface;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class BookingService
{
    public function __construct(
        private readonly BookingRepositoryInterface $bookingRepo,
        private readonly MachineRepositoryInterface $machineRepo,
        private readonly SupplyRepositoryInterface $supplyRepo
    ) {}

    /**
     * Create a new booking with automatic calculations and machine allocation.
     */
    public function createBooking(array $data, ?int $actorUserId = null): Booking
    {
        return DB::transaction(function () use ($data, $actorUserId) {
            $serviceType = isset($data['service_type'])
                ? ($data['service_type'] instanceof BookingServiceType
                    ? $data['service_type']
                    : BookingServiceType::from($data['service_type']))
                : BookingServiceType::WASH_AND_DRY_AND_FOLD;

            $serviceMode = isset($data['service_mode'])
                ? ($data['service_mode'] instanceof BookingServiceMode
                    ? $data['service_mode']
                    : (BookingServiceMode::tryFrom($data['service_mode']) ?? BookingServiceMode::DROP_OFF))
                : ($serviceType === BookingServiceType::WASH_AND_DRY_AND_FOLD ? BookingServiceMode::DROP_OFF : BookingServiceMode::SELF_SERVICE);

            $weightKg = isset($data['weight_kg']) ? (float) $data['weight_kg'] : 8.00;
            $loadsCount = isset($data['loads_count'])
                ? (int) $data['loads_count']
                : max(1, (int) ceil($weightKg / 8.00));

            $pricePerLoad = $serviceType->pricePerLoad();
            $laundryAmount = $loadsCount * $pricePerLoad;
            $suppliesAmount = 0.0;
            $itemsToCreate = [];
            $lockedSupplies = collect();

            if (! empty($data['items']) && is_array($data['items'])) {
                $supplyIds = collect($data['items'])
                    ->map(fn (array $item): int => (int) ($item['supply_id'] ?? 0))
                    ->filter(function (int $supplyId, int $index) use ($data): bool {
                        return $supplyId > 0
                            && (int) ($data['items'][$index]['quantity'] ?? 0) > 0;
                    })
                    ->unique()
                    ->values();

                if ($supplyIds->isNotEmpty()) {
                    $lockedSupplies = $this->supplyRepo->query()
                        ->whereIn('id', $supplyIds)
                        ->lockForUpdate()
                        ->get()
                        ->keyBy('id');
                }

                foreach ($data['items'] as $itemData) {
                    $supplyId = (int) ($itemData['supply_id'] ?? 0);
                    $qty = (int) ($itemData['quantity'] ?? 0);

                    if ($supplyId <= 0 || $qty <= 0) {
                        continue;
                    }

                    $supply = $lockedSupplies->get($supplyId);
                    if (! $supply) {
                        continue;
                    }

                    if ($supply->stock < $qty) {
                        throw ValidationException::withMessages([
                            'items' => ["Insufficient stock for {$supply->name}. Available: {$supply->stock}"],
                        ]);
                    }

                    $unitPrice = (float) $supply->unit_price;
                    $subtotal = $unitPrice * $qty;
                    $suppliesAmount += $subtotal;

                    $this->supplyRepo->update($supply, [
                        'stock' => $supply->stock - $qty,
                    ]);

                    $itemsToCreate[] = [
                        'supply_id' => $supply->id,
                        'supply_name' => $supply->name,
                        'quantity' => $qty,
                        'unit_price' => $unitPrice,
                        'subtotal' => $subtotal,
                    ];
                }
            }

            $totalAmount = $laundryAmount + $suppliesAmount;

            $droppedOffAt = isset($data['dropped_off_at'])
                ? Carbon::parse($data['dropped_off_at'])
                : Carbon::now();

            $estimatedPickupAt = isset($data['estimated_pickup_at']) && ! empty($data['estimated_pickup_at'])
                ? Carbon::parse($data['estimated_pickup_at'])
                : $this->calculateEstimatedPickup($serviceType, $serviceMode, $droppedOffAt);

            $machineId = ! empty($data['assigned_machine_id']) ? (int) $data['assigned_machine_id'] : null;
            $staffId = ! empty($data['assigned_staff_id']) ? (int) $data['assigned_staff_id'] : null;

            // Check if a machine slot is available and selected
            $slotStatus = BookingSlotStatus::QUEUED_WAITING;
            $initialStatus = BookingStatus::PENDING;

            if ($machineId) {
                $machine = $this->machineRepo->find($machineId);
                if ($machine && $machine->status === MachineStatus::AVAILABLE) {
                    $slotStatus = BookingSlotStatus::SLOT_SECURED;
                    // Self-service starts immediately in-progress; Drop-off is assigned to staff or queued in pending
                    $initialStatus = $serviceMode->isSelfService()
                        ? BookingStatus::IN_PROGRESS
                        : ($staffId ? BookingStatus::ASSIGNED : BookingStatus::PENDING);
                }
            } elseif ($serviceMode->isDropOff() && ! empty($data['has_available_slot'])) {
                // Drop-off with slot secured at counter
                $slotStatus = BookingSlotStatus::SLOT_SECURED;
                $initialStatus = $staffId ? BookingStatus::ASSIGNED : BookingStatus::PENDING;
            }

            /** @var Booking $booking */
            $booking = $this->bookingRepo->create([
                'booking_code' => Booking::generateBookingCode(),
                'customer_id' => ! empty($data['customer_id']) ? (int) $data['customer_id'] : null,
                'customer_name' => $data['customer_name'] ?? 'Walk-in Guest',
                'customer_phone' => $data['customer_phone'] ?? null,
                'assigned_staff_id' => $staffId,
                'assigned_machine_id' => $machineId,
                'accepted_at' => $staffId ? Carbon::now() : null,
                'service_mode' => $serviceMode,
                'service_type' => $serviceType,
                'slot_status' => $slotStatus,
                'status' => $initialStatus,
                'weight_kg' => $weightKg,
                'loads_count' => $loadsCount,
                'price_per_load' => $pricePerLoad,
                'total_amount' => $totalAmount,
                'payment_status' => $data['payment_status'] ?? 'unpaid',
                'payment_method' => $data['payment_method'] ?? 'cash',
                'dropped_off_at' => $droppedOffAt,
                'estimated_pickup_at' => $estimatedPickupAt,
                'special_notes' => $data['special_notes'] ?? null,
            ]);

            if (! empty($itemsToCreate)) {
                $booking->items()->createMany($itemsToCreate);
            }

            // If machine bay is selected:
            // Self-service immediately starts the cycle timer; Drop-off reserves/holds the machine bay for staff
            if ($machineId) {
                if ($serviceMode->isSelfService()) {
                    $this->startMachineCycle($machineId, $booking);
                } else {
                    $this->reserveMachine($machineId, $booking);
                }
            }

            $creationAction = $staffId !== null && $staffId === $actorUserId
                ? 'staff_created'
                : 'created';

            $this->bookingRepo->recordStatusChange($booking, $actorUserId, null, $initialStatus, $creationAction);

            return $booking;
        });
    }

    /**
     * Assign a staff member and machine to an existing booking.
     */
    public function assignStaffAndMachine(Booking $booking, ?int $staffId, ?int $machineId, ?int $actorUserId = null): Booking
    {
        return DB::transaction(function () use ($booking, $staffId, $machineId, $actorUserId) {
            $lockedBooking = $this->bookingRepo->findForUpdate($booking->id);
            if (! $lockedBooking) {
                abort(404);
            }
            $booking = $lockedBooking;
            $updates = [];

            if ($staffId !== null) {
                $updates['assigned_staff_id'] = $staffId;
            }

            if ($machineId !== null) {
                $oldMachineId = $booking->assigned_machine_id;
                if ($oldMachineId && $oldMachineId !== $machineId) {
                    $this->releaseMachine($oldMachineId, $booking->booking_code);
                }

                $updates['assigned_machine_id'] = $machineId;
                $updates['slot_status'] = BookingSlotStatus::SLOT_SECURED;

                // If booking is already in progress, start cycle; otherwise reserve machine bay
                if ($booking->status === BookingStatus::IN_PROGRESS) {
                    $this->startMachineCycle($machineId, $booking);
                } else {
                    $this->reserveMachine($machineId, $booking);
                }
            }

            if (! empty($updates)) {
                if ($booking->status === BookingStatus::PENDING && ($staffId || $machineId)) {
                    $updates['status'] = BookingStatus::ASSIGNED;
                }
                if ($staffId !== null) {
                    $updates['accepted_at'] = $booking->accepted_at ?? Carbon::now();
                }

                $this->bookingRepo->update($booking, $updates);
                if (isset($updates['status']) && $updates['status'] !== $booking->status) {
                    $this->bookingRepo->recordStatusChange($booking, $actorUserId, $booking->status, $updates['status'], 'admin_assignment');
                }
                $booking->refresh();
            }

            return $booking;
        });
    }

    /**
     * Update the booking status and manage machine release.
     */
    public function updateStatus(Booking $booking, BookingStatus $newStatus, ?string $notes = null, ?int $actorUserId = null): Booking
    {
        return DB::transaction(function () use ($booking, $newStatus, $notes, $actorUserId) {
            $lockedBooking = $this->bookingRepo->findForUpdate($booking->id);
            if (! $lockedBooking) {
                abort(404);
            }
            $booking = $lockedBooking;
            $this->assertValidTransition($booking, $newStatus);
            $updates = ['status' => $newStatus];

            if ($newStatus === BookingStatus::IN_PROGRESS) {
                // When status advances to In Progress, start the physical machine timer
                if ($booking->assigned_machine_id) {
                    $this->startMachineCycle($booking->assigned_machine_id, $booking);
                }
            } elseif ($newStatus === BookingStatus::READY_FOR_PICKUP) {
                $updates['completed_at'] = Carbon::now();
                // Mark machine as completed; cycle finished but laundry is awaiting unload
                if ($booking->assigned_machine_id) {
                    $this->completeMachineCycle($booking->assigned_machine_id, $booking->booking_code);
                }
            } elseif ($newStatus === BookingStatus::COMPLETED) {
                if (! $booking->completed_at) {
                    $updates['completed_at'] = Carbon::now();
                }
                $updates['claimed_at'] = Carbon::now();
                $updates['payment_status'] = 'paid';

                // Release machine if still held
                if ($booking->assigned_machine_id) {
                    $this->releaseMachine($booking->assigned_machine_id, $booking->booking_code);
                }
            } elseif ($newStatus === BookingStatus::CANCELLED) {
                // Release machine
                if ($booking->assigned_machine_id) {
                    $this->releaseMachine($booking->assigned_machine_id, $booking->booking_code);
                }

                // Restore inventory stock for attached supplies if previously not cancelled
                if ($booking->status !== BookingStatus::CANCELLED) {
                    $booking->loadMissing('items.supply');

                    $restockBySupply = [];
                    foreach ($booking->items as $item) {
                        if ($item->supply_id && $item->supply) {
                            $restockBySupply[$item->supply_id] = ($restockBySupply[$item->supply_id] ?? 0) + $item->quantity;
                        }
                    }

                    if ($restockBySupply !== []) {
                        $supplies = $this->supplyRepo->query()
                            ->whereIn('id', array_keys($restockBySupply))
                            ->lockForUpdate()
                            ->get()
                            ->keyBy('id');

                        foreach ($restockBySupply as $supplyId => $quantity) {
                            $supply = $supplies->get($supplyId);
                            if ($supply) {
                                $this->supplyRepo->update($supply, [
                                    'stock' => $supply->stock + $quantity,
                                ]);
                            }
                        }
                    }
                }
            }

            $previousStatus = $booking->status;
            $this->bookingRepo->update($booking, $updates);
            $this->bookingRepo->recordStatusChange($booking, $actorUserId, $previousStatus, $newStatus, 'status_updated', $notes);
            $booking->refresh();

            return $booking;
        });
    }

    /**
     * Cancel a pending booking, release any reserved machines, and restock supplies.
     */
    public function cancelBooking(Booking $booking, string $reason = 'Cancelled', ?int $actorUserId = null): Booking
    {
        if ($booking->status !== BookingStatus::PENDING) {
            abort(422, 'Only pending bookings can be cancelled.');
        }

        return $this->updateStatus($booking, BookingStatus::CANCELLED, $reason, $actorUserId);
    }

    /**
     * Advance the status of a self-service booking owned by the customer.
     */
    public function updateSelfServiceStatus(Booking $booking, BookingStatus $newStatus, ?string $notes = null, ?int $actorUserId = null): Booking
    {
        if (! $booking->service_mode->isSelfService()) {
            abort(422, 'Only self-service bookings can be updated by customers.');
        }

        return $this->updateStatus($booking, $newStatus, $notes ?? 'Self-service status updated by customer.', $actorUserId);
    }

    /**
     * Atomically claim an unassigned drop-off booking for a staff member.
     */
    public function claimBooking(Booking $booking, int $staffId): Booking
    {
        return DB::transaction(function () use ($booking, $staffId) {
            $lockedBooking = $this->bookingRepo->findForUpdate($booking->id);
            if (! $lockedBooking) {
                abort(404);
            }

            if (! $lockedBooking->service_mode->isDropOff()) {
                abort(422, 'Only drop-off bookings can be claimed by staff.');
            }
            if ($lockedBooking->status !== BookingStatus::PENDING || $lockedBooking->assigned_staff_id !== null) {
                abort(409, 'This booking has already been claimed or is no longer available.');
            }

            $this->bookingRepo->update($lockedBooking, [
                'assigned_staff_id' => $staffId,
                'accepted_at' => Carbon::now(),
                'status' => BookingStatus::ASSIGNED,
            ]);
            $this->bookingRepo->recordStatusChange($lockedBooking, $staffId, BookingStatus::PENDING, BookingStatus::ASSIGNED, 'staff_claimed');

            return $lockedBooking->refresh();
        });
    }

    /**
     * Calculate the estimated pickup time based on service mode and time of day.
     */
    public function calculateEstimatedPickup(BookingServiceType $serviceType, BookingServiceMode|string|null $serviceMode = null, ?Carbon $bookingTime = null): Carbon
    {
        $time = $bookingTime ? $bookingTime->copy() : Carbon::now();

        $mode = $serviceMode instanceof BookingServiceMode
            ? $serviceMode
            : (is_string($serviceMode) ? BookingServiceMode::tryFrom($serviceMode) : null);

        $isSelfService = $mode ? $mode->isSelfService() : $serviceType->isSelfService();

        if ($isSelfService) {
            return $time->addMinutes($serviceType->defaultDurationMinutes());
        }

        // Drop-off logic (Scheduled pickup: 4:30 PM same day if morning, 8:00 AM next day if afternoon)
        if ($time->hour < 12) {
            return $time->copy()->setTime(16, 30, 0);
        }

        return $time->copy()->addDay()->setTime(8, 0, 0);
    }

    /**
     * Reserve a machine for a booking (marks machine as in use / reserved so no one else takes it, but timer is not running).
     */
    private function reserveMachine(int $machineId, Booking $booking): void
    {
        /** @var Machine|null $targetMachine */
        $targetMachine = $this->machineRepo->findForUpdate($machineId);
        $alreadyReservedForBooking = $targetMachine
            && $targetMachine->status === MachineStatus::RESERVED
            && $targetMachine->current_order_reference === $booking->booking_code;

        if (! $targetMachine || (! $alreadyReservedForBooking && $targetMachine->status !== MachineStatus::AVAILABLE)) {
            abort(409, 'The selected machine is no longer available.');
        }

        if ($targetMachine && ! $alreadyReservedForBooking) {
            $this->machineRepo->update($targetMachine, [
                'status' => MachineStatus::RESERVED,
                'current_cycle_mode' => null,
                'current_cycle_started_at' => null,
                'current_cycle_ends_at' => null,
                'current_cycle_duration_minutes' => null,
                'current_customer_name' => $booking->customer_name,
                'current_order_reference' => $booking->booking_code,
                'current_cycle_notes' => 'Reserved for booking intake',
            ]);
        }
    }

    /**
     * Start physical machine cycle timer when customer or staff begins washing/drying (In Progress).
     */
    private function startMachineCycle(int $machineId, Booking $booking): void
    {
        /** @var Machine|null $targetMachine */
        $targetMachine = $this->machineRepo->findForUpdate($machineId);
        $alreadyRunningForBooking = $targetMachine
            && $targetMachine->status === MachineStatus::RUNNING
            && $targetMachine->current_order_reference === $booking->booking_code;

        if (! $targetMachine || (! $alreadyRunningForBooking && ! in_array($targetMachine->status, [MachineStatus::AVAILABLE, MachineStatus::RESERVED], true))) {
            abort(409, 'The selected machine is no longer available for this cycle.');
        }

        if ($targetMachine) {
            $cycleMode = match ($booking->service_type) {
                BookingServiceType::WASH => MachineCycleMode::WASH,
                BookingServiceType::DRY => MachineCycleMode::DRY,
                BookingServiceType::WASH_AND_DRY => MachineCycleMode::WASH_AND_DRY,
                BookingServiceType::WASH_AND_DRY_AND_FOLD => MachineCycleMode::WASH_AND_DRY_AND_FOLD,
            };
            $duration = $cycleMode->defaultDurationMinutes();

            $this->machineRepo->update($targetMachine, [
                'status' => MachineStatus::RUNNING,
                'current_cycle_mode' => $cycleMode,
                'current_cycle_started_at' => Carbon::now(),
                'current_cycle_ends_at' => Carbon::now()->addMinutes($duration),
                'current_cycle_duration_minutes' => $duration,
                'current_customer_name' => $booking->customer_name,
                'current_order_reference' => $booking->booking_code,
                'current_cycle_notes' => null,
                'total_cycles_count' => $targetMachine->total_cycles_count + 1,
            ]);
        }
    }

    /**
     * Mark machine as completed when cycle finishes and booking is ready for pickup.
     */
    private function completeMachineCycle(int $machineId, string $bookingCode): void
    {
        /** @var Machine|null $machine */
        $machine = $this->machineRepo->findForUpdate($machineId);
        if ($machine && $machine->current_order_reference === $bookingCode) {
            $this->machineRepo->update($machine, [
                'status' => MachineStatus::COMPLETED,
                'current_cycle_ends_at' => Carbon::now(),
            ]);
        }
    }

    /**
     * Release a machine back to available status when booking completes or cycle finishes.
     */
    private function releaseMachine(int $machineId, string $bookingCode): void
    {
        /** @var Machine|null $machine */
        $machine = $this->machineRepo->findForUpdate($machineId);
        if ($machine && $machine->current_order_reference === $bookingCode) {
            $this->machineRepo->update($machine, [
                'status' => MachineStatus::AVAILABLE,
                'current_cycle_mode' => null,
                'current_cycle_started_at' => null,
                'current_cycle_ends_at' => null,
                'current_cycle_duration_minutes' => null,
                'current_customer_name' => null,
                'current_order_reference' => null,
                'current_cycle_notes' => null,
            ]);
        }
    }

    /**
     * Validate the only lifecycle transitions allowed by the booking workflow.
     */
    private function assertValidTransition(Booking $booking, BookingStatus $new): void
    {
        $current = $booking->status;
        if ($current === $new) {
            abort(422, 'The booking is already in this status.');
        }

        $isSelfService = $booking->service_mode->isSelfService();

        $allowed = match ($current) {
            BookingStatus::PENDING => $isSelfService && $booking->assigned_machine_id
                ? [BookingStatus::ASSIGNED, BookingStatus::IN_PROGRESS, BookingStatus::CANCELLED]
                : [BookingStatus::ASSIGNED, BookingStatus::CANCELLED],
            BookingStatus::ASSIGNED => [BookingStatus::IN_PROGRESS],
            BookingStatus::IN_PROGRESS => $isSelfService
                ? [BookingStatus::READY_FOR_PICKUP, BookingStatus::COMPLETED]
                : [BookingStatus::READY_FOR_PICKUP],
            BookingStatus::READY_FOR_PICKUP => [BookingStatus::COMPLETED],
            BookingStatus::COMPLETED, BookingStatus::CANCELLED => [],
        };

        if (! in_array($new, $allowed, true)) {
            abort(422, "Cannot transition booking from {$current->value} to {$new->value}.");
        }
    }
}
