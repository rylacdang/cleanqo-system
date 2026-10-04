<?php

namespace App\Providers;

use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Foundation\DevCommands;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        Gate::define('manage-operations', fn (User $user): bool => $user->isAdmin() || $user->isStaff());

        $this->configureDefaults();
        $this->configureRateLimiting();

        if ($this->app->environment('local')) {
            DevCommands::artisan('serve --host=0.0.0.0 --port=8000', 'server');
            DevCommands::artisan('queue:listen --queue=machine-assignment,default --timeout=0', 'queue');
            DevCommands::artisan('reverb:start --debug', 'reverb')->purple();
        }
    }

    /**
     * Configure rate limiters for API endpoints.
     */
    protected function configureRateLimiting(): void
    {
        RateLimiter::for('bubbles', function (Request $request): array {
            $key = (string) ($request->user()?->id ?: $request->ip());

            return [
                Limit::perMinute(20)->by('bubbles-min:'.$key),
                Limit::perSecond(5, 10)->by('bubbles-burst:'.$key),
            ];
        });
    }

    /**
     * Configure default behaviors for production-ready applications.
     */
    protected function configureDefaults(): void
    {
        Date::use(CarbonImmutable::class);

        DB::prohibitDestructiveCommands(
            app()->isProduction(),
        );

        Password::defaults(fn (): ?Password => app()->isProduction()
            ? Password::min(12)
                ->mixedCase()
                ->letters()
                ->numbers()
                ->symbols()
                ->uncompromised()
            : null,
        );
    }
}
