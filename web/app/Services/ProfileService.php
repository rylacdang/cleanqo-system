<?php

namespace App\Services;

use App\Jobs\DeleteProfileAttachments;
use App\Models\User;
use App\Repositories\Booking\BookingRepositoryInterface;
use App\Repositories\User\UserRepositoryInterface;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;
use Laravel\Sanctum\Contracts\HasAbilities;
use Laravel\Sanctum\PersonalAccessToken;
use Throwable;

class ProfileService
{
    public function __construct(
        private readonly UserRepositoryInterface $userRepo,
        private readonly BookingRepositoryInterface $bookingRepo,
    ) {}

    /**
     * Update profile details and clear verification when the email changes.
     */
    public function updateProfile(User $user, array $data): User
    {
        return DB::transaction(function () use ($user, $data): User {
            $lockedUser = $this->userRepo->findForUpdate($user->id) ?? abort(401);

            if (isset($data['email']) && $data['email'] !== $lockedUser->email) {
                $lockedUser->email_verified_at = null;
            }

            $this->userRepo->update($lockedUser, Arr::only($data, ['name', 'email']));
            $profileData = Arr::only($data, ['phone', 'avatar_path', 'birthday', 'address_line_1', 'address_line_2', 'city', 'province', 'postal_code']);

            if ($profileData !== []) {
                $this->userRepo->updateProfileDetails($lockedUser, $profileData);
            }

            return $this->userRepo->loadProfileDetails($lockedUser);
        }, 3);
    }

    /**
     * Save the user's language, theme, and timezone preferences.
     */
    public function updatePreferences(User $user, array $data): User
    {
        return DB::transaction(function () use ($user, $data): User {
            $lockedUser = $this->userRepo->findForUpdate($user->id) ?? abort(401);
            $this->userRepo->updatePreferences($lockedUser, Arr::only($data, ['preferred_language', 'theme', 'timezone']));

            return $this->userRepo->loadProfileDetails($lockedUser);
        }, 3);
    }

    /**
     * Change the password and keep only the calling device's API token.
     */
    public function updatePassword(User $user, string $currentPassword, string $password, ?HasAbilities $currentToken): void
    {
        DB::transaction(function () use ($user, $currentPassword, $password, $currentToken): void {
            $lockedUser = $this->userRepo->findForUpdate($user->id) ?? abort(401);
            $this->assertCurrentPassword($lockedUser, $currentPassword, 'current_password');

            $this->userRepo->update($lockedUser, ['password' => $password]);
            $this->userRepo->revokeOtherTokens($lockedUser, $currentToken instanceof PersonalAccessToken ? (int) $currentToken->getKey() : null);
        }, 3);
    }

    /**
     * Delete an account after checking its password and unfinished bookings.
     */
    public function deleteAccount(User $user, string $password): void
    {
        $attachmentPaths = DB::transaction(function () use ($user, $password): array {
            $lockedUser = $this->userRepo->findForUpdate($user->id) ?? abort(401);
            $this->assertCurrentPassword($lockedUser, $password, 'password');

            if ($this->bookingRepo->hasUnfinishedBookingsForUser($lockedUser->id)) {
                abort(409, 'Finish or cancel your active bookings before deleting your account.');
            }

            $paths = $this->userRepo->getChatAttachmentPathsForDeletion($lockedUser);
            $reviewPaths = $this->userRepo->getReviewImagePathsForDeletion($lockedUser);
            $this->userRepo->deleteAccountData($lockedUser);
            $this->userRepo->delete($lockedUser);
            DB::afterCommit(function () use ($reviewPaths): void {
                try {
                    foreach (array_chunk($reviewPaths, 100) as $privatePaths) {
                        DeleteProfileAttachments::dispatch($privatePaths, 'local')->afterCommit();
                    }
                } catch (Throwable $exception) {
                    report($exception);
                }
            });

            return $paths;
        }, 3);

        foreach (array_chunk($attachmentPaths, 100) as $paths) {
            DeleteProfileAttachments::dispatch($paths)->afterCommit();
        }
    }

    /**
     * Recheck credentials after locking to prevent concurrent password changes.
     */
    private function assertCurrentPassword(User $user, string $password, string $field): void
    {
        if (! $user->password || ! Hash::check($password, $user->password)) {
            throw ValidationException::withMessages([
                $field => 'The password is incorrect.',
            ]);
        }
    }
}
