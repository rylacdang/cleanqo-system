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

            $washerId = ! empty($data['assigned_washer_id']) ? (int) $data['assigned_washer_id'] : null;
            $dryerId = ! empty($data['assigned_dryer_id']) ? (int) $data['assigned_dryer_id'] : null;
            $machineId = ! empty($data['assigned_machine_id']) ? (int) $data['assigned_machine_id'] : null;

            if ($machineId && ! $washerId && ! $dryerId) {
                $m = $this->machineRepo->find($machineId);
                if ($m) {
                    if ($m->isWasher()) {
                        $washerId = $m->id;
                        if (in_array($serviceType, [BookingServiceType::WASH_AND_DRY, BookingServiceType::WASH_AND_DRY_AND_FOLD], true)) {
                            $pairedDryer = $this->machineRepo->query()->dryers()->where('stack_bay', $m->stack_bay)->where('status', MachineStatus::AVAILABLE)->first();
                            if ($pairedDryer) {
                                $dryerId = $pairedDryer->id;
                            } else {
                                $anyDryer = $this->machineRepo->query()->dryers()->where('status', MachineStatus::AVAILABLE)->first();
                                if ($anyDryer) {
                                    $dryerId = $anyDryer->id;
                                }
                            }
                        }
                    } elseif ($m->isDryer()) {
                        $dryerId = $m->id;
                    }
                }
            }

            if ($washerId && ! $dryerId && in_array($serviceType, [BookingServiceType::WASH_AND_DRY, BookingServiceType::WASH_AND_DRY_AND_FOLD], true)) {
                $washer = $this->machineRepo->find($washerId);
                if ($washer) {
                    $pairedDryer = $this->machineRepo->query()->dryers()->where('stack_bay', $washer->stack_bay)->where('status', MachineStatus::AVAILABLE)->first();
                    if (! $pairedDryer) {
                        $pairedDryer = $this->machineRepo->query()->dryers()->where('status', MachineStatus::AVAILABLE)->first();
                    }
                    if ($pairedDryer) {
                        $dryerId = $pairedDryer->id;
                    }
                }
            }

            if ($dryerId && ! $washerId && in_array($serviceType, [BookingServiceType::WASH_AND_DRY, BookingServiceType::WASH_AND_DRY_AND_FOLD], true)) {
                $dryer = $this->machineRepo->find($dryerId);
                if ($dryer) {
                    $pairedWasher = $this->machineRepo->query()->washers()->where('stack_bay', $dryer->stack_bay)->where('status', MachineStatus::AVAILABLE)->first();
                    if (! $pairedWasher) {
                        $pairedWasher = $this->machineRepo->query()->washers()->where('status', MachineStatus::AVAILABLE)->first();
                    }
                    if ($pairedWasher) {
                        $washerId = $pairedWasher->id;
                    }
                }
            }

            // Auto-assign available washer and/or dryer if requested (e.g. AI booking) and no machines specified
            $shouldAutoAssign = ! empty($data['auto_assign_machines']);
            if ($shouldAutoAssign && ! $washerId && ! $dryerId && ! $machineId) {
                if (in_array($serviceType, [BookingServiceType::WASH, BookingServiceType::WASH_AND_DRY, BookingServiceType::WASH_AND_DRY_AND_FOLD], true)) {
                    $availableWasher = $this->machineRepo->query()->washers()->where('status', MachineStatus::AVAILABLE)->orderBy('stack_bay')->orderBy('code')->first();
                    if ($availableWasher) {
                        $washerId = $availableWasher->id;
                    }
                }

                if (in_array($serviceType, [BookingServiceType::DRY, BookingServiceType::WASH_AND_DRY, BookingServiceType::WASH_AND_DRY_AND_FOLD], true)) {
                    $pairedDryer = null;
                    if (isset($availableWasher) && $availableWasher) {
                        $pairedDryer = $this->machineRepo->query()->dryers()->where('stack_bay', $availableWasher->stack_bay)->where('status', MachineStatus::AVAILABLE)->first();
                    }
                    if (! $pairedDryer) {
                        $pairedDryer = $this->machineRepo->query()->dryers()->where('status', MachineStatus::AVAILABLE)->orderBy('stack_bay')->orderBy('code')->first();
                    }
                    if ($pairedDryer) {
                        $dryerId = $pairedDryer->id;
                    }
                }
            }

            $primaryMachineId = $washerId ?: $dryerId ?: $machineId;
            $staffId = ! empty($data['assigned_staff_id']) ? (int) $data['assigned_staff_id'] : null;

            // Check if a machine slot is available and selected
            $slotStatus = BookingSlotStatus::QUEUED_WAITING;
            $initialStatus = BookingStatus::PENDING;

            if ($primaryMachineId) {
                $machine = $this->machineRepo->find($primaryMachineId);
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

            // Staff intake guarantee: if staff is assigned, immediately mark ASSIGNED (or IN_PROGRESS for self-service)
            if ($staffId) {
                $initialStatus = ($serviceMode->isSelfService() && $primaryMachineId)
                    ? BookingStatus::IN_PROGRESS
                    : BookingStatus::ASSIGNED;
                if ($primaryMachineId) {
                    $slotStatus = BookingSlotStatus::SLOT_SECURED;
                }
            }

            /** @var Booking $booking */
            $booking = $this->bookingRepo->create([
                'booking_code' => Booking::generateBookingCode(),
                'customer_id' => ! empty($data['customer_id']) ? (int) $data['customer_id'] : null,
                'customer_name' => $data['customer_name'] ?? 'Walk-in Guest',
                'customer_phone' => $data['customer_phone'] ?? null,
                'assigned_staff_id' => $staffId,
                'assigned_washer_id' => $washerId,
                'assigned_dryer_id' => $dryerId,
                'assigned_machine_id' => $primaryMachineId,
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
            if ($serviceMode->isSelfService()) {
                if ($washerId) {
                    $this->startMachineCycle($washerId, $booking);
                    if ($dryerId) {
                        $this->reserveMachine($dryerId, $booking);
                    }
                } elseif ($dryerId) {
                    $this->startMachineCycle($dryerId, $booking);
                } elseif ($primaryMachineId) {
                    $this->startMachineCycle($primaryMachineId, $booking);
                }
            } else {
                if ($washerId) {
                    $this->reserveMachine($washerId, $booking);
                }
                if ($dryerId) {
                    $this->reserveMachine($dryerId, $booking);
                }
                if (! $washerId && ! $dryerId && $primaryMachineId) {
                    $this->reserveMachine($primaryMachineId, $booking);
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
    public function assignStaffAndMachine(Booking $booking, ?int $staffId, ?int $machineId, ?int $actorUserId = null, ?int $washerId = null, ?int $dryerId = null): Booking
    {
        return DB::transaction(function () use ($booking, $staffId, $machineId, $actorUserId, $washerId, $dryerId) {
            $lockedBooking = $this->bookingRepo->findForUpdate($booking->id);
            if (! $lockedBooking) {
                abort(404);
            }
            $booking = $lockedBooking;
            $updates = [];

            if ($staffId !== null) {
                $updates['assigned_staff_id'] = $staffId;
            }

            $oldMachineId = $booking->assigned_machine_id;
            $oldWasherId = $booking->assigned_washer_id;
            $oldDryerId = $booking->assigned_dryer_id;

            if ($washerId !== null || $dryerId !== null) {
                if ($washerId !== null) {
                    if ($oldWasherId && $oldWasherId !== $washerId) {
                        $this->releaseMachine($oldWasherId, $booking->booking_code);
                    }
                    $updates['assigned_washer_id'] = $washerId;
                    $updates['assigned_machine_id'] = $washerId;
                    $this->reserveMachine($washerId, $booking);
                }
                if ($dryerId !== null) {
                    if ($oldDryerId && $oldDryerId !== $dryerId) {
                        $this->releaseMachine($oldDryerId, $booking->booking_code);
                    }
                    $updates['assigned_dryer_id'] = $dryerId;
                    if (! isset($updates['assigned_machine_id'])) {
                        $updates['assigned_machine_id'] = $dryerId;
                    }
                    $this->reserveMachine($dryerId, $booking);
                }
                $updates['slot_status'] = BookingSlotStatus::SLOT_SECURED;
            } elseif ($machineId !== null) {
                $targetMachine = $this->machineRepo->find($machineId);

                if ($targetMachine) {
                    if ($targetMachine->isWasher()) {
                        if ($oldWasherId && $oldWasherId !== $targetMachine->id) {
                            $this->releaseMachine($oldWasherId, $booking->booking_code);
                        }
                        $updates['assigned_washer_id'] = $targetMachine->id;
                        $updates['assigned_machine_id'] = $targetMachine->id;

                        if (in_array($booking->service_type, [BookingServiceType::WASH_AND_DRY, BookingServiceType::WASH_AND_DRY_AND_FOLD], true) && ! $booking->assigned_dryer_id) {
                            $pairedDryer = $this->machineRepo->query()->dryers()->where('stack_bay', $targetMachine->stack_bay)->where('status', MachineStatus::AVAILABLE)->first();
                            if (! $pairedDryer) {
                                $pairedDryer = $this->machineRepo->query()->dryers()->where('status', MachineStatus::AVAILABLE)->first();
                            }
                            if ($pairedDryer) {
                                $updates['assigned_dryer_id'] = $pairedDryer->id;
                                $this->reserveMachine($pairedDryer->id, $booking);
                            }
                        }
                    } elseif ($targetMachine->isDryer()) {
                        if ($oldDryerId && $oldDryerId !== $targetMachine->id) {
                            $this->releaseMachine($oldDryerId, $booking->booking_code);
                        }
                        $updates['assigned_dryer_id'] = $targetMachine->id;
                        $updates['assigned_machine_id'] = $targetMachine->id;
                    } else {
                        if ($oldMachineId && $oldMachineId !== $machineId) {
                            $this->releaseMachine($oldMachineId, $booking->booking_code);
                        }
                        $updates['assigned_machine_id'] = $machineId;
                    }
                }

                $updates['slot_status'] = BookingSlotStatus::SLOT_SECURED;

                // If booking is already in progress, start cycle; otherwise reserve machine bay
                if ($booking->status === BookingStatus::IN_PROGRESS) {
                    $this->startMachineCycle($machineId, $booking);
                } else {
                    $this->reserveMachine($machineId, $booking);
                }
            }

            if (! empty($updates)) {
                if ($booking->status === BookingStatus::PENDING && ($staffId || $machineId || $washerId || $dryerId)) {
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
    public function updateStatus(Booking $booking, BookingStatus $newStatus, ?string $notes = null, ?int $actorUserId = null, ?int $machineId = null): Booking
    {
        return DB::transaction(function () use ($booking, $newStatus, $notes, $actorUserId, $machineId) {
            $lockedBooking = $this->bookingRepo->findForUpdate($booking->id);
            if (! $lockedBooking) {
                abort(404);
            }
            $booking = $lockedBooking;
            $this->assertValidTransition($booking, $newStatus);
            $updates = ['status' => $newStatus];

            $allAssignedIds = array_values(array_unique(array_filter([
                $booking->assigned_washer_id,
                $booking->assigned_dryer_id,
                $booking->assigned_machine_id,
                $machineId,
            ])));

            if ($newStatus === BookingStatus::WASHING || ($newStatus === BookingStatus::IN_PROGRESS && $booking->service_type !== BookingServiceType::DRY)) {
                // When status advances to Washing, start washer machine timer
                $washerId = null;

                if ($machineId) {
                    $targetWasher = $this->machineRepo->findForUpdate($machineId);
                    if (! $targetWasher || ! $targetWasher->isWasher()) {
                        abort(422, 'The selected machine is not a washer.');
                    }
                    $washerId = $machineId;
                } elseif ($booking->assigned_washer_id) {
                    $washerId = $booking->assigned_washer_id;
                } elseif ($booking->assigned_machine_id) {
                    $assignedMachine = $this->machineRepo->find($booking->assigned_machine_id);
                    if ($assignedMachine && $assignedMachine->isWasher()) {
                        $washerId = $assignedMachine->id;
                    }
                }

                if (! $washerId) {
                    $anyWasher = $this->machineRepo->query()->washers()->where('status', MachineStatus::AVAILABLE)->first();
                    if ($anyWasher) {
                        $washerId = $anyWasher->id;
                    }
                }

                if (! $washerId) {
                    abort(422, 'Cannot start wash cycle: No washer bay is assigned or currently available.');
                }

                $updates['assigned_washer_id'] = $washerId;
                $booking->assigned_washer_id = $washerId;
                $this->startMachineCycle($washerId, $booking);
            } elseif ($newStatus === BookingStatus::DRYING || ($newStatus === BookingStatus::IN_PROGRESS && $booking->service_type === BookingServiceType::DRY)) {
                // When status advances to Drying:
                $dryerId = null;

                if ($machineId) {
                    $targetDryer = $this->machineRepo->findForUpdate($machineId);
                    if (! $targetDryer || ! $targetDryer->isDryer()) {
                        abort(422, 'The selected machine is not a dryer.');
                    }
                    $dryerId = $machineId;
                } elseif ($booking->assigned_dryer_id) {
                    $dryerId = $booking->assigned_dryer_id;
                } elseif ($booking->assigned_machine_id) {
                    // Only use assigned_machine_id if it is actually a DRYER! Never use a washer!
                    $assignedMachine = $this->machineRepo->find($booking->assigned_machine_id);
                    if ($assignedMachine && $assignedMachine->isDryer()) {
                        $dryerId = $assignedMachine->id;
                    }
                }

                // If still no dryer, attempt to auto-assign an available dryer (prefer same stack bay as washer)
                if (! $dryerId) {
                    $availableDryers = $this->machineRepo->query()->dryers()->where('status', MachineStatus::AVAILABLE);
                    if ($booking->assigned_washer_id) {
                        $washer = $this->machineRepo->find($booking->assigned_washer_id);
                        if ($washer && $washer->stack_bay) {
                            $sameBayDryer = (clone $availableDryers)->where('stack_bay', $washer->stack_bay)->first();
                            if ($sameBayDryer) {
                                $dryerId = $sameBayDryer->id;
                            }
                        }
                    }
                    if (! $dryerId) {
                        $anyDryer = $availableDryers->first();
                        if ($anyDryer) {
                            $dryerId = $anyDryer->id;
                        }
                    }
                }

                // If still no dryer, ABORT!
                if (! $dryerId) {
                    abort(422, 'Cannot start drying cycle: No dryer machine is assigned or currently available. Please select an available dryer.');
                }

                $updates['assigned_dryer_id'] = $dryerId;
                $booking->assigned_dryer_id = $dryerId;

                // Release washer now that clothes are moved to dryer
                $washerToRelease = $booking->assigned_washer_id;
                if (! $washerToRelease && $booking->assigned_machine_id && $booking->assigned_machine_id !== $dryerId) {
                    $assignedMachine = $this->machineRepo->find($booking->assigned_machine_id);
                    if ($assignedMachine && $assignedMachine->isWasher()) {
                        $washerToRelease = $assignedMachine->id;
                    }
                }
                if ($washerToRelease) {
                    $this->releaseMachine($washerToRelease, $booking->booking_code);
                }

                // Start dryer cycle
                $this->startMachineCycle($dryerId, $booking);
            } elseif ($newStatus === BookingStatus::FOLDING) {
                // When status advances to Folding:
                // Release dryer now that clothes are removed from dryer and being folded
                $dryerToRelease = $booking->assigned_dryer_id;
                if (! $dryerToRelease && $booking->assigned_machine_id) {
                    $assignedMachine = $this->machineRepo->find($booking->assigned_machine_id);
                    if ($assignedMachine && $assignedMachine->isDryer()) {
                        $dryerToRelease = $assignedMachine->id;
                    }
                }
                if ($dryerToRelease) {
                    $this->releaseMachine($dryerToRelease, $booking->booking_code);
                }
            } elseif ($newStatus === BookingStatus::READY_FOR_PICKUP) {
                $updates['completed_at'] = Carbon::now();
                foreach ($allAssignedIds as $mid) {
                    $this->completeMachineCycle($mid, $booking->booking_code);
                }
            } elseif ($newStatus === BookingStatus::COMPLETED) {
                if (! $booking->completed_at) {
                    $updates['completed_at'] = Carbon::now();
                }
                $updates['claimed_at'] = Carbon::now();
                $updates['payment_status'] = 'paid';

                foreach ($allAssignedIds as $mid) {
                    $this->releaseMachine($mid, $booking->booking_code);
                }
            } elseif ($newStatus === BookingStatus::CANCELLED) {
                foreach ($allAssignedIds as $mid) {
                    $this->releaseMachine($mid, $booking->booking_code);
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
            $cycleMode = $targetMachine->isDryer() ? MachineCycleMode::DRY : MachineCycleMode::WASH;
            $duration = $targetMachine->duration_minutes ?: $cycleMode->defaultDurationMinutes();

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
        if ($machine && ($machine->current_order_reference === $bookingCode || empty($machine->current_order_reference))) {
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
        $serviceType = $booking->service_type;

        $allowed = match ($current) {
            BookingStatus::PENDING => $isSelfService && $booking->assigned_machine_id
                ? [BookingStatus::ASSIGNED, BookingStatus::IN_PROGRESS, BookingStatus::WASHING, BookingStatus::DRYING, BookingStatus::CANCELLED]
                : [BookingStatus::ASSIGNED, BookingStatus::CANCELLED],
            BookingStatus::ASSIGNED => match ($serviceType) {
                BookingServiceType::DRY => [BookingStatus::DRYING, BookingStatus::IN_PROGRESS, BookingStatus::CANCELLED],
                default => [BookingStatus::WASHING, BookingStatus::IN_PROGRESS, BookingStatus::CANCELLED],
            },
            BookingStatus::WASHING, BookingStatus::IN_PROGRESS => match ($serviceType) {
                BookingServiceType::WASH => [BookingStatus::READY_FOR_PICKUP, BookingStatus::COMPLETED],
                BookingServiceType::WASH_AND_DRY => [BookingStatus::DRYING, BookingStatus::READY_FOR_PICKUP, BookingStatus::COMPLETED],
                BookingServiceType::WASH_AND_DRY_AND_FOLD => [BookingStatus::DRYING, BookingStatus::FOLDING, BookingStatus::READY_FOR_PICKUP, BookingStatus::COMPLETED],
                BookingServiceType::DRY => [BookingStatus::DRYING, BookingStatus::READY_FOR_PICKUP, BookingStatus::COMPLETED],
            },
            BookingStatus::DRYING => match ($serviceType) {
                BookingServiceType::WASH_AND_DRY_AND_FOLD => [BookingStatus::FOLDING, BookingStatus::READY_FOR_PICKUP, BookingStatus::COMPLETED],
                default => [BookingStatus::READY_FOR_PICKUP, BookingStatus::COMPLETED],
            },
            BookingStatus::FOLDING => [BookingStatus::READY_FOR_PICKUP, BookingStatus::COMPLETED],
            BookingStatus::READY_FOR_PICKUP => [BookingStatus::COMPLETED],
            BookingStatus::COMPLETED, BookingStatus::CANCELLED => [],
        };

        if (! in_array($new, $allowed, true)) {
            abort(422, "Cannot transition booking from {$current->value} to {$new->value}.");
        }
    }
}
