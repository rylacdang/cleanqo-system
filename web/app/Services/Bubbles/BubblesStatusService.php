<?php

namespace App\Services\Bubbles;

use App\Enums\BookingIntakeStatus;
use App\Enums\BookingStatus;
use App\Enums\MachineStatus;
use App\Exceptions\OperationsPausedException;
use App\Http\Resources\BubblesStatusResource;
use App\Models\Booking;
use App\Models\User;
use App\Repositories\Booking\BookingRepositoryInterface;
use App\Repositories\Machine\MachineRepositoryInterface;
use App\Repositories\Operation\OperationRepositoryInterface;
use App\Services\Booking\BookingService;
use App\Services\Booking\BookingTransitionValidator;
use App\Services\Booking\MachineAllocator;
use App\Services\MachineService;
use App\Services\OperationService;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpKernel\Exception\HttpException;

class BubblesStatusService
{
    public function __construct(
        private readonly BookingRepositoryInterface $bookings,
        private readonly MachineRepositoryInterface $machines,
        private readonly OperationRepositoryInterface $operations,
        private readonly OperationService $operationService,
        private readonly BookingService $bookingService,
        private readonly MachineService $machineService,
        private readonly BookingTransitionValidator $transitions,
        private readonly MachineAllocator $allocator,
    ) {}

    /**
     * Validate a requested status change and prepare its confirmation preview.
     *
     * @param  array<string, mixed>  $arguments
     * @return array<string, mixed>
     */
    public function preview(User $user, string $kind, array $arguments): array
    {
        Validator::make($arguments, [
            'code' => ['required', 'string', 'max:100'],
            'status' => ['required', Rule::enum($kind === 'booking' ? BookingStatus::class : MachineStatus::class)],
            'notes' => ['nullable', 'string', 'max:500'],
        ])->validate();

        return $this->operationService->transaction(function () use ($user, $kind, $arguments): array {
            return $this->prepare($user, $kind, $arguments);
        });
    }

    /**
     * Execute only the immutable tool call approved by the current human turn.
     *
     * @param  array<string, mixed>  $arguments
     * @param  array<string, mixed>|null  $approval
     */
    public function execute(User $user, string $kind, array $arguments, ?array $approval, ?string $callId): string
    {
        abort_unless($approval && $approval['kind'] === $kind && $approval['arguments'] === $arguments
            && $approval['id'] === $callId && $approval['user_id'] === $user->id
            && $approval['expires_at'] > now()->timestamp, 403, 'Explicit confirmation is required.');

        if ($receipt = Cache::get($approval['receipt_key'])) {
            return json_encode($receipt, JSON_THROW_ON_ERROR);
        }

        try {
            $result = $this->operationService->transaction(function () use ($user, $kind, $arguments, $approval): array {
                $preview = $this->prepare($user, $kind, $arguments, lock: true);
                abort_unless(hash_equals($approval['snapshot'], $preview['snapshot']), 409, 'The record changed. Request the action again for a fresh confirmation.');

                if ($kind === 'booking') {
                    $booking = $this->bookings->findForStatusAssistant($arguments['code'], $user->isCustomer() ? $user->id : null) ?? abort(404);
                    $target = BookingStatus::from($arguments['status']);

                    if ($user->isCustomer() && $target === BookingStatus::CANCELLED) {
                        $updated = $this->bookingService->cancelBooking($booking, $arguments['notes'] ?? 'Cancelled by customer through Bubbles.', $user->id);
                    } elseif ($user->isCustomer()) {
                        $updated = $this->bookingService->updateSelfServiceStatus($booking, $target, $arguments['notes'] ?? null, $user->id);
                    } else {
                        $updated = $this->bookingService->updateStatus($booking, $target, $arguments['notes'] ?? null, $user->id, requireAssignedMachine: true);
                    }
                } else {
                    $machine = $this->machines->findByCode($arguments['code']) ?? abort(404);
                    $updated = $this->machineService->updateStatus($machine, MachineStatus::from($arguments['status']), $arguments['notes'] ?? null, $user->id);
                }

                $preview['status'] = $updated->status->value;
                $preview['allowed_actions'] = $updated instanceof Booking
                    ? array_values(array_map(fn (BookingStatus $status) => $status->value, $user->isCustomer()
                        ? $this->transitions->allowedSelfServiceTransitions($updated)
                        : $this->transitions->allowedTransitions($updated)))
                    : array_values(array_diff(['available', 'maintenance', 'out_of_order'], [$updated->status->value]));
                $result = (new BubblesStatusResource($preview))->resolve();

                DB::afterCommit(fn () => Cache::put($approval['receipt_key'], $result, now()->addDay()));

                return $result;
            });
        } catch (HttpException|OperationsPausedException|AuthorizationException $exception) {
            $result = ['success' => false, 'error' => $exception->getMessage()];

            Cache::put($approval['receipt_key'], $result, now()->addDay());
        }

        return json_encode($result, JSON_THROW_ON_ERROR);
    }

    /**
     * Authorize the target record and capture its current state for confirmation.
     *
     * @param  array<string, mixed>  $arguments
     * @return array<string, mixed>
     */
    private function prepare(User $user, string $kind, array $arguments, bool $lock = false): array
    {
        $state = $this->operations->status();

        if ($kind === 'booking') {
            $record = $this->bookings->findForStatusAssistant($arguments['code'], $user->isCustomer() ? $user->id : null);
            abort_unless($record, 404, 'No matching booking found for your account.');

            if ($lock) {
                $record = $this->bookings->findForUpdate($record->id) ?? abort(404);
            }

            $target = BookingStatus::from($arguments['status']);
            $allowed = $this->bookingActions($user, $record, $target);
            abort_unless(in_array($target, $allowed, true), 422, 'This booking cannot move to the requested status.');

            if ($target !== BookingStatus::CANCELLED) {
                abort_unless($record->intake_status === BookingIntakeStatus::CONFIRMED, 422, 'Receive and weigh the laundry before processing.');
                $this->allocator->assertAssignedMachineForCycle($record, $target);
            }

            $ids = array_unique(array_filter([$record->assigned_machine_id, $record->assigned_washer_id, $record->assigned_dryer_id]));
            sort($ids);

            $machineState = [];

            foreach ($ids as $id) {
                $machine = $lock ? $this->machines->findForUpdate($id) : $this->machines->find($id);
                $machineState[] = $machine?->getAttributes();
            }
        } else {
            $record = $this->machines->findByCode($arguments['code']) ?? abort(404, 'No matching machine found.');

            if ($lock) {
                $record = $this->machines->findForUpdate($record->id) ?? abort(404);
            }

            Gate::forUser($user)->authorize('updateStatus', $record);

            $allowed = [MachineStatus::AVAILABLE, MachineStatus::MAINTENANCE, MachineStatus::OUT_OF_ORDER];
            $target = MachineStatus::from($arguments['status']);
            abort_unless(in_array($target, $allowed, true) && in_array($record->status, $allowed, true), 422, 'Only unused machines can be changed through Bubbles.');
            abort_if($record->status === $target, 422, 'The machine is already in this status.');
            abort_if($record->current_order_reference || $record->current_cycle_mode || $record->current_cycle_started_at
                || $record->current_cycle_ends_at || $this->bookings->findActiveByMachineId($record->id), 422, 'This machine is occupied or assigned to an active booking.');

            $machineState = [];
        }

        return [
            'success' => true,
            'kind' => $kind,
            'code' => $arguments['code'],
            'previous_status' => $record->status->value,
            'status' => $target->value,
            'allowed_actions' => array_values(array_map(fn ($status) => $status->value, $allowed)),
            'effects' => $this->effects($kind, $target->value),
            'snapshot' => hash('sha256', serialize([$record->getAttributes(), $machineState, $state->version, $state->is_open, $user->role->value])),
        ];
    }

    /**
     * Resolve the booking transitions permitted for the authenticated user.
     *
     * @return list<BookingStatus>
     */
    private function bookingActions(User $user, Booking $booking, BookingStatus $target): array
    {
        if ($user->isCustomer()) {
            if ($target === BookingStatus::CANCELLED) {
                Gate::forUser($user)->authorize('cancel', $booking);

                return $booking->status === BookingStatus::PENDING ? [BookingStatus::CANCELLED] : [];
            }

            Gate::forUser($user)->authorize('operateSelfService', $booking);

            return array_values(array_filter($this->transitions->allowedTransitions($booking),
                fn (BookingStatus $status) => in_array($status, $this->transitions->allowedSelfServiceTransitions($booking), true)));
        }

        Gate::forUser($user)->authorize('operate', $booking);
        abort_if($booking->assigned_staff_id === null, 422, 'Claim this booking through the existing workflow first.');

        return array_values(array_filter($this->transitions->allowedTransitions($booking), fn (BookingStatus $status) => $status !== BookingStatus::ASSIGNED));
    }

    /**
     * Describe the effects of the requested booking or machine status.
     *
     * @return list<string>
     */
    private function effects(string $kind, string $status): array
    {
        if ($kind === 'machine') {
            return $status === 'available' ? ['queue_assignment'] : ['maintenance'];
        }

        return match ($status) {
            'completed' => ['paid', 'release', 'physical'],
            'cancelled' => ['cancel', 'release'],
            'ready_for_pickup' => ['notify', 'physical'],
            default => ['physical'],
        };
    }
}
