<?php

use App\Http\Controllers\BookingController;
use App\Http\Controllers\BookingReviewController;
use App\Http\Controllers\ChatController;
use App\Http\Controllers\CustomerController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\MachineController;
use App\Http\Controllers\MarkConversationReadController;
use App\Http\Controllers\MobileAppQrController;
use App\Http\Controllers\ReportController;
use App\Http\Controllers\StaffController;
use App\Http\Controllers\SupplyController;
use App\Http\Controllers\SupplyForecastController;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'welcome')->name('home');

Route::get('mobile-app/qr', MobileAppQrController::class)->middleware('throttle:60,1')->name('mobile-app.qr');

Route::middleware(['auth', 'verified', 'admin'])->group(function () {
    Route::get('bookings/{booking}/review/images/{image}', [BookingReviewController::class, 'image'])->whereUuid('image')->name('review-images.show');
    Route::get('reviews', BookingReviewController::class)->name('reviews.index');
    Route::get('dashboard', DashboardController::class)->name('dashboard');

    Route::get('bookings', [BookingController::class, 'index'])->name('bookings.index');
    Route::post('bookings', [BookingController::class, 'store'])->name('bookings.store');
    Route::put('bookings/{booking}/assign', [BookingController::class, 'assign'])->name('bookings.assign');
    Route::put('bookings/{booking}/status', [BookingController::class, 'updateStatus'])->name('bookings.update-status');
    Route::delete('bookings/{booking}', [BookingController::class, 'destroy'])->name('bookings.destroy');

    Route::get('machines', [MachineController::class, 'index'])->name('machines.index');
    Route::get('machines/logs', [MachineController::class, 'logs'])->name('machines.logs');
    Route::put('machines/{machine}', [MachineController::class, 'update'])->name('machines.update');

    Route::get('staff', [StaffController::class, 'index'])->name('staff.index');
    Route::post('staff', [StaffController::class, 'store'])->name('staff.store');
    Route::put('staff/{staff}', [StaffController::class, 'update'])->name('staff.update');
    Route::delete('staff/{staff}', [StaffController::class, 'destroy'])->name('staff.destroy');

    Route::get('customers', CustomerController::class)->name('customers.index');

    Route::get('supplies', [SupplyController::class, 'index'])->name('supplies.index');
    Route::get('supplies/forecast', SupplyForecastController::class)->middleware('throttle:5,60')->name('supplies.forecast');
    Route::post('supplies', [SupplyController::class, 'store'])->name('supplies.store');
    Route::put('supplies/{supply}', [SupplyController::class, 'update'])->name('supplies.update');
    Route::delete('supplies/{supply}', [SupplyController::class, 'destroy'])->name('supplies.destroy');

    Route::get('reports', [ReportController::class, 'index'])->name('reports.index');
    Route::get('reports/export', [ReportController::class, 'export'])->name('reports.export');

    Route::get('chat', [ChatController::class, 'index'])->name('chat.index');
    Route::post('chat', [ChatController::class, 'store'])->name('chat.store');
    Route::get('chat/{conversation}', [ChatController::class, 'show'])->name('chat.show');
    Route::post('chat/{conversation}/read', MarkConversationReadController::class)->name('chat.read');
    Route::post('chat/{conversation}/messages', [ChatController::class, 'sendMessage'])->name('chat.send-message');
    Route::delete('chat/messages/{message}', [ChatController::class, 'destroyMessage'])->name('chat.destroy-message');
});

require __DIR__.'/settings.php';
