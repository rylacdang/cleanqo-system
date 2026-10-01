<?php

namespace App\Http\Controllers\Api\V1\Auth;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Repositories\User\UserRepositoryInterface;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MeController extends Controller
{
    public function __construct(
        private readonly UserRepositoryInterface $userRepo,
    ) {}

    /**
     * Retrieve the currently authenticated user profile.
     */
    public function __invoke(Request $request): JsonResponse
    {
        return $this->successResponse([
            'user' => new UserResource($this->userRepo->loadProfileDetails($request->user())),
        ], 'User profile retrieved successfully.');
    }
}
