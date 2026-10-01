<?php

namespace App\Http\Controllers\Api\V1\Settings;

use App\Http\Controllers\Controller;
use App\Http\Requests\Settings\Api\ProfileDeleteRequest;
use App\Http\Requests\Settings\Api\ProfileUpdateRequest;
use App\Http\Resources\UserResource;
use App\Services\ProfileService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Auth;

class ProfileController extends Controller
{
    public function __construct(
        private readonly ProfileService $profileService,
    ) {}

    /**
     * Update the authenticated user's profile details.
     */
    public function update(ProfileUpdateRequest $request): JsonResponse
    {
        $user = $this->profileService->updateProfile($request->user(), $request->validated());

        return $this->successResponse(['user' => new UserResource($user)], 'Profile updated successfully.');
    }

    /**
     * Delete the authenticated user's account.
     */
    public function destroy(ProfileDeleteRequest $request): JsonResponse
    {
        $this->profileService->deleteAccount($request->user(), (string) $request->validated('password'));

        if ($request->hasSession()) {
            Auth::guard('web')->logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();
        }

        return $this->successResponse(null, 'Account deleted successfully.');
    }
}
