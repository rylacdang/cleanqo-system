<?php

namespace App\Services\Booking;

use App\Enums\BookingIntakeStatus;
use App\Enums\BookingServiceMode;
use App\Enums\BookingServiceType;
use App\Enums\BookingSlotStatus;
use App\Enums\BookingStatus;
use App\Enums\MachineStatus;
use App\Enums\MachineType;
use App\Events\BookingStatusUpdated;
use App\Jobs\AssignQueuedBookings;
use App\Models\Booking;
use App\Repositories\Booking\BookingRepositoryInterface;
use App\Repositories\Machine\MachineRepositoryInterface;
use App\Services\LoyaltyService;
use App\Services\OperationService;
use Illuminate\Support\Carbon;

class BookingService
{
    public function __construct(
        private readonly BookingRepositoryInterface $bookingRepo,
        private readonly MachineRepositoryInterface $machineRepo,
        private readonly MachineAllocator $allocator,
        private readonly MachineCycleManager $cycles,
        private readonly BookingSupplyService $supplies,
        private readonly BookingTransitionValidator $transitions,
        private readonly OperationService $operationServices,
        private readonly LoyaltyService $loyaltyServices,
        private readonly BookingCalculator $calculator
    ) {}

    /**
     * Create a new booking with automatic calculations and machine allocation.
     */
    public function createBooking(array $data, ?int $actorUserId = null, bool $startSelfServiceImmediately = true): Booking
    {
        return $this->operationServices->transaction(function () use ($data, $actorUserId, $startSelfServiceImmediately) {
            $serviceType = $this->resolveServiceType($data);
            $serviceMode = $this->resolveServiceMode($data, $serviceType);

            [$weightKg, $loadsCount] = $this->calculator->resolveWeightAndLoads($data);

            $pricePerLoad = $serviceType->pricePerLoad();
            $laundryAmount = $loadsCount * $pricePerLoad;

            $supplyResult = $this->supplies->deductForItems($data['items'] ?? null);
            $suppliesAmount = $supplyResult['amount'];
            $itemsToCreate = $supplyResult['items'];

            $totalAmount = $laundryAmount + $suppliesAmount;

            $droppedOffAt = isset($data['dropped_off_at'])
                ? Carbon::parse($data['dropped_off_at'])
                : Carbon::now();

            $estimatedPickupAt = isset($data['estimated_pickup_at']) && ! empty($data['estimated_pickup_at'])
                ? Carbon::parse($data['estimated_pickup_at'])
                : $this->calculator->calculateEstimatedPickup($serviceType, $serviceMode, $droppedOffAt);

            $staffId = ! empty($data['assigned_staff_id']) ? (int) $data['assigned_staff_id'] : null;
            $customerId = ! empty($data['customer_id']) ? (int) $data['customer_id'] : null;

            /** @var Booking $booking */
            $booking = $this->bookingRepo->create([
                'booking_code' => Booking::generateBookingCode(),
                'customer_id' => $customerId,
                'created_by_user_id' => $actorUserId,
                'queue_priority' => $this->loyaltyServices->resolvePriority($customerId, $actorUserId),
                'customer_name' => $data['customer_name'] ?? 'Walk-in Guest',
                'customer_phone' => $data['customer_phone'] ?? null,
                'assigned_staff_id' => $staffId,
                'accepted_at' => $staffId ? Carbon::now() : null,
                'service_mode' => $serviceMode,
                'service_type' => $serviceType,
                'slot_status' => BookingSlotStatus::QUEUED_WAITING,
                'status' => $staffId ? BookingStatus::ASSIGNED : BookingStatus::PENDING,
                'intake_status' => BookingIntakeStatus::CONFIRMED,
                'intake_confirmed_at' => Carbon::now(),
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

            ['washer_id' => $washerId, 'dryer_id' => $dryerId, 'machine_id' => $machineId] = $this->allocator->resolveForBooking($data, $serviceType, $booking->id);

            $primaryMachineId = $washerId ?: $dryerId ?: $machineId;
            $machinesReady = $this->allocator->hasRequiredMachines($serviceType, $washerId, $dryerId);

            [$slotStatus, $initialStatus] = $this->determineInitialState($data, $serviceMode, $primaryMachineId, $staffId, $machinesReady);

            if ($serviceMode->isSelfService() && ! $startSelfServiceImmediately) {
                $initialStatus = $staffId ? BookingStatus::ASSIGNED : BookingStatus::PENDING;
            }

            $this->bookingRepo->update($booking, [
                'assigned_washer_id' => $washerId,
                'assigned_dryer_id' => $dryerId,
                'assigned_machine_id' => $primaryMachineId,
                'slot_status' => $slotStatus,
                'status' => $initialStatus,
            ]);

            $booking->refresh();

            if (! empty($itemsToCreate)) {
                $booking->items()->createMany($itemsToCreate);
            }

            $this->startOrReserveMachines($serviceMode, $washerId, $dryerId, $primaryMachineId, $booking, $machinesReady, $startSelfServiceImmediately);

            $creationAction = $staffId !== null && $staffId === $actorUserId ? 'staff_created' : 'created';

            $this->bookingRepo->recordStatusChange($booking, $actorUserId, null, $initialStatus, $creationAction);
            BookingStatusUpdated::dispatchAfterCommit($booking);

            if ($slotStatus === BookingSlotStatus::QUEUED_WAITING) {
                AssignQueuedBookings::dispatch()->afterCommit();
            }

            return $booking;
        }, 3);
    }

    /**
     * Assign a staff member and machine to an existing booking.
     */
    public function assignStaffAndMachine(Booking $booking, ?int $staffId, ?int $machineId, ?int $actorUserId = null, ?int $washerId = null, ?int $dryerId = null): Booking
    {
        return $this->operationServices->transaction(function () use ($booking, $staffId, $machineId, $actorUserId, $washerId, $dryerId) {
            $lockedBooking = $this->bookingRepo->findForUpdate($booking->id);
            if (! $lockedBooking) {
                abort(404);
            }
            $booking = $lockedBooking;
            $this->assertIntakeConfirmed($booking);
            $updates = [];

            if ($staffId !== null) {
                $updates['assigned_staff_id'] = $staffId;
            }

            if ($washerId !== null || $dryerId !== null) {
                $updates = array_merge($updates, $this->assignWasherAndDryer($booking, $washerId, $dryerId));
            } elseif ($machineId !== null) {
                $updates = array_merge($updates, $this->assignSingleMachine($booking, $machineId));
            }

            if (! empty($updates)) {
                $previousStatus = $booking->status;
                $updates['slot_status'] = $this->allocator->hasRequiredMachines(
                    $booking->service_type,
                    $updates['assigned_washer_id'] ?? $booking->assigned_washer_id,
                    $updates['assigned_dryer_id'] ?? $booking->assigned_dryer_id,
                ) ? BookingSlotStatus::SLOT_SECURED : BookingSlotStatus::QUEUED_WAITING;

                if ($booking->status === BookingStatus::PENDING && ($staffId || $machineId || $washerId || $dryerId)) {
                    $updates['status'] = BookingStatus::ASSIGNED;
                }
                if ($staffId !== null) {
                    $updates['accepted_at'] = $booking->accepted_at ?? Carbon::now();
                }

                $this->bookingRepo->update($booking, $updates);
                if (isset($updates['status']) && $updates['status'] !== $previousStatus) {
                    $this->bookingRepo->recordStatusChange($booking, $actorUserId, $previousStatus, $updates['status'], 'admin_assignment');
                    BookingStatusUpdated::dispatchAfterCommit($booking, $previousStatus);
                }
                $booking->refresh();

                AssignQueuedBookings::dispatch()->afterCommit();
            }

            return $booking;
        });
    }

    /**
     * Fill missing washer and dryer assignments for one queued booking.
     */
    public function assignQueuedMachines(Booking $booking): ?Booking
    {
        return $this->operationServices->transaction(function () use ($booking) {
            $lockedBooking = $this->bookingRepo->findForUpdate($booking->id);
            if (! $lockedBooking || $lockedBooking->intake_status !== BookingIntakeStatus::CONFIRMED || ! in_array($lockedBooking->status, [BookingStatus::PENDING, BookingStatus::ASSIGNED, BookingStatus::WASHING, BookingStatus::IN_PROGRESS, BookingStatus::DRYING], true) || $lockedBooking->slot_status !== BookingSlotStatus::QUEUED_WAITING) {
                return null;
            }

            $allocation = $this->allocator->resolveForBooking([
                'assigned_washer_id' => $lockedBooking->assigned_washer_id,
                'assigned_dryer_id' => $lockedBooking->assigned_dryer_id,
            ], $lockedBooking->service_type, $lockedBooking->id);

            $washerId = $allocation['washer_id'];
            $dryerId = $allocation['dryer_id'];
            $updates = [];

            if ($washerId !== $lockedBooking->assigned_washer_id && $washerId !== null) {
                $updates['assigned_washer_id'] = $washerId;
                $this->cycles->reserve($washerId, $lockedBooking);
            }

            if ($dryerId !== $lockedBooking->assigned_dryer_id && $dryerId !== null) {
                $updates['assigned_dryer_id'] = $dryerId;
                $this->cycles->reserve($dryerId, $lockedBooking);
            }

            if ($this->allocator->hasRequiredMachines($lockedBooking->service_type, $washerId, $dryerId)) {
                $updates['slot_status'] = BookingSlotStatus::SLOT_SECURED;
            }

            if ((! $lockedBooking->status->isProcessing() || ! $lockedBooking->assigned_machine_id) && ($washerId !== null || $dryerId !== null)) {
                $updates['assigned_machine_id'] = $washerId ?: $dryerId;
            }

            if (! empty($updates)) {
                $this->bookingRepo->update($lockedBooking, $updates);
            }

            return $lockedBooking->refresh();
        }, 3);
    }

    /**
     * Update the booking status and manage machine release.
     */
    public function updateStatus(Booking $booking, BookingStatus $newStatus, ?string $notes = null, ?int $actorUserId = null, ?int $machineId = null, bool $requireAssignedMachine = false, bool $enforceSelfServiceStages = false, bool $onlyPending = false): Booking
    {
        return $this->operationServices->transaction(function () use ($booking, $newStatus, $notes, $actorUserId, $machineId, $requireAssignedMachine, $enforceSelfServiceStages, $onlyPending) {
            $lockedBooking = $this->bookingRepo->findForUpdate($booking->id);
            if (! $lockedBooking) {
                abort(404);
            }
            $booking = $lockedBooking;
            if ($newStatus !== BookingStatus::CANCELLED) {
                $this->assertIntakeConfirmed($booking);
            } elseif ($onlyPending && $booking->status !== BookingStatus::PENDING) {
                abort(422, 'Only pending bookings can be cancelled.');
            }
            if ($requireAssignedMachine) {
                $this->allocator->assertAssignedMachineForCycle($booking, $newStatus);
            }

            $cycleStatus = match ($booking->status) {
                BookingStatus::WASHING, BookingStatus::IN_PROGRESS => $booking->service_type === BookingServiceType::DRY
                    ? BookingStatus::DRYING : BookingStatus::WASHING,
                BookingStatus::DRYING => BookingStatus::DRYING,
                default => null,
            };

            $currentMachineId = $cycleStatus === BookingStatus::DRYING
                ? $booking->assigned_dryer_id : $booking->assigned_washer_id;
            $currentMachineId ??= $booking->assigned_machine_id;
            $currentMachine = $currentMachineId ? $this->machineRepo->findForUpdate($currentMachineId) : null;

            if ($currentMachine && $cycleStatus !== null
                && ($currentMachine->isDryer() !== ($cycleStatus === BookingStatus::DRYING))) {
                $currentMachine = null;
            }

            $restartCycle = $cycleStatus !== null
                && $newStatus === $cycleStatus
                && $currentMachine?->status === MachineStatus::RESERVED
                && $currentMachine->current_order_reference === $booking->booking_code;

            if ($cycleStatus !== null && $newStatus !== BookingStatus::CANCELLED && ! $restartCycle) {
                abort_if(
                    ($currentMachine && in_array($currentMachine->status, [MachineStatus::RESERVED, MachineStatus::MAINTENANCE, MachineStatus::OUT_OF_ORDER], true))
                        || (! $currentMachine && $booking->slot_status === BookingSlotStatus::QUEUED_WAITING),
                    422,
                    'This cycle was interrupted. Wait for a replacement machine and restart the current stage.',
                );
            }

            if (! $restartCycle) {
                $this->transitions->assertValid($booking, $newStatus);
            }

            if ($enforceSelfServiceStages && ! $restartCycle) {
                $this->transitions->assertSelfServiceValid($booking, $newStatus);
            }
            $updates = ['status' => $newStatus];

            $allAssignedIds = array_values(array_unique(array_filter([
                $booking->assigned_washer_id,
                $booking->assigned_dryer_id,
                $booking->assigned_machine_id,
                $machineId,
            ])));

            if ($newStatus === BookingStatus::WASHING || ($newStatus === BookingStatus::IN_PROGRESS && $booking->service_type !== BookingServiceType::DRY)) {
                // When status advances to Washing, start washer machine timer
                $updates = array_merge($updates, $this->beginWashing($booking, $machineId));
            } elseif ($newStatus === BookingStatus::DRYING || ($newStatus === BookingStatus::IN_PROGRESS && $booking->service_type === BookingServiceType::DRY)) {
                // When status advances to Drying
                $updates = array_merge($updates, $this->beginDrying($booking, $machineId));
            } elseif ($newStatus === BookingStatus::FOLDING) {
                // When status advances to Folding
                $this->releaseDryerForFolding($booking);
            } elseif ($newStatus === BookingStatus::READY_FOR_PICKUP) {
                $updates['completed_at'] = Carbon::now();
                foreach ($allAssignedIds as $mid) {
                    $this->cycles->complete($mid, $booking->booking_code);
                }
            } elseif ($newStatus === BookingStatus::COMPLETED) {
                if (! $booking->completed_at) {
                    $updates['completed_at'] = Carbon::now();
                }
                $updates['claimed_at'] = Carbon::now();
                $updates['payment_status'] = 'paid';

                foreach ($allAssignedIds as $mid) {
                    $this->cycles->release($mid, $booking->booking_code);
                }
            } elseif ($newStatus === BookingStatus::CANCELLED) {
                foreach ($allAssignedIds as $mid) {
                    $this->cycles->release($mid, $booking->booking_code);
                }

                // Restore inventory stock for attached supplies if previously not cancelled
                if ($booking->status !== BookingStatus::CANCELLED && $booking->intake_status === BookingIntakeStatus::CONFIRMED) {
                    $this->supplies->restockForBooking($booking);
                }
            }

            if (in_array($newStatus, [BookingStatus::WASHING, BookingStatus::DRYING, BookingStatus::IN_PROGRESS], true)) {
                $updates['slot_status'] = $this->allocator->hasRequiredMachines(
                    $booking->service_type,
                    $updates['assigned_washer_id'] ?? $booking->assigned_washer_id,
                    $updates['assigned_dryer_id'] ?? $booking->assigned_dryer_id,
                ) ? BookingSlotStatus::SLOT_SECURED : BookingSlotStatus::QUEUED_WAITING;
            }

            $previousStatus = $booking->status;
            $this->bookingRepo->update($booking, $updates);
            $this->bookingRepo->recordStatusChange($booking, $actorUserId, $previousStatus, $newStatus, $restartCycle ? 'machine_cycle_restarted' : 'status_updated', $notes);
            BookingStatusUpdated::dispatchAfterCommit($booking, $previousStatus);
            $booking->refresh();

            if ($newStatus === BookingStatus::COMPLETED) {
                $this->loyaltyServices->awardCompletedBooking($booking, $actorUserId);
            }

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

        return $this->updateStatus($booking, BookingStatus::CANCELLED, $reason, $actorUserId, onlyPending: true);
    }

    /**
     * Advance the status of a self-service booking owned by the customer.
     */
    public function updateSelfServiceStatus(Booking $booking, BookingStatus $newStatus, ?string $notes = null, ?int $actorUserId = null): Booking
    {
        if (! $booking->service_mode->isSelfService()) {
            abort(422, 'Only self-service bookings can be updated by customers.');
        }

        return $this->updateStatus(
            $booking,
            $newStatus,
            $notes ?? 'Self-service status updated by customer.',
            $actorUserId,
            requireAssignedMachine: true,
            enforceSelfServiceStages: true,
        );
    }

    /**
     * Atomically claim an unassigned drop-off booking for a staff member.
     */
    public function claimBooking(Booking $booking, int $staffId): Booking
    {
        return $this->operationServices->transaction(function () use ($booking, $staffId) {
            $lockedBooking = $this->bookingRepo->findForUpdate($booking->id);
            if (! $lockedBooking) {
                abort(404);
            }

            $this->assertIntakeConfirmed($lockedBooking);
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
            BookingStatusUpdated::dispatchAfterCommit($lockedBooking, BookingStatus::PENDING);

            return $lockedBooking->refresh();
        });
    }

    /**
     * Prevent machine assignment or processing before staff confirms intake.
     */
    private function assertIntakeConfirmed(Booking $booking): void
    {
        if ($booking->intake_status !== BookingIntakeStatus::CONFIRMED) {
            abort(422, 'Receive and weigh the laundry before processing.');
        }
    }

    /**
     * Pick the laundry service type from the request, defaulting to wash-dry-fold.
     */
    private function resolveServiceType(array $data): BookingServiceType
    {
        return isset($data['service_type'])
            ? ($data['service_type'] instanceof BookingServiceType
                ? $data['service_type']
                : BookingServiceType::from($data['service_type']))
            : BookingServiceType::WASH_AND_DRY_AND_FOLD;
    }

    /**
     * Pick drop-off or self-service mode, defaulting based on the service type.
     */
    private function resolveServiceMode(array $data, BookingServiceType $serviceType): BookingServiceMode
    {
        return isset($data['service_mode'])
            ? ($data['service_mode'] instanceof BookingServiceMode
                ? $data['service_mode']
                : (BookingServiceMode::tryFrom($data['service_mode']) ?? BookingServiceMode::DROP_OFF))
            : ($serviceType === BookingServiceType::WASH_AND_DRY_AND_FOLD ? BookingServiceMode::DROP_OFF : BookingServiceMode::SELF_SERVICE);
    }

    /**
     * Decide the slot and booking status for a new booking.
     */
    private function determineInitialState(array $data, BookingServiceMode $serviceMode, ?int $primaryMachineId, ?int $staffId, bool $machinesReady): array
    {
        // Check if a machine slot is available and selected
        $slotStatus = BookingSlotStatus::QUEUED_WAITING;
        $initialStatus = BookingStatus::PENDING;

        if ($primaryMachineId && $machinesReady) {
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
            $initialStatus = ($serviceMode->isSelfService() && $primaryMachineId && $machinesReady)
                ? BookingStatus::IN_PROGRESS
                : BookingStatus::ASSIGNED;
            if ($primaryMachineId && $machinesReady) {
                $slotStatus = BookingSlotStatus::SLOT_SECURED;
            }
        }

        if (! $machinesReady) {
            $slotStatus = BookingSlotStatus::QUEUED_WAITING;
        }

        return [$slotStatus, $initialStatus];
    }

    /**
     * Start the machine timer for self-service, or reserve the bay for drop-off.
     */
    private function startOrReserveMachines(BookingServiceMode $serviceMode, ?int $washerId, ?int $dryerId, ?int $primaryMachineId, Booking $booking, bool $machinesReady, bool $startSelfServiceImmediately): void
    {
        if ($serviceMode->isSelfService() && $machinesReady && $startSelfServiceImmediately) {
            if ($washerId) {
                $this->cycles->start($washerId, $booking);
                if ($dryerId) {
                    $this->cycles->reserve($dryerId, $booking);
                }
            } elseif ($dryerId) {
                $this->cycles->start($dryerId, $booking);
            } elseif ($primaryMachineId) {
                $this->cycles->start($primaryMachineId, $booking);
            }
        } else {
            if ($washerId) {
                $this->cycles->reserve($washerId, $booking);
            }
            if ($dryerId) {
                $this->cycles->reserve($dryerId, $booking);
            }
            if (! $washerId && ! $dryerId && $primaryMachineId) {
                $this->cycles->reserve($primaryMachineId, $booking);
            }
        }
    }

    /**
     * Swap the washer and/or dryer on a booking, releasing replaced bays.
     */
    private function assignWasherAndDryer(Booking $booking, ?int $washerId, ?int $dryerId): array
    {
        $updates = [];
        $oldWasherId = $booking->assigned_washer_id;
        $oldDryerId = $booking->assigned_dryer_id;

        if ($washerId !== null) {
            $this->allocator->assertCompatibleMachine($washerId, $booking->service_type, MachineType::WASHER);
            if ($oldWasherId && $oldWasherId !== $washerId) {
                $this->cycles->release($oldWasherId, $booking->booking_code);
            }
            $updates['assigned_washer_id'] = $washerId;
            $updates['assigned_machine_id'] = $washerId;
            $this->cycles->reserve($washerId, $booking);
        }
        if ($dryerId !== null) {
            $this->allocator->assertCompatibleMachine($dryerId, $booking->service_type, MachineType::DRYER);
            if ($oldDryerId && $oldDryerId !== $dryerId) {
                $this->cycles->release($oldDryerId, $booking->booking_code);
            }
            $updates['assigned_dryer_id'] = $dryerId;
            if (! isset($updates['assigned_machine_id'])) {
                $updates['assigned_machine_id'] = $dryerId;
            }
            $this->cycles->reserve($dryerId, $booking);
        }
        $updates['slot_status'] = BookingSlotStatus::SLOT_SECURED;

        return $updates;
    }

    /**
     * Point a booking at a single machine bay, auto-pairing a dryer for washers.
     */
    private function assignSingleMachine(Booking $booking, int $machineId): array
    {
        $updates = [];
        $oldMachineId = $booking->assigned_machine_id;
        $oldWasherId = $booking->assigned_washer_id;
        $oldDryerId = $booking->assigned_dryer_id;

        $targetMachine = $this->allocator->assertCompatibleMachine($machineId, $booking->service_type);

        if ($targetMachine) {
            if ($targetMachine->isWasher()) {
                if ($oldWasherId && $oldWasherId !== $targetMachine->id) {
                    $this->cycles->release($oldWasherId, $booking->booking_code);
                }
                $updates['assigned_washer_id'] = $targetMachine->id;
                $updates['assigned_machine_id'] = $targetMachine->id;

                if (in_array($booking->service_type, [BookingServiceType::WASH_AND_DRY, BookingServiceType::WASH_AND_DRY_AND_FOLD], true) && ! $booking->assigned_dryer_id) {
                    $pairedDryer = $this->allocator->findPairedDryer($targetMachine, $booking->id);
                    if ($pairedDryer) {
                        $updates['assigned_dryer_id'] = $pairedDryer->id;
                        $this->cycles->reserve($pairedDryer->id, $booking);
                    }
                }
            } elseif ($targetMachine->isDryer()) {
                if ($oldDryerId && $oldDryerId !== $targetMachine->id) {
                    $this->cycles->release($oldDryerId, $booking->booking_code);
                }
                $updates['assigned_dryer_id'] = $targetMachine->id;
                $updates['assigned_machine_id'] = $targetMachine->id;
            } else {
                if ($oldMachineId && $oldMachineId !== $machineId) {
                    $this->cycles->release($oldMachineId, $booking->booking_code);
                }
                $updates['assigned_machine_id'] = $machineId;
            }
        }

        $updates['slot_status'] = BookingSlotStatus::SLOT_SECURED;

        // If booking is already in progress, start cycle; otherwise reserve machine bay
        if ($booking->status === BookingStatus::IN_PROGRESS) {
            $this->cycles->start($machineId, $booking);
        } else {
            $this->cycles->reserve($machineId, $booking);
        }

        return $updates;
    }

    /**
     * Resolve the washer and start its cycle for the washing step.
     */
    private function beginWashing(Booking $booking, ?int $machineId): array
    {
        $washerId = $this->allocator->resolveWasherForCycle($booking, $machineId);

        $updates = ['assigned_washer_id' => $washerId];
        $booking->assigned_washer_id = $washerId;
        $this->cycles->start($washerId, $booking);

        return $updates;
    }

    /**
     * Move the load to the dryer, freeing the washer, and start drying.
     */
    private function beginDrying(Booking $booking, ?int $machineId): array
    {
        $dryerId = $this->allocator->resolveDryerForCycle($booking, $machineId);

        $updates = ['assigned_dryer_id' => $dryerId];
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
            $this->cycles->release($washerToRelease, $booking->booking_code);
        }

        // Start dryer cycle
        $this->cycles->start($dryerId, $booking);

        return $updates;
    }

    /**
     * Release dryer now that clothes are removed from dryer and being folded.
     */
    private function releaseDryerForFolding(Booking $booking): void
    {
        $dryerToRelease = $booking->assigned_dryer_id;

        if (! $dryerToRelease && $booking->assigned_machine_id) {
            $assignedMachine = $this->machineRepo->find($booking->assigned_machine_id);
            if ($assignedMachine && $assignedMachine->isDryer()) {
                $dryerToRelease = $assignedMachine->id;
            }
        }

        if ($dryerToRelease) {
            $this->cycles->release($dryerToRelease, $booking->booking_code);
        }
    }
}
