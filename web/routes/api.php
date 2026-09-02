<?php

use App\Http\Controllers\Api\V1\Auth\LoginController;
use App\Http\Controllers\Api\V1\Auth\LogoutController;
use App\Http\Controllers\Api\V1\Auth\RegisterController;
use App\Http\Controllers\Api\V1\Auth\SocialAuthController;
use App\Http\Resources\Api\V1\UserResource;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API Routes - V1
|--------------------------------------------------------------------------
*/

Route::prefix('v1')->group(function () {
    Route::prefix('auth')->group(function () {
        Route::post('/register', RegisterController::class)->middleware('throttle:10,1');
        Route::post('/login', LoginController::class)->middleware('throttle:10,1');
        Route::post('/social/{provider?}', SocialAuthController::class)->middleware('throttle:15,1');

        Route::middleware('auth:sanctum')->group(function () {
            Route::post('/logout', LogoutController::class);

            // Test endpoint: Used to verify active Sanctum Bearer token and inspect the authenticated user profile
            Route::get('/me', function (Request $request) {
                return response()->json([
                    'success' => true,
                    'message' => 'User profile retrieved successfully.',
                    'data' => [
                        'user' => new UserResource($request->user()),
                    ],
                ]);
            });
        });
    });
});
