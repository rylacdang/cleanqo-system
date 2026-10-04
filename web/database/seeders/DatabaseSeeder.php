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
                'name' => 'CleanQo Admin',
                'password' => Hash::make('password'),
                'role' => Role::ADMIN,
                'email_verified_at' => now(),
            ]
        );

        // Staff User (Mobile App)
        User::query()->updateOrCreate(
            ['email' => 'staff@cleanqo.com'],
            [
                'name' => 'Marco Santos',
                'password' => Hash::make('password'),
                'role' => Role::STAFF,
                'email_verified_at' => now(),
            ]
        );

        // Customer User (Mobile App)
        User::query()->updateOrCreate(
            ['email' => 'customer@cleanqo.com'],
            [
                'name' => 'Daniel Reyes',
                'loyalty_points' => 10,
                'password' => Hash::make('password'),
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
