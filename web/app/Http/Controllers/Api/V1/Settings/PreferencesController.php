<?php

namespace App\Http\Controllers\Api\V1\Settings;

use App\Http\Controllers\Controller;
use App\Http\Requests\Settings\Api\PreferencesUpdateRequest;
use App\Http\Resources\UserResource;
use App\Services\ProfileService;
use Illuminate\Http\JsonResponse;

class PreferencesController extends Controller
{
    public function __construct(
        private readonly ProfileService $profileService,
    ) {}

    /**
     * Save the authenticated user's application preferences.
     */
    public function __invoke(PreferencesUpdateRequest $request): JsonResponse
    {
        $user = $this->profileService->updatePreferences($request->user(), $request->validated());

        return $this->successResponse(['user' => new UserResource($user)], 'Preferences updated successfully.');
    }
}
