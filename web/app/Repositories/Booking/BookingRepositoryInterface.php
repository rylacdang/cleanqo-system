<?php

namespace App\Repositories\Booking;

use App\Enums\BookingStatus;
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
     * Find the latest active booking assigned to a machine.
     */
    public function findActiveByMachineId(int $machineId): ?Booking;

    /**
     * Get all active staff members for assignment.
     */
    public function getStaffOptions(): Collection;

    /**
     * Get registered customers for intake selection.
     */
    public function getCustomerOptions(int $limit = 50): Collection;

    /**
     * Get unassigned drop-off bookings and the authenticated staff member's queue.
     */
    public function paginateStaffQueue(int $staffId, int $perPage = 15): LengthAwarePaginator;

    /**
     * Find a booking with staff-safe related data.
     */
    public function findForStaff(int $id): ?Booking;

    /**
     * Find and lock a booking for an atomic write operation.
     */
    public function findForUpdate(int $id): ?Booking;

    /**
     * Get paginated bookings belonging to a specific customer with optional status filtering.
     */
    public function paginateCustomerBookings(int $customerId, int $perPage = 15, ?string $statusFilter = null): LengthAwarePaginator;

    /**
     * Find a customer's specific booking with relationships.
     */
    public function findForCustomer(int $id, int $customerId): ?Booking;

    /**
     * Persist an auditable booking status change.
     */
    public function recordStatusChange(
        Booking $booking,
        ?int $actorId,
        ?BookingStatus $previous,
        BookingStatus $new,
        string $action,
        ?string $notes = null
    ): void;
}
