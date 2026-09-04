<?php

namespace App\Repositories\Booking;

use App\Models\Booking;
use App\Repositories\Base\BaseRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;

interface BookingRepositoryInterface extends BaseRepositoryInterface
{
    /**
     * Get paginated bookings with applied filters.
     */
    public function paginateBookings(
        int $perPage = 10,
        ?string $status = null,
        ?string $serviceType = null,
        ?int $staffId = null,
        ?string $search = null
    ): LengthAwarePaginator;

    /**
     * Get daily and operational booking metrics.
     */
    public function getMetrics(): array;

    /**
     * Find a booking by its tracking code.
     */
    public function findByCode(string $bookingCode): ?Booking;

    /**
     * Get all active staff members for assignment.
     */
    public function getStaffOptions(): Collection;

    /**
     * Get registered customers for intake selection.
     */
    public function getCustomerOptions(int $limit = 50): Collection;
}
