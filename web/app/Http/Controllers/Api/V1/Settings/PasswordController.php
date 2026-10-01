<?php

namespace App\Http\Controllers\Api\V1\Settings;

use App\Http\Controllers\Controller;
use App\Http\Requests\Settings\Api\PasswordUpdateRequest;
use App\Services\ProfileService;
use Illuminate\Http\JsonResponse;

class PasswordController extends Controller
{
    public function __construct(
        private readonly ProfileService $profileService,
    ) {}

    /**
     * Change the password and revoke other devices' API tokens.
     */
    public function __invoke(PasswordUpdateRequest $request): JsonResponse
    {
        $this->profileService->updatePassword($request->user(), (string) $request->validated('current_password'), (string) $request->validated('password'), $request->user()->currentAccessToken());

        return $this->successResponse(null, 'Password updated successfully.');
    }
}
