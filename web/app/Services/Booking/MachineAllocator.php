<?php

namespace App\Services\Booking;

use App\Enums\BookingServiceType;
use App\Enums\BookingStatus;
use App\Enums\MachineStatus;
use App\Enums\MachineType;
use App\Models\Booking;
use App\Models\Machine;
use App\Repositories\Booking\BookingRepositoryInterface;
use App\Repositories\Machine\MachineRepositoryInterface;

class MachineAllocator
{
    public function __construct(
        private readonly MachineRepositoryInterface $machineRepo,
        private readonly BookingRepositoryInterface $bookingRepo
    ) {}

    /**
     * Resolve washer / dryer / machine ids for a NEW booking.
     */
    public function resolveForBooking(array $data, BookingServiceType $serviceType, ?int $bookingId = null): array
    {
        $washerId = ! empty($data['assigned_washer_id']) ? (int) $data['assigned_washer_id'] : null;
        $dryerId = ! empty($data['assigned_dryer_id']) ? (int) $data['assigned_dryer_id'] : null;
        $machineId = ! empty($data['assigned_machine_id']) ? (int) $data['assigned_machine_id'] : null;

        if ($machineId && ! $washerId && ! $dryerId) {
            $m = $this->assertCompatibleMachine($machineId, $serviceType);
            if ($m) {
                if ($m->isWasher()) {
                    $washerId = $m->id;
                    if (in_array($serviceType, [BookingServiceType::WASH_AND_DRY, BookingServiceType::WASH_AND_DRY_AND_FOLD], true)) {
                        $pairedDryer = $this->findPairedDryer($m, $bookingId);
                        if ($pairedDryer) {
                            $dryerId = $pairedDryer->id;
                        }
                    }
                } elseif ($m->isDryer()) {
                    $dryerId = $m->id;
                }
            }
        }

        if ($washerId) {
            $washer = $this->machineRepo->findForUpdate($washerId);
            if (! $washer || ! $washer->isWasher() || ! $serviceType->requiresWasher()) {
                abort(422, 'The selected washer is not compatible with this service.');
            }
        }

        if ($dryerId) {
            $dryer = $this->machineRepo->findForUpdate($dryerId);
            if (! $dryer || ! $dryer->isDryer() || ! $serviceType->requiresDryer()) {
                abort(422, 'The selected dryer is not compatible with this service.');
            }
        }

        if ($washerId && ! $dryerId && $this->requiresDryer($serviceType)) {
            $washer = $this->machineRepo->find($washerId);
            if ($washer) {
                $pairedDryer = $this->findPairedDryer($washer, $bookingId);
                if ($pairedDryer) {
                    $dryerId = $pairedDryer->id;
                }
            }
        }

        if ($dryerId && ! $washerId && $this->requiresWasher($serviceType)) {
            $dryer = $this->machineRepo->find($dryerId);
            if ($dryer) {
                $pairedWasher = $this->findPairedWasher($dryer, $bookingId);
                if ($pairedWasher) {
                    $washerId = $pairedWasher->id;
                }
            }
        }

        // Auto-assign available washer and/or dryer if requested (e.g. AI booking) and no machines specified
        if (! $machineId) {
            $availableWasher = null;

            if ($this->requiresWasher($serviceType) && ! $washerId) {
                $availableWasher = $this->findAvailableForBooking(MachineType::WASHER, $bookingId);
                if ($availableWasher) {
                    $washerId = $availableWasher->id;
                }
            }

            if ($this->requiresDryer($serviceType) && ! $dryerId) {
                $pairedDryer = null;
                if (isset($availableWasher) && $availableWasher) {
                    $pairedDryer = $this->findAvailableForBooking(MachineType::DRYER, $bookingId, $availableWasher->stack_bay);
                }
                if (! $pairedDryer) {
                    $pairedDryer = $this->findAvailableForBooking(MachineType::DRYER, $bookingId);
                }
                if ($pairedDryer) {
                    $dryerId = $pairedDryer->id;
                }
            }
        }

        return [
            'washer_id' => $washerId,
            'dryer_id' => $dryerId,
            'machine_id' => $machineId,
        ];
    }

    /**
     * Available dryer in the same stack bay as the washer, otherwise any available dryer.
     */
    public function findPairedDryer(Machine $washer, ?int $bookingId = null): ?Machine
    {
        $pairedDryer = $this->findAvailableForBooking(MachineType::DRYER, $bookingId, $washer->stack_bay);
        if (! $pairedDryer) {
            $pairedDryer = $this->findAvailableForBooking(MachineType::DRYER, $bookingId);
        }

        return $pairedDryer;
    }

    /**
     * Available washer in the same stack bay as the dryer, otherwise any available washer.
     */
    public function findPairedWasher(Machine $dryer, ?int $bookingId = null): ?Machine
    {
        $pairedWasher = $this->findAvailableForBooking(MachineType::WASHER, $bookingId, $dryer->stack_bay);
        if (! $pairedWasher) {
            $pairedWasher = $this->findAvailableForBooking(MachineType::WASHER, $bookingId);
        }

        return $pairedWasher;
    }

    /**
     * Resolve which washer to use when a booking advances to Washing / In Progress.
     */
    public function resolveWasherForCycle(Booking $booking, ?int $machineId): int
    {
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

        return $washerId;
    }

    /**
     * Keep staff cycle starts queued until the required machine is assigned.
     */
    public function assertAssignedMachineForCycle(Booking $booking, BookingStatus $status): void
    {
        if (! in_array($status, [BookingStatus::WASHING, BookingStatus::DRYING, BookingStatus::IN_PROGRESS], true)) {
            return;
        }

        $type = $status === BookingStatus::DRYING || ($status === BookingStatus::IN_PROGRESS && $booking->service_type === BookingServiceType::DRY)
            ? MachineType::DRYER
            : MachineType::WASHER;
        $assignedId = $type === MachineType::WASHER ? $booking->assigned_washer_id : $booking->assigned_dryer_id;

        if ($assignedId) {
            return;
        }

        if ($booking->assigned_machine_id) {
            $machine = $this->machineRepo->find($booking->assigned_machine_id);
            if ($machine && $machine->type === $type) {
                return;
            }
        }

        abort(422, "Waiting for an assigned {$type->value}. Please wait for machine assignment before starting this cycle.");
    }

    /**
     * Resolve which dryer to use when a booking advances to Drying (or In Progress for DRY-only).
     */
    public function resolveDryerForCycle(Booking $booking, ?int $machineId): int
    {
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

        return $dryerId;
    }

    /**
     * Check whether all machine types required by a service are assigned.
     */
    public function hasRequiredMachines(BookingServiceType $serviceType, ?int $washerId, ?int $dryerId): bool
    {
        return (! $this->requiresWasher($serviceType) || $washerId !== null)
            && (! $this->requiresDryer($serviceType) || $dryerId !== null);
    }

    /**
     * Validate a selected machine against its service and optional required type.
     */
    public function assertCompatibleMachine(int $machineId, BookingServiceType $serviceType, ?MachineType $type = null): Machine
    {
        $machine = $this->machineRepo->findForUpdate($machineId);

        if (! $machine || ($type !== null && $machine->type !== $type)
            || ($machine->isWasher() && ! $serviceType->requiresWasher())
            || ($machine->isDryer() && ! $serviceType->requiresDryer())) {
            abort(422, 'The selected machine is not compatible with this service.');
        }

        return $machine;
    }

    /**
     * Check whether the service requires a washer.
     */
    private function requiresWasher(BookingServiceType $serviceType): bool
    {
        return $serviceType->requiresWasher();
    }

    /**
     * Check whether the service requires a dryer.
     */
    private function requiresDryer(BookingServiceType $serviceType): bool
    {
        return $serviceType->requiresDryer();
    }

    /**
     * Select a machine without bypassing older bookings waiting for its type.
     */
    private function findAvailableForBooking(MachineType $type, ?int $bookingId, ?int $stackBay = null): ?Machine
    {
        $machine = $this->machineRepo->findAvailableForUpdate($type, $stackBay);

        if ($machine && $this->bookingRepo->hasEarlierMachineWaiter($type, $bookingId)) {
            return null;
        }

        return $machine;
    }
}
