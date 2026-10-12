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

test('staff performance handles missing activity and preserves turnaround metrics', function (?string $status, string $createdAt, int $assigned, int $completed, int $weight, ?int $turnaround) {
    $admin = User::factory()->admin()->create();
    $staff = User::factory()->staff()->create();

    if ($status !== null) {
        Booking::factory()->create([
            'assigned_staff_id' => $staff->id,
            'status' => $status,
            'created_at' => $createdAt,
            'completed_at' => $status === 'completed' ? '2026-10-12 11:00:00' : null,
            'weight_kg' => 8,
        ]);
    }

    $this->actingAs($admin)->get(route('reports.index', [
        'period' => 'custom',
        'start_date' => '2026-10-12',
        'end_date' => '2026-10-12',
    ]))->assertOk()->assertInertia(fn ($page) => $page
        ->component('reports/index')
        ->has('report.staff_performance', 1)
        ->where('report.staff_performance.0.id', $staff->id)
        ->where('report.staff_performance.0.assigned_count', $assigned)
        ->where('report.staff_performance.0.completed_count', $completed)
        ->where('report.staff_performance.0.total_kg', $weight)
        ->where('report.staff_performance.0.avg_turnaround_minutes', $turnaround)
    );
})->with([
    'no bookings' => [null, '2026-10-12 10:00:00', 0, 0, 0, null],
    'outside selected period' => ['assigned', '2026-10-01 10:00:00', 0, 0, 0, null],
    'no completed bookings' => ['assigned', '2026-10-12 10:00:00', 1, 0, 8, null],
    'completed booking' => ['completed', '2026-10-12 10:00:00', 1, 1, 8, 60],
]);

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
