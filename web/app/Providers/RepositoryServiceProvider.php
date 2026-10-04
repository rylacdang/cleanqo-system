<?php

namespace App\Providers;

use App\Repositories\Booking\BookingRepository;
use App\Repositories\Booking\BookingRepositoryInterface;
use App\Repositories\BookingReview\BookingReviewRepository;
use App\Repositories\BookingReview\BookingReviewRepositoryInterface;
use App\Repositories\Chat\ChatMessageRepository;
use App\Repositories\Chat\ChatMessageRepositoryInterface;
use App\Repositories\Conversation\ConversationRepository;
use App\Repositories\Conversation\ConversationRepositoryInterface;
use App\Repositories\Dashboard\DashboardRepository;
use App\Repositories\Dashboard\DashboardRepositoryInterface;
use App\Repositories\Loyalty\LoyaltyRepository;
use App\Repositories\Loyalty\LoyaltyRepositoryInterface;
use App\Repositories\Machine\MachineRepository;
use App\Repositories\Machine\MachineRepositoryInterface;
use App\Repositories\Operation\OperationRepository;
use App\Repositories\Operation\OperationRepositoryInterface;
use App\Repositories\Report\ReportRepository;
use App\Repositories\Report\ReportRepositoryInterface;
use App\Repositories\Supply\SupplyRepository;
use App\Repositories\Supply\SupplyRepositoryInterface;
use App\Repositories\User\UserRepository;
use App\Repositories\User\UserRepositoryInterface;
use Illuminate\Support\ServiceProvider;

class RepositoryServiceProvider extends ServiceProvider
{
    /**
     * All of the container bindings that should be registered.
     *
     * @var array<class-string, class-string>
     */
    public array $bindings = [
        OperationRepositoryInterface::class => OperationRepository::class,
        UserRepositoryInterface::class => UserRepository::class,
        LoyaltyRepositoryInterface::class => LoyaltyRepository::class,
        SupplyRepositoryInterface::class => SupplyRepository::class,
        MachineRepositoryInterface::class => MachineRepository::class,
        BookingRepositoryInterface::class => BookingRepository::class,
        BookingReviewRepositoryInterface::class => BookingReviewRepository::class,
        ReportRepositoryInterface::class => ReportRepository::class,
        DashboardRepositoryInterface::class => DashboardRepository::class,
        ConversationRepositoryInterface::class => ConversationRepository::class,
        ChatMessageRepositoryInterface::class => ChatMessageRepository::class,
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
