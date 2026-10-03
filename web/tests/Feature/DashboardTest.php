<?php

use App\Models\Machine;
use App\Models\User;
use App\Services\Booking\BookingIntakeService;

test('guests are redirected to the login page', function () {
    $response = $this->get(route('dashboard'));
    $response->assertRedirect(route('login'));
});

test('admin users can visit the dashboard', function () {
    $admin = User::factory()->admin()->create();
    $this->actingAs($admin);

    $response = $this->get(route('dashboard'));
    $response->assertOk();
});

test('non-admin users cannot visit the dashboard', function () {
    $customer = User::factory()->customer()->create();
    $this->actingAs($customer);

    $response = $this->get(route('dashboard'));
    $response->assertForbidden();
});

test('admin dashboard renders unmeasured requests without inventing weight or loads', function () {
    Machine::factory()->washer(1)->available()->create();
    $customer = User::factory()->customer()->create();
    $admin = User::factory()->admin()->create();
    $booking = app(BookingIntakeService::class)->createRequest([
        'customer_name' => $customer->name, 'service_type' => 'wash', 'service_mode' => 'drop_off',
    ], $customer->id);

    $this->actingAs($admin)->get(route('dashboard'))->assertOk()->assertInertia(fn ($page) => $page
        ->component('dashboard')->where('dashboard.recent_batches.0.weightOrPieces', 'Pending after weighing')
        ->where('dashboard.recent_batches.0.status', 'Awaiting weighing')
        ->where('dashboard.equipment_bays.0.status', 'Idle')
        ->where('dashboard.equipment_bays.0.tag', 'AVAILABLE'));
});
