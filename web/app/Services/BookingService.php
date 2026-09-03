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
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

class BookingService
{
    /**
     * Construct service with injected repositories.
     */
    public function __construct(
        private readonly BookingRepositoryInterface $bookingRepo,
        private readonly MachineRepositoryInterface $machineRepo
    ) {}

    /**
     * Create a new booking with automatic pricing, turnaround calculation, and slot allocation.
     */
    public function createBooking(array $data, ?int $actorUserId = null): Booking
    {
        return DB::transaction(function () use ($data) {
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
            $totalAmount = $loadsCount * $pricePerLoad;

            $droppedOffAt = isset($data['dropped_off_at'])
                ? Carbon::parse($data['dropped_off_at'])
                : Carbon::now();

            $estimatedPickupAt = isset($data['estimated_pickup_at']) && ! empty($data['estimated_pickup_at'])
                ? Carbon::parse($data['estimated_pickup_at'])
                : $this->calculateEstimatedPickup($serviceType, $serviceMode, $droppedOffAt);

            $machineId = ! empty($data['assigned_machine_id']) ? (int) $data['assigned_machine_id'] : null;
            $employeeId = ! empty($data['assigned_employee_id']) ? (int) $data['assigned_employee_id'] : null;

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
                        : ($employeeId ? BookingStatus::ASSIGNED : BookingStatus::PENDING);
                }
            } elseif ($serviceMode->isDropOff() && ! empty($data['has_available_slot'])) {
                // Drop-off with slot secured at counter
                $slotStatus = BookingSlotStatus::SLOT_SECURED;
                $initialStatus = $employeeId ? BookingStatus::ASSIGNED : BookingStatus::PENDING;
            }

            /** @var Booking $booking */
            $booking = $this->bookingRepo->create([
                'booking_code' => Booking::generateBookingCode(),
                'customer_id' => ! empty($data['customer_id']) ? (int) $data['customer_id'] : null,
                'customer_name' => $data['customer_name'] ?? 'Walk-in Guest',
                'customer_phone' => $data['customer_phone'] ?? null,
                'assigned_employee_id' => $employeeId,
                'assigned_machine_id' => $machineId,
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

            // If machine bay is selected:
            // Self-service immediately starts the cycle timer; Drop-off reserves/holds the machine bay for staff
            if ($machineId) {
                if ($serviceMode->isSelfService()) {
                    $this->startMachineCycle($machineId, $booking);
                } else {
                    $this->reserveMachine($machineId, $booking);
                }
            }

            return $booking;
        });
    }

    /**
     * Assign employee staff and machine unit to an existing booking.
     */
    public function assignEmployeeAndMachine(
        Booking $booking,
        ?int $employeeId,
        ?int $machineId,
        ?int $actorUserId = null
    ): Booking {
        return DB::transaction(function () use ($booking, $employeeId, $machineId) {
            $updates = [];

            if ($employeeId !== null) {
                $updates['assigned_employee_id'] = $employeeId;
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
                if ($booking->status === BookingStatus::PENDING && ($employeeId || $machineId)) {
                    $updates['status'] = BookingStatus::ASSIGNED;
                }

                $this->bookingRepo->update($booking, $updates);
                $booking->refresh();
            }

            return $booking;
        });
    }

    /**
     * Update booking lifecycle status and completion timestamps.
     */
    public function updateStatus(
        Booking $booking,
        BookingStatus $newStatus,
        ?string $notes = null,
        ?int $actorUserId = null
    ): Booking {
        return DB::transaction(function () use ($booking, $newStatus) {
            $updates = ['status' => $newStatus];

            if ($newStatus === BookingStatus::IN_PROGRESS) {
                // When status advances to In Progress, start the physical machine timer
                if ($booking->assigned_machine_id) {
                    $this->startMachineCycle($booking->assigned_machine_id, $booking);
                }
            } elseif ($newStatus === BookingStatus::READY_FOR_PICKUP) {
                $updates['completed_at'] = Carbon::now();
                // Release machine back to available
                if ($booking->assigned_machine_id) {
                    $this->releaseMachine($booking->assigned_machine_id, $booking->booking_code);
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
            }

            $this->bookingRepo->update($booking, $updates);
            $booking->refresh();

            return $booking;
        });
    }

    /**
     * Calculate default estimated pickup timestamp based on business rules.
     */
    public function calculateEstimatedPickup(
        BookingServiceType $serviceType,
        BookingServiceMode|string|null $serviceMode = null,
        ?Carbon $bookingTime = null
    ): Carbon {
        $time = $bookingTime ? $bookingTime->copy() : Carbon::now();

        $mode = $serviceMode instanceof BookingServiceMode
            ? $serviceMode
            : (is_string($serviceMode) ? BookingServiceMode::tryFrom($serviceMode) : null);

        $isSelfService = $mode ? $mode->isSelfService() : $serviceType->isSelfService();

        if ($isSelfService) {
            return $time->addMinutes($serviceType->defaultDurationMinutes());
        }

        // Drop-off logic (Scheduled pickup: 4:30 PM same day if morning, 10:30 AM next day if afternoon)
        if ($time->hour < 12) {
            return $time->copy()->setTime(16, 30, 0);
        }

        return $time->copy()->addDay()->setTime(10, 30, 0);
    }

    /**
     * Reserve a machine for a booking (marks machine as in use / reserved so no one else takes it, but timer is not running).
     */
    private function reserveMachine(int $machineId, Booking $booking): void
    {
        /** @var Machine|null $targetMachine */
        $targetMachine = $this->machineRepo->find($machineId);
        if ($targetMachine && $targetMachine->status === MachineStatus::AVAILABLE) {
            $this->machineRepo->update($machineId, [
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
        $targetMachine = $this->machineRepo->find($machineId);
        if ($targetMachine) {
            $cycleMode = match ($booking->service_type) {
                BookingServiceType::WASH => MachineCycleMode::WASH,
                BookingServiceType::DRY => MachineCycleMode::DRY,
                BookingServiceType::WASH_AND_DRY => MachineCycleMode::WASH_AND_DRY,
                BookingServiceType::WASH_AND_DRY_AND_FOLD => MachineCycleMode::WASH_AND_DRY_AND_FOLD,
            };
            $duration = $cycleMode->defaultDurationMinutes();

            $this->machineRepo->update($machineId, [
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
     * Release a machine back to available status when booking completes or cycle finishes.
     */
    private function releaseMachine(int $machineId, string $bookingCode): void
    {
        /** @var Machine|null $machine */
        $machine = $this->machineRepo->find($machineId);
        if ($machine && $machine->current_order_reference === $bookingCode) {
            $this->machineRepo->update($machineId, [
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
}
