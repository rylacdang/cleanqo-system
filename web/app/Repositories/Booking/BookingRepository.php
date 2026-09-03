<?php

namespace App\Repositories\Booking;

use App\Enums\BookingServiceType;
use App\Enums\BookingStatus;
use App\Enums\Role;
use App\Models\Booking;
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
        ?int $employeeId = null,
        ?string $search = null
    ): LengthAwarePaginator {
        return $this->query()
            ->with(['customer', 'assignedEmployee', 'assignedMachine'])
            ->when($status && $status !== 'all', function (Builder $query) use ($status) {
                if ($status === 'issues') {
                    $query->whereIn('status', [BookingStatus::CANCELLED->value]);
                } else {
                    $query->where('status', $status);
                }
            })
            ->when($serviceType, function (Builder $query, string $type) {
                if ($type === 'drop_off') {
                    $query->where('service_type', BookingServiceType::WASH_AND_DRY_AND_FOLD->value);
                } elseif ($type === 'self_service') {
                    $query->whereIn('service_type', [
                        BookingServiceType::WASH->value,
                        BookingServiceType::DRY->value,
                        BookingServiceType::WASH_AND_DRY->value,
                    ]);
                } else {
                    $query->where('service_type', $type);
                }
            })
            ->when($employeeId, fn (Builder $query) => $query->where('assigned_employee_id', $employeeId))
            ->when($search, function (Builder $query, string $term) {
                $query->where(function (Builder $q) use ($term) {
                    $q->where('booking_code', 'like', "%{$term}%")
                        ->orWhere('customer_name', 'like', "%{$term}%")
                        ->orWhere('customer_phone', 'like', "%{$term}%")
                        ->orWhereHas('assignedMachine', fn ($mq) => $mq->where('code', 'like', "%{$term}%"))
                        ->orWhereHas('assignedEmployee', fn ($eq) => $eq->where('name', 'like', "%{$term}%"));
                });
            })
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
            'drop_off_count' => (clone $todayQuery)->where('service_type', BookingServiceType::WASH_AND_DRY_AND_FOLD->value)->count(),
            'self_service_count' => (clone $todayQuery)->whereIn('service_type', [
                BookingServiceType::WASH->value,
                BookingServiceType::DRY->value,
                BookingServiceType::WASH_AND_DRY->value,
            ])->count(),
            'wash_count' => (clone $todayQuery)->where('service_type', BookingServiceType::WASH->value)->count(),
            'dry_count' => (clone $todayQuery)->where('service_type', BookingServiceType::DRY->value)->count(),
            'wash_and_dry_count' => (clone $todayQuery)->where('service_type', BookingServiceType::WASH_AND_DRY->value)->count(),
            'wash_dry_fold_count' => (clone $todayQuery)->where('service_type', BookingServiceType::WASH_AND_DRY_AND_FOLD->value)->count(),
        ];
    }

    public function findByCode(string $bookingCode): ?Booking
    {
        return $this->query()
            ->with(['customer', 'assignedEmployee', 'assignedMachine'])
            ->where('booking_code', $bookingCode)
            ->first();
    }

    public function getStaffOptions(): Collection
    {
        return User::where('role', Role::EMPLOYEE)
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
}
