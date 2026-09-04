<?php

namespace App\Services;

use App\Enums\Role;
use App\Models\User;
use App\Repositories\Staff\StaffRepositoryInterface;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class StaffService
{
    public function __construct(
        private readonly StaffRepositoryInterface $staffRepo
    ) {}

    /**
     * Create a new staff account.
     */
    public function createStaff(array $data): User
    {
        return DB::transaction(function () use ($data) {
            /** @var User */
            return $this->staffRepo->create([
                'name' => $data['name'],
                'email' => $data['email'],
                'password' => Hash::make($data['password']),
                'role' => Role::STAFF,
            ]);
        });
    }

    /**
     * Update an existing staff account.
     */
    public function updateStaff(int $id, array $data): User
    {
        /** @var User $staff */
        $staff = $this->staffRepo->findOrFail($id);

        return DB::transaction(function () use ($staff, $data) {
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

            $this->staffRepo->update($staff, $attributes);

            return $staff->fresh();
        });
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
        $staff = $this->staffRepo->findOrFail($id);

        return $this->staffRepo->delete($staff);
    }
}
