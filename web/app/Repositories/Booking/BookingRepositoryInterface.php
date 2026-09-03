<?php

namespace App\Repositories\Booking;

use App\Models\Booking;
use App\Repositories\Base\BaseRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;

interface BookingRepositoryInterface extends BaseRepositoryInterface
{
    /**
     * Paginate bookings with filter support.
     */
    public function paginateBookings(
        int $perPage = 10,
        ?string $status = null,
        ?string $serviceType = null,
        ?int $employeeId = null,
        ?string $search = null
    ): LengthAwarePaginator;

    /**
     * Get real-time operational metrics for bookings.
     */
    public function getMetrics(): array;

    /**
     * Find booking by code with relations.
     */
    public function findByCode(string $bookingCode): ?Booking;

    /**
     * Get staff members available for on-duty assignments.
     */
    public function getStaffOptions(): Collection;

    /**
     * Get registered customer accounts for quick intake selection.
     */
    public function getCustomerOptions(int $limit = 50): Collection;
}
