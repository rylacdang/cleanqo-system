<?php

use App\Http\Controllers\CustomerController;
use App\Http\Controllers\EmployeeController;
use App\Http\Controllers\SupplyController;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'welcome')->name('home');

Route::middleware(['auth', 'verified', 'admin'])->group(function () {
    Route::inertia('dashboard', 'dashboard')->name('dashboard');

    Route::get('employees', [EmployeeController::class, 'index'])->name('employees.index');
    Route::post('employees', [EmployeeController::class, 'store'])->name('employees.store');
    Route::put('employees/{employee}', [EmployeeController::class, 'update'])->name('employees.update');
    Route::delete('employees/{employee}', [EmployeeController::class, 'destroy'])->name('employees.destroy');

    Route::get('customers', [CustomerController::class, 'index'])->name('customers.index');

    Route::get('supplies', [SupplyController::class, 'index'])->name('supplies.index');
    Route::post('supplies', [SupplyController::class, 'store'])->name('supplies.store');
    Route::put('supplies/{supply}', [SupplyController::class, 'update'])->name('supplies.update');
    Route::delete('supplies/{supply}', [SupplyController::class, 'destroy'])->name('supplies.destroy');
});

require __DIR__.'/settings.php';
