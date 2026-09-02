<?php

namespace App\Services;

use App\Enums\Role;
use App\Models\User;
use App\Repositories\Employee\EmployeeRepositoryInterface;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class EmployeeService
{
    public function __construct(
        private readonly EmployeeRepositoryInterface $employeeRepo
    ) {}

    /**
     * Create a new employee user account.
     *
     * @param  array{name: string, email: string, password: string}  $data
     */
    public function createEmployee(array $data): User
    {
        return DB::transaction(function () use ($data) {
            /** @var User */
            return $this->employeeRepo->create([
                'name' => $data['name'],
                'email' => $data['email'],
                'password' => Hash::make($data['password']),
                'role' => Role::EMPLOYEE,
            ]);
        });
    }

    /**
     * Update an existing employee user account.
     *
     * @param  array{name?: string, email?: string, password?: string|null}  $data
     */
    public function updateEmployee(int $id, array $data): User
    {
        /** @var User $employee */
        $employee = $this->employeeRepo->findOrFail($id);

        return DB::transaction(function () use ($employee, $data) {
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

            $this->employeeRepo->update($employee, $attributes);

            return $employee->fresh();
        });
    }

    /**
     * Delete an employee user account with self-deletion check.
     */
    public function deleteEmployee(int $id, int $currentUserId): bool
    {
        if ($id === $currentUserId) {
            throw ValidationException::withMessages([
                'employee' => 'You cannot delete your own active administrator account.',
            ]);
        }

        /** @var User $employee */
        $employee = $this->employeeRepo->findOrFail($id);

        return $this->employeeRepo->delete($employee);
    }
}
