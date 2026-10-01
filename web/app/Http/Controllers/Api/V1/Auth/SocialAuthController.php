<?php

namespace App\Http\Controllers\Api\V1\Auth;

use App\Enums\Role;
use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\SocialAuthRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use App\Repositories\User\UserRepositoryInterface;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Carbon;
use Illuminate\Validation\ValidationException;
use Laravel\Socialite\Facades\Socialite;
use Laravel\Socialite\Two\AbstractProvider;
use Throwable;

class SocialAuthController extends Controller
{
    public function __construct(
        private readonly UserRepositoryInterface $userRepo,
    ) {}

    /**
     * Authenticate via third-party OAuth token.
     *
     * @throws ValidationException
     */
    public function __invoke(SocialAuthRequest $request, ?string $provider = null): JsonResponse
    {
        $validated = $request->validated();
        $targetProvider = $provider ?? $validated['provider'] ?? 'google';
        $deviceName = $validated['device_name'] ?? 'mobile-app';

        try {
            /** @var AbstractProvider $driver */
            $driver = Socialite::driver($targetProvider);
            /** @var \Laravel\Socialite\Two\User $socialUser */
            $socialUser = $driver->userFromToken($validated['token']);
        } catch (Throwable) {
            throw ValidationException::withMessages([
                'token' => ['Invalid or expired social authentication token.'],
            ]);
        }

        $email = $socialUser->getEmail();
        $providerId = (string) $socialUser->getId();

        if (! $email) {
            throw ValidationException::withMessages([
                'email' => ['No email address provided by the social authentication service.'],
            ]);
        }

        $user = User::query()
            ->where(function ($query) use ($targetProvider, $providerId, $email) {
                $query->where('provider_name', $targetProvider)
                    ->where('provider_id', $providerId)
                    ->orWhere('email', $email);
            })
            ->first();

        if ($user) {
            $user->update([
                'provider_name' => $targetProvider,
                'provider_id' => $providerId,
            ]);
        } else {
            $user = User::create([
                'name' => $socialUser->getName() ?? 'Cleanqo User',
                'email' => $email,
                'role' => Role::CUSTOMER,
                'email_verified_at' => Carbon::now(),
                'provider_name' => $targetProvider,
                'provider_id' => $providerId,
            ]);
        }

        $token = $user->createToken($deviceName)->plainTextToken;

        return $this->successResponse([
            'user' => new UserResource($this->userRepo->loadProfileDetails($user)),
            'token' => $token,
        ], ucfirst($targetProvider).' authentication successful.');
    }
}
