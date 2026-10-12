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

test('admin downloads an Excel report by default', function () {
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
    $response->assertHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    expect(substr($response->streamedContent(), 0, 2))->toBe('PK');
});

test('excel report preserves phones currency and readable formatting', function () {
    $admin = User::factory()->admin()->create();
    $booking = Booking::factory()->create([
        'customer_name' => '=A1 & Laundry Customer',
        'customer_phone' => '+63 917 999 1234',
        'created_at' => '2026-10-12 10:00:00',
        'total_amount' => 545,
    ]);
    $booking->items()->create([
        'supply_name' => 'Ariel Power Liquid Detergent Scoop (Single Dose)',
        'quantity' => 2,
        'unit_price' => 25,
        'subtotal' => 50,
    ]);

    $response = $this->actingAs($admin)->get(route('reports.export', [
        'period' => 'custom', 'start_date' => '2026-10-12', 'end_date' => '2026-10-12',
    ]))->assertOk()->assertDownload('cleanqo-analytics-20261012-to-20261012.xlsx')
        ->assertHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');

    $path = tempnam(storage_path('app'), 'test-report-');
    file_put_contents($path, $response->streamedContent());
    $zip = new ZipArchive;

    try {
        expect($zip->open($path))->toBeTrue();
        $sheet = simplexml_load_string($zip->getFromName('xl/worksheets/sheet1.xml'));
        $cells = $sheet->sheetData->row[3]->c;

        expect((string) $cells[2]->is->t)->toBe('=A1 & Laundry Customer');
        expect((string) $cells[3]->is->t)->toBe('+63 917 999 1234');
        expect((string) $cells[3]['t'])->toBe('inlineStr');
        expect((string) $cells[8]->v)->toBe('545');
        expect((string) $cells[14]->is->t)->toContain('2x Ariel Power Liquid Detergent Scoop (Single Dose) (₱50.00)');
        expect((string) $sheet->sheetViews->sheetView->pane['state'])->toBe('frozen');
        expect((string) $sheet->autoFilter['ref'])->toBe('A4:O5');
        expect((float) $sheet->cols->col[14]['width'])->toBe(65.0);
        expect($zip->getFromName('xl/styles.xml'))->toContain('wrapText="1"', '₱', 'FF0891B2');
    } finally {
        $zip->close();
        unlink($path);
    }
});

test('excel report supports an empty selected period', function () {
    $admin = User::factory()->admin()->create();

    $response = $this->actingAs($admin)->get(route('reports.export'))->assertOk();

    expect(substr($response->streamedContent(), 0, 2))->toBe('PK');
});
