<?php

namespace App\Repositories\User;

use App\Enums\Role;
use App\Models\User;
use App\Repositories\Base\BaseRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;

interface UserRepositoryInterface extends BaseRepositoryInterface
{
    /**
     * Get paginated users filtered by role with optional search term.
     */
    public function paginateByRole(Role $role, int $perPage = 10, ?string $search = null): LengthAwarePaginator;

    /**
     * Get paginated staff records with optional search.
     */
    public function paginateStaff(int $perPage = 10, ?string $search = null): LengthAwarePaginator;

    /**
     * Get paginated customers with profiles, booking counts, and optional search.
     */
    public function paginateCustomers(int $perPage = 10, ?string $search = null): LengthAwarePaginator;

    /**
     * Find a user by their email address.
     */
    public function findByEmail(string $email): ?User;

    /**
     * Get all users available for starting a new chat, excluding the given user ID.
     */
    public function getAvailableChatUsers(int $excludeUserId): Collection;

    /**
     * Get all active administrator users.
     */
    public function getAdmins(): Collection;

    /**
     * Load the profile and preferences for an account response.
     */
    public function loadProfileDetails(User $user): User;

    /**
     * Save personal details separately from the account.
     *
     * @param  array<string, mixed>  $data
     */
    public function updateProfileDetails(User $user, array $data): void;

    /**
     * Save application preferences separately from the account.
     *
     * @param  array<string, mixed>  $data
     */
    public function updatePreferences(User $user, array $data): void;

    /**
     * Find and lock an account before a security change.
     */
    public function findForUpdate(int $id): ?User;

    /**
     * Revoke API tokens other than the calling device's token.
     */
    public function revokeOtherTokens(User $user, ?int $currentTokenId): void;

    /**
     * Lock the user's chats and collect attachments before deletion.
     */
    public function getChatAttachmentPathsForDeletion(User $user): array;

    /**
     * Collect private review photos before the account is deleted.
     */
    public function getReviewImagePathsForDeletion(User $user): array;

    /**
     * Remove tokens, sessions, password resets, and owned AI history.
     */
    public function deleteAccountData(User $user): void;
}
