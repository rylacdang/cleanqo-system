<?php

namespace App\Services;

use App\Enums\BookingIntakeStatus;
use App\Enums\BookingQueuePriority;
use App\Enums\BookingStatus;
use App\Events\LoyaltyPointsUpdated;
use App\Jobs\AssignQueuedBookings;
use App\Models\Booking;
use App\Models\BookingItem;
use App\Repositories\Booking\BookingRepositoryInterface;
use App\Repositories\Loyalty\LoyaltyRepositoryInterface;
use App\Repositories\User\UserRepositoryInterface;
use Illuminate\Support\Facades\DB;
use Throwable;

class LoyaltyService
{
    public const int PRIORITY_THRESHOLD = 10;

    public const int POINTS_PER_LOAD = 5;

    public const int ADD_ON_BONUS_POINTS = 2;

    public function __construct(
        private readonly UserRepositoryInterface $userRepo,
        private readonly BookingRepositoryInterface $bookingRepo,
        private readonly LoyaltyRepositoryInterface $loyaltyRepo,
        private readonly OperationService $operationServices,
    ) {}

    /**
     * Resolve priority from the trusted creation actor and registered customer.
     */
    public function resolvePriority(?int $customerId, ?int $actorUserId, ?BookingQueuePriority $current = null): BookingQueuePriority
    {
        if ($current === BookingQueuePriority::ADMIN || ($current === null && $actorUserId && $this->userRepo->find($actorUserId)?->isAdmin())) {
            return BookingQueuePriority::ADMIN;
        }

        $customer = $customerId ? $this->userRepo->find($customerId) : null;

        return $customer?->isCustomer() && $customer->loyalty_points >= self::PRIORITY_THRESHOLD
            ? BookingQueuePriority::LOYALTY
            : BookingQueuePriority::REGULAR;
    }

    /**
     * Credit paid completion rewards once and upgrade the customer's waiting work.
     */
    public function awardCompletedBooking(Booking $booking, ?int $actorUserId = null): void
    {
        $this->operationServices->transaction(function () use ($booking, $actorUserId): void {
            $locked = $this->bookingRepo->findForUpdate($booking->id);

            if (! $locked || $locked->status !== BookingStatus::COMPLETED
                || $locked->payment_status !== 'paid'
                || $locked->intake_status !== BookingIntakeStatus::CONFIRMED
                || ! $locked->customer_id || ! $locked->loads_count) {
                return;
            }

            $customer = $this->userRepo->findForUpdate($locked->customer_id);

            if (! $customer?->isCustomer() || $this->loyaltyRepo->hasAwardForBooking($locked->id)) {
                return;
            }

            $points = $locked->loads_count * self::POINTS_PER_LOAD;

            if ($locked->items->contains(fn (BookingItem $item): bool => $item->quantity > 0 && (float) $item->subtotal > 0)) {
                $points += self::ADD_ON_BONUS_POINTS;
            }

            $this->loyaltyRepo->create([
                'customer_id' => $customer->id,
                'booking_id' => $locked->id,
                'points' => $points,
                'actor_user_id' => $actorUserId,
            ]);

            $balance = $customer->loyalty_points + $points;

            $this->userRepo->update($customer, ['loyalty_points' => $balance]);

            $affected = $balance >= self::PRIORITY_THRESHOLD
                ? $this->bookingRepo->upgradeLoyaltyWaiters($customer->id)
                : [];

            if ($affected !== []) {
                AssignQueuedBookings::dispatch()->afterCommit();
            }

            $payload = [
                'customer_id' => $customer->id,
                'booking_id' => $locked->id,
                'points_awarded' => $points,
                'loyalty_points' => $balance,
                'loyalty_priority_eligible' => $balance >= self::PRIORITY_THRESHOLD,
                'affected_booking_ids' => $affected,
            ];

            DB::afterCommit(function () use ($payload): void {
                try {
                    LoyaltyPointsUpdated::dispatch($payload);
                } catch (Throwable $exception) {
                    report($exception);
                }
            });
        });
    }
}
