<?php

use App\Http\Controllers\Api\V1\Auth\LoginController;
use App\Http\Controllers\Api\V1\Auth\LogoutController;
use App\Http\Controllers\Api\V1\Auth\RegisterController;
use App\Http\Controllers\Api\V1\Auth\SocialAuthController;
use App\Http\Controllers\Api\V1\Customer\BookingController as CustomerBookingController;
use App\Http\Controllers\Api\V1\MachineController;
use App\Http\Controllers\Api\V1\Staff\BookingController as StaffBookingController;
use App\Http\Resources\UserResource;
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
    });

    Route::middleware('auth:sanctum')->group(function () {
        Route::post('/auth/logout', LogoutController::class);

        // Test endpoint: Used to verify active Sanctum Bearer token and inspect the authenticated user profile
        Route::get('/auth/me', function (Request $request) {
            return response()->json([
                'success' => true,
                'message' => 'User profile retrieved successfully.',
                'data' => [
                    'user' => new UserResource($request->user()),
                ],
            ]);
        });

        // Real-time machine monitoring and operational status control (staff, admin, future customers)
        Route::get('/machines', [MachineController::class, 'index']);
        Route::get('/machines/{machine}', [MachineController::class, 'show']);
        Route::patch('/machines/{machine}/status', [MachineController::class, 'updateStatus']);

        Route::prefix('staff')->middleware('staff')->group(function () {
            Route::get('/bookings', [StaffBookingController::class, 'index']);
            Route::post('/bookings', [StaffBookingController::class, 'store']);
            Route::get('/bookings/{booking}', [StaffBookingController::class, 'show']);
            Route::post('/bookings/{booking}/claim', [StaffBookingController::class, 'claim']);
            Route::patch('/bookings/{booking}/status', [StaffBookingController::class, 'updateStatus']);

            Route::get('/supplies', [StaffBookingController::class, 'supplies']);

            Route::get('/machines', [MachineController::class, 'index']);
            Route::patch('/machines/{machine}/status', [MachineController::class, 'updateStatus']);
        });

        Route::prefix('customer')->group(function () {
            Route::get('/bookings', [CustomerBookingController::class, 'index']);
            Route::post('/bookings', [CustomerBookingController::class, 'store']);
            Route::get('/bookings/{booking}', [CustomerBookingController::class, 'show']);
            Route::post('/bookings/{booking}/cancel', [CustomerBookingController::class, 'cancel']);
            Route::get('/supplies', [CustomerBookingController::class, 'supplies']);
            Route::get('/machines', [MachineController::class, 'index']);
        });

    });
});
