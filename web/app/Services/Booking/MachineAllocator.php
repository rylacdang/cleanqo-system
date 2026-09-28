<?php

namespace App\Services\Booking;

use App\Enums\BookingServiceType;
use App\Enums\MachineStatus;
use App\Models\Booking;
use App\Models\Machine;
use App\Repositories\Machine\MachineRepositoryInterface;

class MachineAllocator
{
    public function __construct(
        private readonly MachineRepositoryInterface $machineRepo
    ) {}

    /**
     * Resolve washer / dryer / machine ids for a NEW booking.
     */
    public function resolveForBooking(array $data, BookingServiceType $serviceType): array
    {
        $washerId = ! empty($data['assigned_washer_id']) ? (int) $data['assigned_washer_id'] : null;
        $dryerId = ! empty($data['assigned_dryer_id']) ? (int) $data['assigned_dryer_id'] : null;
        $machineId = ! empty($data['assigned_machine_id']) ? (int) $data['assigned_machine_id'] : null;

        if ($machineId && ! $washerId && ! $dryerId) {
            $m = $this->machineRepo->find($machineId);
            if ($m) {
                if ($m->isWasher()) {
                    $washerId = $m->id;
                    if (in_array($serviceType, [BookingServiceType::WASH_AND_DRY, BookingServiceType::WASH_AND_DRY_AND_FOLD], true)) {
                        $pairedDryer = $this->findPairedDryer($m);
                        if ($pairedDryer) {
                            $dryerId = $pairedDryer->id;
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
                $pairedDryer = $this->findPairedDryer($washer);
                if ($pairedDryer) {
                    $dryerId = $pairedDryer->id;
                }
            }
        }

        if ($dryerId && ! $washerId && in_array($serviceType, [BookingServiceType::WASH_AND_DRY, BookingServiceType::WASH_AND_DRY_AND_FOLD], true)) {
            $dryer = $this->machineRepo->find($dryerId);
            if ($dryer) {
                $pairedWasher = $this->findPairedWasher($dryer);
                if ($pairedWasher) {
                    $washerId = $pairedWasher->id;
                }
            }
        }

        // Auto-assign available washer and/or dryer if requested (e.g. AI booking) and no machines specified
        $shouldAutoAssign = ! empty($data['auto_assign_machines']);
        if ($shouldAutoAssign && ! $washerId && ! $dryerId && ! $machineId) {
            $availableWasher = null;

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

        return [
            'washer_id' => $washerId,
            'dryer_id' => $dryerId,
            'machine_id' => $machineId,
        ];
    }

    /**
     * Available dryer in the same stack bay as the washer, otherwise any available dryer.
     */
    public function findPairedDryer(Machine $washer): ?Machine
    {
        $pairedDryer = $this->machineRepo->query()->dryers()->where('stack_bay', $washer->stack_bay)->where('status', MachineStatus::AVAILABLE)->first();
        if (! $pairedDryer) {
            $pairedDryer = $this->machineRepo->query()->dryers()->where('status', MachineStatus::AVAILABLE)->first();
        }

        return $pairedDryer;
    }

    /**
     * Available washer in the same stack bay as the dryer, otherwise any available washer.
     */
    public function findPairedWasher(Machine $dryer): ?Machine
    {
        $pairedWasher = $this->machineRepo->query()->washers()->where('stack_bay', $dryer->stack_bay)->where('status', MachineStatus::AVAILABLE)->first();
        if (! $pairedWasher) {
            $pairedWasher = $this->machineRepo->query()->washers()->where('status', MachineStatus::AVAILABLE)->first();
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
}
