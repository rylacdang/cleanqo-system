<?php

namespace App\Http\Controllers\Api\V1\Auth;

use App\Enums\Role;
use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\Auth\SocialAuthRequest;
use App\Http\Resources\Api\V1\UserResource;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Carbon;
use Illuminate\Validation\ValidationException;
use Laravel\Socialite\Facades\Socialite;
use Throwable;

class SocialAuthController extends Controller
{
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
            /** @var \Laravel\Socialite\Two\AbstractProvider $driver */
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
            $user = User::query()->create([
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
            'user' => new UserResource($user),
            'token' => $token,
        ], ucfirst($targetProvider).' authentication successful.');
    }
}
