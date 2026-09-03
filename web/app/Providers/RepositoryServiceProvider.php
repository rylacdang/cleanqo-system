<?php

namespace App\Providers;

use App\Repositories\Booking\BookingRepository;
use App\Repositories\Booking\BookingRepositoryInterface;
use App\Repositories\Customer\CustomerRepository;
use App\Repositories\Customer\CustomerRepositoryInterface;
use App\Repositories\Staff\StaffRepository;
use App\Repositories\Staff\StaffRepositoryInterface;
use App\Repositories\Machine\MachineRepository;
use App\Repositories\Machine\MachineRepositoryInterface;
use App\Repositories\Supply\SupplyRepository;
use App\Repositories\Supply\SupplyRepositoryInterface;
use Illuminate\Support\ServiceProvider;

class RepositoryServiceProvider extends ServiceProvider
{
    /**
     * All of the container bindings that should be registered.
     *
     * @var array<class-string, class-string>
     */
    public array $bindings = [
        StaffRepositoryInterface::class => StaffRepository::class,
        CustomerRepositoryInterface::class => CustomerRepository::class,
        SupplyRepositoryInterface::class => SupplyRepository::class,
        MachineRepositoryInterface::class => MachineRepository::class,
        BookingRepositoryInterface::class => BookingRepository::class,
    ];

    /**
     * Register services.
     */
    public function register(): void
    {
        foreach ($this->bindings as $interface => $implementation) {
            $this->app->bind($interface, $implementation);
        }
    }

    /**
     * Bootstrap services.
     */
    public function boot(): void
    {
        //
    }
}
