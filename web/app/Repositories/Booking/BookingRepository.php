<?php

namespace App\Repositories\Booking;

use App\Enums\BookingServiceMode;
use App\Enums\BookingServiceType;
use App\Enums\BookingStatus;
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

    public function paginateBookings(
        int $perPage = 10,
        ?string $status = null,
        ?string $serviceType = null,
        ?int $staffId = null,
        ?string $search = null
    ): LengthAwarePaginator {
        return $this->query()
            ->with(['customer', 'assignedStaff', 'assignedMachine', 'items.supply'])
            ->when($status && $status !== 'all', function (Builder $query) use ($status) {
                if ($status === 'issues') {
                    $query->whereIn('status', [BookingStatus::CANCELLED->value]);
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
        $today = Carbon::today();

        $todayQuery = $this->query()->whereDate('created_at', $today);

        return [
            'total_today' => (clone $todayQuery)->count(),
            'pending_queue' => $this->query()->where('status', BookingStatus::PENDING->value)->count(),
            'assigned_in_progress' => $this->query()->whereIn('status', [
                BookingStatus::ASSIGNED->value,
                BookingStatus::IN_PROGRESS->value,
            ])->count(),
            'ready_for_pickup' => $this->query()->where('status', BookingStatus::READY_FOR_PICKUP->value)->count(),
            'completed_today' => (clone $todayQuery)->where('status', BookingStatus::COMPLETED->value)->count(),
            'drop_off_count' => (clone $todayQuery)->where('service_mode', BookingServiceMode::DROP_OFF)->count(),
            'self_service_count' => (clone $todayQuery)->where('service_mode', BookingServiceMode::SELF_SERVICE)->count(),
            'wash_count' => (clone $todayQuery)->where('service_type', BookingServiceType::WASH)->count(),
            'dry_count' => (clone $todayQuery)->where('service_type', BookingServiceType::DRY)->count(),
            'wash_and_dry_count' => (clone $todayQuery)->where('service_type', BookingServiceType::WASH_AND_DRY)->count(),
            'wash_dry_fold_count' => (clone $todayQuery)->where('service_type', BookingServiceType::WASH_AND_DRY_AND_FOLD)->count(),
        ];
    }

    public function findByCode(string $bookingCode): ?Booking
    {
        return $this->query()
            ->with(['customer', 'assignedStaff', 'assignedMachine', 'items.supply'])
            ->where('booking_code', $bookingCode)
            ->first();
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
        return $this->query()->with(['assignedStaff', 'assignedMachine', 'items.supply'])
            ->where(function (Builder $query) use ($staffId) {
                $query->whereNull('assigned_staff_id')
                    ->orWhere('assigned_staff_id', $staffId);
            })
            ->orderByRaw("CASE WHEN status IN ('".BookingStatus::COMPLETED->value."', '".BookingStatus::CANCELLED->value."') THEN 1 ELSE 0 END ASC")
            ->latest('id')
            ->paginate($perPage)
            ->withQueryString();
    }

    public function findForStaff(int $id): ?Booking
    {
        return $this->query()
            ->with(['assignedStaff', 'assignedMachine', 'statusHistory.actor', 'items.supply'])
            ->find($id);
    }

    public function findForCustomer(int $id, int $customerId): ?Booking
    {
        return $this->query()
            ->with(['assignedStaff', 'assignedMachine', 'statusHistory.actor', 'items.supply'])
            ->where('customer_id', $customerId)
            ->find($id);
    }

    public function paginateCustomerBookings(int $customerId, int $perPage = 15, ?string $statusFilter = null): LengthAwarePaginator
    {
        return $this->query()
            ->with(['assignedStaff', 'assignedMachine', 'statusHistory.actor', 'items.supply'])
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
        return $this->query()->lockForUpdate()->find($id);
    }

    public function recordStatusChange(
        Booking $booking,
        ?int $actorId,
        ?BookingStatus $previous,
        BookingStatus $new,
        string $action,
        ?string $notes = null
    ): void {
        BookingStatusHistory::create([
            'booking_id' => $booking->id,
            'actor_id' => $actorId,
            'previous_status' => $previous?->value,
            'new_status' => $new->value,
            'action' => $action,
            'notes' => $notes,
        ]);
    }
}
