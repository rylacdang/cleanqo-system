<?php

namespace App\Services;

use App\Enums\Role;
use App\Models\User;
use App\Repositories\User\UserRepositoryInterface;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class StaffService
{
    public function __construct(
        private readonly UserRepositoryInterface $userRepo
    ) {}

    /**
     * Create a new staff account.
     */
    public function createStaff(array $data): User
    {
        /** @var User */
        return $this->userRepo->create([
            'name' => $data['name'],
            'email' => $data['email'],
            'password' => Hash::make($data['password']),
            'role' => Role::STAFF,
        ]);
    }

    /**
     * Update an existing staff account.
     */
    public function updateStaff(int $id, array $data): User
    {
        /** @var User $staff */
        $staff = $this->userRepo->findOrFail($id);

        $attributes = [];

        if (isset($data['name'])) {
            $attributes['name'] = $data['name'];
        }

        if (isset($data['email'])) {
            $attributes['email'] = $data['email'];
        }

        if (! empty($data['password'])) {
            $attributes['password'] = Hash::make($data['password']);
        }

        $this->userRepo->update($staff, $attributes);

        return $staff;
    }

    /**
     * Delete a staff account with self-deletion prevention.
     */
    public function deleteStaff(int $id, int $currentUserId): bool
    {
        if ($id === $currentUserId) {
            throw ValidationException::withMessages([
                'staff' => 'You cannot delete your own active administrator account.',
            ]);
        }

        /** @var User $staff */
        $staff = $this->userRepo->findOrFail($id);

        return $this->userRepo->delete($staff);
    }
}
