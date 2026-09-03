<?php

use App\Http\Controllers\CustomerController;
use App\Http\Controllers\EmployeeController;
use App\Http\Controllers\MachineController;
use App\Http\Controllers\SupplyController;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'welcome')->name('home');

Route::middleware(['auth', 'verified', 'admin'])->group(function () {
    Route::inertia('dashboard', 'dashboard')->name('dashboard');

    Route::get('machines', [MachineController::class, 'index'])->name('machines.index');
    Route::get('machines/logs', [MachineController::class, 'logs'])->name('machines.logs');
    Route::put('machines/{machine}', [MachineController::class, 'update'])->name('machines.update');
    Route::post('machines/{machine}/start', [MachineController::class, 'startCycle'])->name('machines.start');
    Route::post('machines/{machine}/complete', [MachineController::class, 'completeCycle'])->name('machines.complete');
    Route::post('machines/{machine}/clear', [MachineController::class, 'clearCycle'])->name('machines.clear');
    Route::put('machines/{machine}/status', [MachineController::class, 'updateStatus'])->name('machines.update-status');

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
