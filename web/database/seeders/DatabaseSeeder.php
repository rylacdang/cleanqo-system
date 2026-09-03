<?php

namespace Database\Seeders;

use App\Enums\Role;
use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database with default role users and catalogs.
     */
    public function run(): void
    {
        // Admin User (Web Dashboard access)
        User::query()->updateOrCreate(
            ['email' => 'admin@cleanqo.com'],
            [
                'name' => 'Cleanqo Admin',
                'password' => Hash::make('password123'),
                'role' => Role::ADMIN,
                'email_verified_at' => now(),
            ]
        );

        // Employee User (Mobile App)
        User::query()->updateOrCreate(
            ['email' => 'employee@cleanqo.com'],
            [
                'name' => 'Cleanqo Staff',
                'password' => Hash::make('password123'),
                'role' => Role::EMPLOYEE,
                'email_verified_at' => now(),
            ]
        );

        // Customer User (Mobile App)
        User::query()->updateOrCreate(
            ['email' => 'customer@cleanqo.com'],
            [
                'name' => 'Cleanqo Customer',
                'password' => Hash::make('password123'),
                'role' => Role::CUSTOMER,
                'email_verified_at' => now(),
            ]
        );

        // Seed domain module seeders
        $this->call([
            SupplySeeder::class,
            MachineSeeder::class,
            BookingSeeder::class,
        ]);
    }
}
