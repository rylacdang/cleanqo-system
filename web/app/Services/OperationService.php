<?php

namespace App\Services;

use App\Enums\BookingIntakeStatus;
use App\Enums\BookingStatus;
use App\Enums\MachineStatus;
use App\Events\OperationStatusChanged;
use App\Exceptions\OperationsPausedException;
use App\Jobs\AssignQueuedBookings;
use App\Models\Booking;
use App\Models\OperationStatus;
use App\Models\User;
use App\Repositories\Booking\BookingRepositoryInterface;
use App\Repositories\Machine\MachineRepositoryInterface;
use App\Repositories\Operation\OperationRepositoryInterface;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Throwable;

class OperationService
{
    public function __construct(
        private readonly OperationRepositoryInterface $operationRepo,
        private readonly MachineRepositoryInterface $machineRepo,
        private readonly BookingRepositoryInterface $bookingRepo,
    ) {}

    /**
     * Lock operation status before writes; allow paused customer reviews explicitly.
     *
     * @template T
     *
     * @param  callable(): T  $callback
     * @param  int<1, max>  $attempts
     * @return T
     */
    public function transaction(callable $callback, int $attempts = 3, bool $allowPaused = false): mixed
    {
        return DB::transaction(function () use ($callback, $allowPaused) {
            if (! $this->operationRepo->status(lock: true)->is_open && ! $allowPaused) {
                throw new OperationsPausedException;
            }

            return $callback();
        }, $attempts);
    }

    /**
     * Pause app cycles and booking actions during an interruption.
     */
    public function close(int $actorId): OperationStatus
    {
        return DB::transaction(function () use ($actorId) {
            $state = $this->operationRepo->status(lock: true);

            if (! $state->is_open) {
                return $state;
            }

            $this->machineRepo->syncExpiredCycles();
            $closedAt = now();

            foreach ($this->operationRepo->machinesForUpdate(MachineStatus::RUNNING->value) as $machine) {
                $remaining = $machine->current_cycle_ends_at
                    ? max(0, (int) ceil($closedAt->diffInSeconds($machine->current_cycle_ends_at, false)))
                    : max(0, (int) $machine->current_cycle_duration_minutes * 60);

                $this->machineRepo->update($machine, [
                    'status' => MachineStatus::PAUSED,
                    'paused_at' => $closedAt,
                    'paused_remaining_seconds' => $remaining,
                ]);

                $this->operationRepo->recordCycleChange($machine, MachineStatus::RUNNING->value, 'cycle_paused', $actorId);
            }

            $this->operationRepo->flagDelayedPickups();
            $this->operationRepo->recordClosure($actorId);

            $this->operationRepo->update($state, [
                'is_open' => false,
                'closed_at' => $closedAt,
                'changed_by_user_id' => $actorId,
                'version' => $state->version + 1,
            ]);

            $this->broadcastAfterCommit($state);

            return $state;
        }, 3);
    }

    /**
     * Resume the saved cycles and queued assignments without restarting bookings.
     */
    public function reopen(int $actorId): OperationStatus
    {
        return DB::transaction(function () use ($actorId) {
            $state = $this->operationRepo->status(lock: true);

            if ($state->is_open) {
                return $state;
            }

            $resumedAt = now();

            foreach ($this->operationRepo->machinesForUpdate(MachineStatus::PAUSED->value) as $machine) {
                $pauseSeconds = $machine->paused_at
                    ? max(0, (int) $machine->paused_at->diffInSeconds($resumedAt))
                    : 0;

                $this->machineRepo->update($machine, [
                    'status' => MachineStatus::RUNNING,
                    'current_cycle_started_at' => $machine->current_cycle_started_at?->copy()->addSeconds($pauseSeconds),
                    'current_cycle_ends_at' => $resumedAt->copy()->addSeconds($machine->paused_remaining_seconds ?? 0),
                    'paused_at' => null,
                    'paused_remaining_seconds' => null,
                ]);

                $this->operationRepo->recordCycleChange($machine, MachineStatus::PAUSED->value, 'cycle_resumed', $actorId);
            }

            $this->operationRepo->recordReopening($actorId);

            $this->operationRepo->update($state, [
                'is_open' => true,
                'closed_at' => null,
                'changed_by_user_id' => $actorId,
                'version' => $state->version + 1,
            ]);

            AssignQueuedBookings::dispatch()->afterCommit();

            $this->broadcastAfterCommit($state);

            return $state;
        }, 3);
    }

    /**
     * Confirm or revise a delayed pickup estimate after reopening.
     */
    public function reviewPickup(Booking $booking, ?string $estimate, User $actor): Booking
    {
        return $this->transaction(function () use ($booking, $estimate, $actor) {
            $locked = $this->bookingRepo->findForUpdate($booking->id);

            abort_unless($locked !== null, 404);

            Gate::forUser($actor)->authorize('reviewPickup', $locked);

            $actorId = $actor->id;

            abort_unless(
                $locked->intake_status === BookingIntakeStatus::CONFIRMED,
                422,
                'Receive and weigh the laundry before reviewing pickup.',
            );

            abort_if(
                $estimate === null && $locked->estimated_pickup_at === null,
                422,
                'Enter a pickup estimate before confirming.',
            );

            abort_unless($locked->pickup_delayed, 422, 'This pickup estimate does not need review.');

            abort_if(
                in_array($locked->status, [BookingStatus::COMPLETED, BookingStatus::CANCELLED], true),
                422,
                'This booking is no longer active.',
            );

            $this->bookingRepo->update($locked, [
                'estimated_pickup_at' => $estimate ? Carbon::parse($estimate) : $locked->estimated_pickup_at,
                'pickup_delayed' => false,
                'pickup_reviewed_at' => now(),
                'pickup_reviewed_by_user_id' => $actorId,
            ]);

            $this->bookingRepo->recordStatusChange(
                $locked,
                $actorId,
                $locked->status,
                $locked->status,
                'pickup_reviewed',
                'Pickup estimate reviewed after shop interruption.',
            );

            $state = $this->operationRepo->status();

            $this->operationRepo->update($state, ['version' => $state->version + 1]);

            $this->broadcastAfterCommit($state);

            return $locked->refresh();
        });
    }

    /**
     * Keep committed operational changes successful if realtime delivery fails.
     */
    private function broadcastAfterCommit(OperationStatus $state): void
    {
        $payload = [
            'is_open' => $state->is_open,
            'closed_at' => $state->closed_at?->toISOString(),
            'version' => $state->version,
        ];

        DB::afterCommit(function () use ($payload): void {
            try {
                OperationStatusChanged::dispatch($payload);
            } catch (Throwable $exception) {
                report($exception);
            }
        });
    }
}
