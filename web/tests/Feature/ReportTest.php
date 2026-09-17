<?php

use App\Enums\BookingStatus;
use App\Models\Booking;
use App\Models\User;

test('guests are redirected to login when visiting reports', function () {
    $response = $this->get(route('reports.index'));
    $response->assertRedirect(route('login'));
});

test('non-admin users cannot access reports', function () {
    $customer = User::factory()->customer()->create();
    $this->actingAs($customer);

    $response = $this->get(route('reports.index'));
    $response->assertForbidden();
});

test('admin can view reports dashboard with default metrics', function () {
    $admin = User::factory()->admin()->create();
    $this->actingAs($admin);

    Booking::factory()->create([
        'status' => BookingStatus::COMPLETED->value,
        'payment_status' => 'paid',
        'total_amount' => 350.00,
        'weight_kg' => 8.0,
        'loads_count' => 1,
    ]);

    $response = $this->get(route('reports.index'));
    $response->assertOk();
    $response->assertInertia(fn ($page) => $page
        ->component('reports/index')
        ->has('report')
        ->has('report.financial')
        ->has('report.operational')
        ->has('report.timeline')
        ->has('report.service_modes')
        ->has('report.service_tiers')
        ->has('report.hourly_peak')
        ->has('report.machine_utilization')
        ->has('report.staff_performance')
        ->has('report.top_supplies')
    );
});

test('admin can filter reports by today, 30d, and month', function (string $period) {
    $admin = User::factory()->admin()->create();
    $this->actingAs($admin);

    $response = $this->get(route('reports.index', ['period' => $period]));
    $response->assertOk();
    $response->assertInertia(fn ($page) => $page
        ->component('reports/index')
        ->where('report.period', $period)
    );
})->with(['today', '30d', 'month']);

test('admin can filter reports with custom date range', function () {
    $admin = User::factory()->admin()->create();
    $this->actingAs($admin);

    $startDate = now()->subDays(10)->format('Y-m-d');
    $endDate = now()->subDays(2)->format('Y-m-d');

    $response = $this->get(route('reports.index', [
        'period' => 'custom',
        'start_date' => $startDate,
        'end_date' => $endDate,
    ]));

    $response->assertOk();
    $response->assertInertia(fn ($page) => $page
        ->component('reports/index')
        ->where('report.period', 'custom')
        ->where('report.filters.start_date', $startDate)
        ->where('report.filters.end_date', $endDate)
    );
});

test('admin can download csv report stream', function () {
    $admin = User::factory()->admin()->create();
    $customer = User::factory()->customer()->create(['name' => 'John Doe Customer']);
    $this->actingAs($admin);

    Booking::factory()->create([
        'customer_id' => $customer->id,
        'customer_name' => 'John Doe Test',
        'customer_phone' => '09123456789',
        'total_amount' => 500.00,
        'payment_status' => 'paid',
        'status' => BookingStatus::COMPLETED->value,
    ]);

    $response = $this->get(route('reports.export', ['period' => '7d']));
    $response->assertOk();
    $response->assertHeader('Content-Type', 'text/csv; charset=UTF-8');
    expect($response->streamedContent())->toContain('Booking Code', 'John Doe Test', '09123456789', '500.00');
});
