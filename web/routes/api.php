<?php

use App\Http\Controllers\Api\V1\Auth\LoginController;
use App\Http\Controllers\Api\V1\Auth\LogoutController;
use App\Http\Controllers\Api\V1\Auth\MeController;
use App\Http\Controllers\Api\V1\Auth\RegisterController;
use App\Http\Controllers\Api\V1\Auth\SocialAuthController;
use App\Http\Controllers\Api\V1\BubblesMessageController;
use App\Http\Controllers\Api\V1\BubblesVoiceController;
use App\Http\Controllers\Api\V1\Customer\BookingController as CustomerBookingController;
use App\Http\Controllers\Api\V1\Customer\BookingReviewController as CustomerBookingReviewController;
use App\Http\Controllers\Api\V1\Customer\ChatController as CustomerChatController;
use App\Http\Controllers\Api\V1\MachineController;
use App\Http\Controllers\Api\V1\Settings\PasswordController;
use App\Http\Controllers\Api\V1\Settings\PreferencesController;
use App\Http\Controllers\Api\V1\Settings\ProfileController;
use App\Http\Controllers\Api\V1\Staff\BookingController as StaffBookingController;
use App\Http\Controllers\Api\V1\Staff\BookingReviewController as StaffBookingReviewController;
use App\Http\Controllers\Api\V1\Staff\ChatController as StaffChatController;
use App\Http\Controllers\Api\V1\SupplyController;
use App\Http\Controllers\MarkConversationReadController;
use App\Http\Controllers\OperationController;
use Illuminate\Support\Facades\Broadcast;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API Routes - V1
|--------------------------------------------------------------------------
*/

Broadcast::routes(['middleware' => ['auth:sanctum']]);

Route::prefix('v1')->group(function () {
    Route::prefix('auth')->group(function () {
        Route::post('/register', RegisterController::class)->middleware('throttle:10,1');
        Route::post('/login', LoginController::class)->middleware('throttle:10,1');
        Route::post('/social/{provider?}', SocialAuthController::class)->middleware('throttle:15,1');
    });

    Route::middleware('auth:sanctum')->group(function () {
        Route::get('/operation/status', [OperationController::class, 'status']);
        Route::post('/operation/close', [OperationController::class, 'close'])->middleware('throttle:6,1');
        Route::post('/operation/reopen', [OperationController::class, 'reopen'])->middleware('throttle:6,1');
        Route::patch('/bookings/{booking}/pickup-review', [OperationController::class, 'reviewPickup']);
        Route::get('/bookings/{booking}/review/images/{image}', [CustomerBookingReviewController::class, 'image'])->whereUuid('image')->name('api.review-images.show');

        Route::post('/auth/logout', LogoutController::class);
        Route::get('/auth/me', MeController::class);

        Route::patch('/profile', [ProfileController::class, 'update']);
        Route::delete('/profile', [ProfileController::class, 'destroy'])->middleware('throttle:6,1');
        Route::patch('/settings/preferences', PreferencesController::class);
        Route::put('/settings/password', PasswordController::class)->middleware('throttle:6,1');

        Route::get('/machines', [MachineController::class, 'index']);
        Route::get('/supplies', SupplyController::class);
        Route::post('/bubbles', BubblesMessageController::class)->middleware('throttle:bubbles');
        Route::post('/bubbles/voice', BubblesVoiceController::class)->middleware('throttle:bubbles');

        Route::prefix('staff')->middleware('staff')->group(function () {
            Route::get('/reviews', StaffBookingReviewController::class);
            Route::get('/bookings', [StaffBookingController::class, 'index']);
            Route::post('/bookings', [StaffBookingController::class, 'store'])->middleware('throttle:30,1');
            Route::get('/bookings/code/{booking:booking_code}', [StaffBookingController::class, 'show']);
            Route::get('/bookings/{booking}', [StaffBookingController::class, 'show']);
            Route::post('/bookings/{booking}/claim', [StaffBookingController::class, 'claim']);
            Route::patch('/bookings/{booking}/intake', [StaffBookingController::class, 'intake']);
            Route::patch('/bookings/{booking}/status', [StaffBookingController::class, 'updateStatus']);

            Route::get('/machines/{machine}', [MachineController::class, 'show']);
            Route::patch('/machines/{machine}/status', [MachineController::class, 'updateStatus']);

            Route::get('/chat', [StaffChatController::class, 'index']);
            Route::get('/chat/admins', [StaffChatController::class, 'admins']);
            Route::post('/chat', [StaffChatController::class, 'store'])->middleware('throttle:30,1');
            Route::get('/chat/unread-count', [StaffChatController::class, 'unreadCount']);
            Route::get('/chat/{conversation}', [StaffChatController::class, 'show']);
            Route::post('/chat/{conversation}/read', MarkConversationReadController::class);
            Route::post('/chat/{conversation}/messages', [StaffChatController::class, 'sendMessage'])->middleware('throttle:60,1');
            Route::delete('/chat/messages/{message}', [StaffChatController::class, 'destroyMessage']);
        });

        Route::prefix('customer')->group(function () {
            Route::get('/reviews', [CustomerBookingReviewController::class, 'index']);
            Route::get('/bookings/{booking}/review', [CustomerBookingReviewController::class, 'show']);
            Route::post('/bookings/{booking}/review', [CustomerBookingReviewController::class, 'store'])->middleware('throttle:10,1');
            Route::patch('/bookings/{booking}/review', [CustomerBookingReviewController::class, 'update'])->middleware('throttle:10,1');
            Route::get('/bookings', [CustomerBookingController::class, 'index']);
            Route::post('/bookings', [CustomerBookingController::class, 'store'])->middleware('throttle:10,1');
            Route::get('/bookings/{booking}', [CustomerBookingController::class, 'show']);
            Route::post('/bookings/{booking}/cancel', [CustomerBookingController::class, 'cancel']);
            Route::patch('/bookings/{booking}/status', [CustomerBookingController::class, 'updateStatus']);

            Route::get('/chat', [CustomerChatController::class, 'index']);
            Route::post('/chat', [CustomerChatController::class, 'store'])->middleware('throttle:30,1');
            Route::get('/chat/unread-count', [CustomerChatController::class, 'unreadCount']);
            Route::get('/chat/{conversation}', [CustomerChatController::class, 'show']);
            Route::post('/chat/{conversation}/read', MarkConversationReadController::class);
            Route::post('/chat/{conversation}/messages', [CustomerChatController::class, 'sendMessage'])->middleware('throttle:60,1');
            Route::delete('/chat/messages/{message}', [CustomerChatController::class, 'destroyMessage']);
        });
    });
});
