<?php

namespace App\Repositories\Booking;

use App\Enums\BookingIntakeStatus;
use App\Enums\BookingQueuePriority;
use App\Enums\BookingServiceMode;
use App\Enums\BookingServiceType;
use App\Enums\BookingSlotStatus;
use App\Enums\BookingStatus;
use App\Enums\MachineType;
use App\Enums\Role;
use App\Models\Booking;
use App\Models\BookingStatusHistory;
use App\Models\User;
use App\Repositories\Base\BaseRepository;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Carbon;

class BookingRepository extends BaseRepository implements BookingRepositoryInterface
{
    public function __construct(Booking $booking)
    {
        parent::__construct($booking);
    }

    public function paginateBookings(int $perPage = 10, ?string $status = null, ?string $serviceType = null, ?int $staffId = null, ?string $search = null): LengthAwarePaginator
    {
        $perPage = $this->normalizePerPage($perPage);

        return $this->query()
            ->with(['review.booking:id,booking_code', 'review.customer:id,name', 'review.loyaltyTransaction', 'customer', 'assignedStaff', 'assignedMachine', 'assignedWasher', 'assignedDryer', 'items', 'statusHistory.actor'])
            ->when($status && $status !== 'all', function (Builder $query) use ($status) {
                if ($status === 'issues') {
                    $query->whereIn('status', [BookingStatus::CANCELLED->value]);
                } elseif ($status === 'in_progress') {
                    $query->whereIn('status', [
                        BookingStatus::IN_PROGRESS->value,
                        BookingStatus::WASHING->value,
                        BookingStatus::DRYING->value,
                        BookingStatus::FOLDING->value,
                    ]);
                } else {
                    $query->where('status', $status);
                }
            })
            ->when($serviceType, function (Builder $query, string $type) {
                if ($type === BookingServiceMode::DROP_OFF->value) {
                    $query->where('service_mode', BookingServiceMode::DROP_OFF);
                } elseif ($type === BookingServiceMode::SELF_SERVICE->value) {
                    $query->where('service_mode', BookingServiceMode::SELF_SERVICE);
                } else {
                    $query->where('service_type', $type);
                }
            })
            ->when($staffId, fn (Builder $query) => $query->where('assigned_staff_id', $staffId))
            ->when($search, function (Builder $query, string $term) {
                $query->where(function (Builder $q) use ($term) {
                    $q->where('booking_code', 'like', "%{$term}%")
                        ->orWhere('customer_name', 'like', "%{$term}%")
                        ->orWhere('customer_phone', 'like', "%{$term}%")
                        ->orWhereHas('assignedMachine', fn ($mq) => $mq->where('code', 'like', "%{$term}%"))
                        ->orWhereHas('assignedWasher', fn ($mq) => $mq->where('code', 'like', "%{$term}%"))
                        ->orWhereHas('assignedDryer', fn ($mq) => $mq->where('code', 'like', "%{$term}%"))
                        ->orWhereHas('assignedStaff', fn ($eq) => $eq->where('name', 'like', "%{$term}%"));
                });
            })
            ->orderByRaw("CASE WHEN status IN ('".BookingStatus::COMPLETED->value."', '".BookingStatus::CANCELLED->value."') THEN 1 ELSE 0 END ASC")
            ->latest('id')
            ->paginate($perPage)
            ->withQueryString();
    }

    public function getMetrics(): array
    {
        $startOfToday = Carbon::today();
        $startOfTomorrow = $startOfToday->copy()->addDay();

        $metrics = $this->query()
            ->selectRaw(
                <<<'SQL'
                SUM(CASE WHEN created_at >= ? AND created_at < ? THEN 1 ELSE 0 END) AS total_today,
                SUM(CASE WHEN status = ? THEN 1 ELSE 0 END) AS pending_queue,
                SUM(CASE WHEN status = ? THEN 1 ELSE 0 END) AS assigned,
                SUM(CASE WHEN status IN (?, ?, ?, ?) THEN 1 ELSE 0 END) AS in_progress,
                SUM(CASE WHEN status = ? THEN 1 ELSE 0 END) AS washing_count,
                SUM(CASE WHEN status = ? THEN 1 ELSE 0 END) AS drying_count,
                SUM(CASE WHEN status = ? THEN 1 ELSE 0 END) AS folding_count,
                SUM(CASE WHEN status IN (?, ?, ?, ?, ?) THEN 1 ELSE 0 END) AS assigned_in_progress,
                SUM(CASE WHEN status = ? THEN 1 ELSE 0 END) AS ready_for_pickup,
                SUM(CASE WHEN status = ? THEN 1 ELSE 0 END) AS completed,
                SUM(CASE WHEN status = ? AND created_at >= ? AND created_at < ? THEN 1 ELSE 0 END) AS completed_today,
                SUM(CASE WHEN service_mode = ? AND created_at >= ? AND created_at < ? THEN 1 ELSE 0 END) AS drop_off_count,
                SUM(CASE WHEN service_mode = ? AND created_at >= ? AND created_at < ? THEN 1 ELSE 0 END) AS self_service_count,
                SUM(CASE WHEN service_type = ? AND created_at >= ? AND created_at < ? THEN 1 ELSE 0 END) AS wash_count,
                SUM(CASE WHEN service_type = ? AND created_at >= ? AND created_at < ? THEN 1 ELSE 0 END) AS dry_count,
                SUM(CASE WHEN service_type = ? AND created_at >= ? AND created_at < ? THEN 1 ELSE 0 END) AS wash_and_dry_count,
                SUM(CASE WHEN service_type = ? AND created_at >= ? AND created_at < ? THEN 1 ELSE 0 END) AS wash_dry_fold_count
                SQL,
                [
                    $startOfToday, $startOfTomorrow,
                    BookingStatus::PENDING->value,
                    BookingStatus::ASSIGNED->value,
                    BookingStatus::IN_PROGRESS->value, BookingStatus::WASHING->value, BookingStatus::DRYING->value, BookingStatus::FOLDING->value,
                    BookingStatus::WASHING->value,
                    BookingStatus::DRYING->value,
                    BookingStatus::FOLDING->value,
                    BookingStatus::ASSIGNED->value, BookingStatus::IN_PROGRESS->value, BookingStatus::WASHING->value, BookingStatus::DRYING->value, BookingStatus::FOLDING->value,
                    BookingStatus::READY_FOR_PICKUP->value,
                    BookingStatus::COMPLETED->value,
                    BookingStatus::COMPLETED->value, $startOfToday, $startOfTomorrow,
                    BookingServiceMode::DROP_OFF->value, $startOfToday, $startOfTomorrow,
                    BookingServiceMode::SELF_SERVICE->value, $startOfToday, $startOfTomorrow,
                    BookingServiceType::WASH->value, $startOfToday, $startOfTomorrow,
                    BookingServiceType::DRY->value, $startOfToday, $startOfTomorrow,
                    BookingServiceType::WASH_AND_DRY->value, $startOfToday, $startOfTomorrow,
                    BookingServiceType::WASH_AND_DRY_AND_FOLD->value, $startOfToday, $startOfTomorrow,
                ]
            )
            ->first();

        return collect([
            'total_today',
            'pending_queue',
            'assigned',
            'in_progress',
            'washing_count',
            'drying_count',
            'folding_count',
            'assigned_in_progress',
            'ready_for_pickup',
            'completed',
            'completed_today',
            'drop_off_count',
            'self_service_count',
            'wash_count',
            'dry_count',
            'wash_and_dry_count',
            'wash_dry_fold_count',
        ])->mapWithKeys(fn (string $metric): array => [$metric => (int) $metrics->{$metric}])->all();
    }

    public function findByCode(string $bookingCode): ?Booking
    {
        return $this->query()
            ->with(['review.booking:id,booking_code', 'review.customer:id,name', 'review.loyaltyTransaction', 'customer', 'assignedStaff', 'assignedMachine', 'assignedWasher', 'assignedDryer', 'items', 'statusHistory.actor'])
            ->where('booking_code', $bookingCode)
            ->first();
    }

    public function findActiveByMachineId(int $machineId): ?Booking
    {
        return $this->query()
            ->where(function (Builder $query) use ($machineId) {
                $query->where('assigned_machine_id', $machineId)
                    ->orWhere('assigned_washer_id', $machineId)
                    ->orWhere('assigned_dryer_id', $machineId);
            })
            ->whereNotIn('status', [BookingStatus::COMPLETED, BookingStatus::CANCELLED])
            ->latest('id')
            ->first();
    }

    public function findForAssistantByCode(string $bookingCode): ?Booking
    {
        return $this->assistantQuery()
            ->with('items.supply:id,name,unit_price')
            ->where('booking_code', $bookingCode)
            ->first();
    }

    public function paginateForAssistant(?string $customerName = null, bool $activeOnly = true, int $page = 1): LengthAwarePaginator
    {
        $query = $this->assistantQuery();

        if ($activeOnly) {
            $query->whereNotIn('status', [BookingStatus::COMPLETED, BookingStatus::CANCELLED]);
        }

        if ($customerName !== null) {
            $pattern = '%'.str_replace(['!', '%', '_'], ['!!', '!%', '!_'], mb_strtolower($customerName)).'%';
            $query->where(function (Builder $query) use ($pattern) {
                $query->whereRaw("LOWER(customer_name) LIKE ? ESCAPE '!'", [$pattern])
                    ->orWhereHas('customer', fn (Builder $customer) => $customer->whereRaw("LOWER(name) LIKE ? ESCAPE '!'", [$pattern]));
            });
        }

        return $query->orderByRaw("CASE WHEN status IN ('completed', 'cancelled') THEN 1 ELSE 0 END")
            ->latest('id')
            ->paginate(10, ['*'], 'page', $page);
    }

    public function getAssistantStatusCounts(): array
    {
        return $this->query()
            ->whereNotIn('status', [BookingStatus::COMPLETED, BookingStatus::CANCELLED])
            ->selectRaw('status, COUNT(*) AS total')
            ->groupBy('status')
            ->pluck('total', 'status')
            ->map(fn ($count) => (int) $count)
            ->all();
    }

    public function getStaffOptions(): Collection
    {
        return User::where('role', Role::STAFF)
            ->select('id', 'name', 'email')
            ->orderBy('name')
            ->get();
    }

    public function getCustomerOptions(int $limit = 50): Collection
    {
        return User::where('role', Role::CUSTOMER)
            ->select('id', 'name', 'email')
            ->orderBy('name')
            ->limit($limit)
            ->get();
    }

    public function paginateStaffQueue(int $staffId, int $perPage = 15): LengthAwarePaginator
    {
        $perPage = $this->normalizePerPage($perPage);

        return $this->query()->with(['review.booking:id,booking_code', 'review.customer:id,name', 'review.loyaltyTransaction', 'customer:id,loyalty_points', 'assignedStaff', 'assignedMachine', 'assignedWasher', 'assignedDryer', 'items'])
            ->where(function (Builder $query) use ($staffId) {
                $query->whereNull('assigned_staff_id')
                    ->orWhere('assigned_staff_id', $staffId);
            })
            ->orderByRaw("CASE WHEN status IN ('".BookingStatus::COMPLETED->value."', '".BookingStatus::CANCELLED->value."') THEN 1 ELSE 0 END ASC")
            ->orderByRaw('CASE WHEN service_mode = ? THEN 0 ELSE 1 END ASC', [BookingServiceMode::DROP_OFF->value])
            ->latest('id')
            ->paginate($perPage)
            ->withQueryString();
    }

    public function findForStaff(int $id): ?Booking
    {
        return $this->query()
            ->with(['review.booking:id,booking_code', 'review.customer:id,name', 'review.loyaltyTransaction', 'customer:id,loyalty_points', 'assignedStaff', 'assignedMachine', 'assignedWasher', 'assignedDryer', 'statusHistory.actor', 'items'])
            ->find($id);
    }

    public function findForCustomer(int $id, int $customerId): ?Booking
    {
        return $this->query()
            ->with(['review.booking:id,booking_code', 'review.customer:id,name', 'review.loyaltyTransaction', 'assignedStaff.profile:id,user_id,phone', 'assignedMachine', 'assignedWasher', 'assignedDryer', 'statusHistory.actor', 'items'])
            ->where('customer_id', $customerId)
            ->find($id);
    }

    public function paginateCustomerBookings(int $customerId, int $perPage = 15, ?string $statusFilter = null): LengthAwarePaginator
    {
        $perPage = $this->normalizePerPage($perPage);

        return $this->query()
            ->with(['review.booking:id,booking_code', 'review.customer:id,name', 'review.loyaltyTransaction', 'assignedStaff', 'assignedMachine', 'assignedWasher', 'assignedDryer', 'statusHistory.actor', 'items'])
            ->where('customer_id', $customerId)
            ->when($statusFilter && $statusFilter !== 'all', function (Builder $query) use ($statusFilter) {
                if ($statusFilter === 'active') {
                    $query->whereNotIn('status', [
                        BookingStatus::COMPLETED->value,
                        BookingStatus::CANCELLED->value,
                    ]);
                } elseif ($statusFilter === 'completed' || $statusFilter === 'history') {
                    $query->whereIn('status', [
                        BookingStatus::COMPLETED->value,
                        BookingStatus::CANCELLED->value,
                    ]);
                } else {
                    $query->where('status', $statusFilter);
                }
            })
            ->orderByRaw("CASE WHEN status IN ('".BookingStatus::COMPLETED->value."', '".BookingStatus::CANCELLED->value."') THEN 1 ELSE 0 END ASC")
            ->latest('id')
            ->paginate($perPage)
            ->withQueryString();
    }

    public function findForUpdate(int $id): ?Booking
    {
        return $this->query()->with(['items', 'review'])->lockForUpdate()->find($id);
    }

    public function replaceItems(Booking $booking, array $items): void
    {
        $booking->items()->delete();
        $booking->items()->createMany($items);
        $booking->unsetRelation('items');
    }

    public function getQueuedBookings(int $limit = 50, ?array $cursor = null): Collection
    {
        $query = $this->queuedBookingsQuery()
            ->select('bookings.*')
            ->selectRaw($this->queuePointsExpression().' AS queue_loyalty_points')
            ->when($cursor !== null && array_key_exists('points', $cursor), function (Builder $query) use ($cursor) {
                $this->constrainQueuePosition($query, $cursor, before: false);
            });

        return $this->orderQueue($query)
            ->limit(max(1, min($limit, 100)))
            ->get();
    }

    public function getForCustomerAssistant(int $customerId, string $filter = 'active', ?string $bookingCode = null): Collection
    {
        $query = $this->query()
            ->where('customer_id', $customerId)
            ->with(['assignedStaff:id,name', 'assignedWasher:id,code', 'assignedDryer:id,code']);

        if ($bookingCode !== null) {
            return $query->where('booking_code', $bookingCode)->limit(1)->get();
        }

        return match ($filter) {
            'recent' => $query->latest('id')->limit(10)->get(),
            default => $query->whereNotIn('status', [BookingStatus::COMPLETED, BookingStatus::CANCELLED])->latest('id')->limit(5)->get(),
        };
    }

    public function getQueuePositions(Collection $bookings): array
    {
        if ($bookings->isEmpty()) {
            return [];
        }

        $targets = $this->queuedBookingsQuery()
            ->whereKey($bookings->modelKeys())
            ->select(['id', 'queue_priority', 'intake_confirmed_at', 'created_at'])
            ->selectRaw($this->queuePointsExpression().' AS queue_loyalty_points')
            ->get();

        $counts = null;

        foreach ($targets as $booking) {
            $earlier = $this->queuedBookingsQuery();

            $this->constrainQueuePosition($earlier, [
                'priority' => $booking->queue_priority->value,
                'points' => (int) $booking->queue_loyalty_points,
                'intake_at' => ($booking->intake_confirmed_at ?? $booking->created_at)->toDateTimeString(),
                'id' => $booking->id,
            ], before: true);

            $aggregate = $earlier
                ->selectRaw('? AS booking_id, COUNT(*) AS bookings_ahead', [$booking->id])
                ->toBase();

            $counts = $counts === null ? $aggregate : $counts->unionAll($aggregate);
        }

        if ($counts === null) {
            return [];
        }

        return $counts->get()->mapWithKeys(fn (object $row): array => [
            (int) $row->booking_id => (int) $row->bookings_ahead + 1,
        ])->all();
    }

    public function hasEarlierMachineWaiter(MachineType $type, ?int $bookingId = null): bool
    {
        $isWasher = $type === MachineType::WASHER;
        $booking = $bookingId !== null ? $this->find($bookingId) : null;

        $query = $this->queuedBookingsQuery()
            ->when($isWasher, fn (Builder $query) => $query->whereIn('status', [BookingStatus::PENDING, BookingStatus::ASSIGNED, BookingStatus::WASHING, BookingStatus::IN_PROGRESS])
                ->where('service_type', '!=', BookingServiceType::DRY))
            ->whereNull($isWasher ? 'assigned_washer_id' : 'assigned_dryer_id')
            ->whereIn('service_type', $isWasher
                ? [BookingServiceType::WASH, BookingServiceType::WASH_AND_DRY, BookingServiceType::WASH_AND_DRY_AND_FOLD]
                : [BookingServiceType::DRY, BookingServiceType::WASH_AND_DRY, BookingServiceType::WASH_AND_DRY_AND_FOLD])
            ->when($booking !== null, function (Builder $query) use ($booking) {
                $points = $booking->queue_priority === BookingQueuePriority::LOYALTY
                    ? (int) User::query()->whereKey($booking->customer_id)->value('loyalty_points')
                    : 0;

                $query->where('id', '!=', $booking->id);

                $this->constrainQueuePosition($query, [
                    'priority' => $booking->queue_priority->value,
                    'points' => $points,
                    'intake_at' => ($booking->intake_confirmed_at ?? $booking->created_at)->toDateTimeString(),
                    'id' => $booking->id,
                ], before: true);
            });

        return $this->orderQueue($query)
            ->lockForUpdate()
            ->first(['id']) !== null;
    }

    public function upgradeLoyaltyWaiters(int $customerId): array
    {
        $ids = $this->query()
            ->where('customer_id', $customerId)
            ->where('intake_status', BookingIntakeStatus::CONFIRMED)
            ->where('slot_status', BookingSlotStatus::QUEUED_WAITING)
            ->whereIn('status', [BookingStatus::PENDING, BookingStatus::ASSIGNED, BookingStatus::WASHING, BookingStatus::IN_PROGRESS, BookingStatus::DRYING])
            ->whereIn('queue_priority', [BookingQueuePriority::REGULAR, BookingQueuePriority::LOYALTY])
            ->orderBy('id')
            ->lockForUpdate()
            ->pluck('id')->all();

        if ($ids !== []) {
            $this->query()->whereIn('id', $ids)->update(['queue_priority' => BookingQueuePriority::LOYALTY->value]);
        }

        return $ids;
    }

    public function recordStatusChange(Booking $booking, ?int $actorId, ?BookingStatus $previous, BookingStatus $new, string $action, ?string $notes = null): void
    {
        BookingStatusHistory::create([
            'booking_id' => $booking->id,
            'actor_id' => $actorId,
            'previous_status' => $previous?->value,
            'new_status' => $new->value,
            'action' => $action,
            'notes' => $notes,
        ]);
    }

    public function hasUnfinishedBookingsForUser(int $userId): bool
    {
        return $this->query()
            ->where(fn (Builder $query) => $query->where('customer_id', $userId)->orWhere('assigned_staff_id', $userId))
            ->whereNotIn('status', [BookingStatus::COMPLETED, BookingStatus::CANCELLED])
            ->orderBy('id')
            ->lockForUpdate()
            ->first(['id']) !== null;
    }

    public function findForStatusAssistant(string $code, ?int $customerId = null): ?Booking
    {
        return $this->query()->where('booking_code', $code)
            ->when($customerId !== null, fn (Builder $query) => $query->where('customer_id', $customerId))
            ->first();
    }

    /**
     * Keep assistant relation queries bounded and avoid lazy loading.
     *
     * @return Builder<Booking>
     */
    private function assistantQuery(): Builder
    {
        $machineColumns = 'id,code,stack_bay,status,current_order_reference,current_cycle_ends_at';

        return Booking::query()->with([
            'review.booking:id,booking_code', 'review.customer:id,name', 'review.loyaltyTransaction',
            'customer:id,name', 'customer.profile:id,user_id,phone', 'assignedStaff:id,name',
            'assignedWasher:'.$machineColumns, 'assignedDryer:'.$machineColumns,
            'assignedMachine:'.$machineColumns,
        ]);
    }

    /**
     * Read customer points for loyalty bookings while keeping other groups in intake order.
     */
    private function queuePointsExpression(): string
    {
        $loyaltyPriority = BookingQueuePriority::LOYALTY->value;

        return "CASE WHEN bookings.queue_priority = {$loyaltyPriority} THEN COALESCE((SELECT users.loyalty_points FROM users WHERE users.id = bookings.customer_id), 0) ELSE 0 END";
    }

    /**
     * Share the machine assignment queue's eligibility with read-only lookups.
     *
     * @return Builder<Booking>
     */
    private function queuedBookingsQuery(): Builder
    {
        return $this->query()
            ->whereIn('status', [BookingStatus::PENDING, BookingStatus::ASSIGNED, BookingStatus::WASHING, BookingStatus::IN_PROGRESS, BookingStatus::DRYING])
            ->where('intake_status', BookingIntakeStatus::CONFIRMED)
            ->where('slot_status', BookingSlotStatus::QUEUED_WAITING);
    }

    /**
     * Keep queue reads in the same priority, points and intake order.
     *
     * @param  Builder<Booking>  $query
     * @return Builder<Booking>
     */
    private function orderQueue(Builder $query): Builder
    {
        return $query->orderBy('queue_priority')
            ->orderByRaw($this->queuePointsExpression().' DESC')
            ->orderByRaw('COALESCE(intake_confirmed_at, created_at)')
            ->orderBy('id');
    }

    /**
     * Find bookings before or after a queue position by priority, points, intake time, and ID.
     */
    private function constrainQueuePosition(Builder $query, array $position, bool $before): void
    {
        $direction = $before ? '<' : '>';
        $pointsDirection = $before ? '>' : '<';
        $pointsExpression = $this->queuePointsExpression();

        $query->where(function (Builder $query) use ($position, $direction, $pointsDirection, $pointsExpression) {
            $query->where('queue_priority', $direction, $position['priority'])
                ->orWhere(function (Builder $query) use ($position, $direction, $pointsDirection, $pointsExpression) {
                    $query->where('queue_priority', $position['priority'])
                        ->where(function (Builder $query) use ($position, $direction, $pointsDirection, $pointsExpression) {
                            $query->whereRaw("{$pointsExpression} {$pointsDirection} ?", [$position['points'] ?? 0])
                                ->orWhere(function (Builder $query) use ($position, $direction, $pointsExpression) {
                                    $query->whereRaw("{$pointsExpression} = ?", [$position['points'] ?? 0])
                                        ->where(function (Builder $query) use ($position, $direction) {
                                            $query->whereRaw("COALESCE(intake_confirmed_at, created_at) {$direction} ?", [$position['intake_at']])
                                                ->orWhere(function (Builder $query) use ($position, $direction) {
                                                    $query->whereRaw('COALESCE(intake_confirmed_at, created_at) = ?', [$position['intake_at']])
                                                        ->where('id', $direction, $position['id']);
                                                });
                                        });
                                });
                        });
                });
        });
    }
}
