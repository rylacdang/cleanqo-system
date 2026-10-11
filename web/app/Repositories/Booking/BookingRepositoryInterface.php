<?php

namespace App\Repositories\Booking;

use App\Enums\BookingStatus;
use App\Enums\MachineType;
use App\Models\Booking;
use App\Repositories\Base\BaseRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;

interface BookingRepositoryInterface extends BaseRepositoryInterface
{
    /**
     * Get paginated bookings with applied filters.
     */
    public function paginateBookings(int $perPage = 10, ?string $status = null, ?string $serviceType = null, ?int $staffId = null, ?string $search = null): LengthAwarePaginator;

    /**
     * Get daily and operational booking metrics.
     */
    public function getMetrics(): array;

    /**
     * Find a booking by its tracking code.
     */
    public function findByCode(string $bookingCode): ?Booking;

    /**
     * Find a booking with the related data needed by the staff assistant.
     */
    public function findForAssistantByCode(string $bookingCode): ?Booking;

    /**
     * Search bookings by customer name and paginate the assistant's results.
     */
    public function paginateForAssistant(?string $customerName = null, bool $activeOnly = true, int $page = 1): LengthAwarePaginator;

    /**
     * Count all unfinished bookings by their current stage.
     */
    public function getAssistantStatusCounts(): array;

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
     * Replace requested add-ons during initial intake.
     */
    public function replaceItems(Booking $booking, array $items): void;

    /**
     * Get machine waiters ordered by priority, loyalty points, then intake time.
     */
    public function getQueuedBookings(int $limit = 50, ?array $cursor = null): Collection;

    /**
     * Read a customer's bounded assistant results, or one exact booking code.
     */
    public function getForCustomerAssistant(int $customerId, string $filter = 'active', ?string $bookingCode = null): Collection;

    /**
     * Count earlier machine waiters in one batch for the supplied bookings.
     */
    public function getQueuePositions(Collection $bookings): array;

    /**
     * Check and lock waiters ahead by priority, loyalty points, or intake time.
     */
    public function hasEarlierMachineWaiter(MachineType $type, ?int $bookingId = null): bool;

    /**
     * Upgrade regular waiters and return all loyalty waiters affected by a points award.
     */
    public function upgradeLoyaltyWaiters(int $customerId): array;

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
    public function recordStatusChange(Booking $booking, ?int $actorId, ?BookingStatus $previous, BookingStatus $new, string $action, ?string $notes = null): void;

    /**
     * Check and lock unfinished bookings linked to an account being deleted.
     */
    public function hasUnfinishedBookingsForUser(int $userId): bool;

    /**
     * Resolve an exact code for a status command.
     */
    public function findForStatusAssistant(string $code, ?int $customerId = null): ?Booking;
}
