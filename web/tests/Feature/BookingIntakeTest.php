<?php

use App\Enums\BookingIntakeStatus;
use App\Enums\BookingStatus;
use App\Enums\MachineStatus;
use App\Models\Booking;
use App\Models\Machine;
use App\Models\Supply;
use App\Models\User;
use App\Repositories\Booking\BookingRepositoryInterface;
use App\Services\Booking\BookingIntakeService;
use App\Services\Booking\BookingService;
use App\Services\Booking\MachineCycleManager;
use App\Services\MachineService;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Queue;
use Symfony\Component\HttpKernel\Exception\HttpException;

function intakeRequest(User $customer, array $data = []): Booking
{
    return app(BookingIntakeService::class)->createRequest(array_replace([
        'service_type' => 'wash_and_dry',
        'service_mode' => 'drop_off',
        'customer_name' => $customer->name,
    ], $data), $customer->id);
}

test('customer requests ignore measured values and reserve neither stock nor machines', function (string $mode) {
    $customer = User::factory()->customer()->create();
    $washer = Machine::factory()->washer(1)->create();
    $supply = Supply::factory()->create(['stock' => 10, 'unit_price' => 20]);

    $this->actingAs($customer)->postJson('/api/v1/customer/bookings', [
        'service_type' => 'wash_and_dry', 'service_mode' => $mode,
        'weight_kg' => -100, 'loads_count' => 99, 'assigned_machine_id' => $washer->id,
        'assigned_staff_id' => 999, 'total_amount' => 1, 'dropped_off_at' => now()->toISOString(),
        'items' => [['supply_id' => $supply->id, 'quantity' => 2]],
    ])->assertCreated()->assertJsonPath('data.intake_status', 'awaiting_intake')
        ->assertJsonPath('data.weight_kg', null)->assertJsonPath('data.loads_count', null)
        ->assertJsonPath('data.total_amount', null)->assertJsonPath('data.assigned_machine_id', null)
        ->assertJsonPath('data.assigned_staff_id', null)->assertJsonPath('data.dropped_off_at', null)
        ->assertJsonPath('data.estimated_pickup_at', null)->assertJsonPath('data.price_per_load', 160);

    expect($washer->refresh()->status)->toBe(MachineStatus::AVAILABLE);
    expect($supply->refresh()->stock)->toBe(10);
})->with(['drop-off' => 'drop_off', 'self-service' => 'self_service']);

test('requests can be created without weight and cancelled without restocking requested add-ons', function () {
    $customer = User::factory()->customer()->create();
    $supply = Supply::factory()->create(['stock' => 3]);
    $booking = intakeRequest($customer, ['items' => [['supply_id' => $supply->id, 'quantity' => 2]]]);

    $this->actingAs($customer)->postJson("/api/v1/customer/bookings/{$booking->id}/cancel")
        ->assertOk()->assertJsonPath('data.status', 'cancelled');

    expect($supply->refresh()->stock)->toBe(3);
});

test('intake confirms actual loads pricing and cross-bay reservations without starting self-service', function (string $mode) {
    $customer = User::factory()->customer()->create();
    $staff = User::factory()->staff()->create();
    $washer = Machine::factory()->washer(1)->create();
    $dryer = Machine::factory()->dryer(2)->create();
    $supply = Supply::factory()->create(['stock' => 10, 'unit_price' => 20]);
    $booking = intakeRequest($customer, ['service_mode' => $mode, 'items' => [['supply_id' => $supply->id, 'quantity' => 2]]]);

    $this->actingAs($staff)->patchJson("/api/v1/staff/bookings/{$booking->id}/intake", ['weight_kg' => 9.5, 'loads_count' => 3])
        ->assertOk()->assertJsonPath('data.status', 'assigned')->assertJsonPath('data.weight_kg', 9.5)
        ->assertJsonPath('data.loads_count', 3)->assertJsonPath('data.total_amount', 520)
        ->assertJsonPath('data.assigned_staff_id', $staff->id)->assertJsonPath('data.intake_status', 'confirmed')
        ->assertJsonPath('data.assigned_washer_id', $washer->id)->assertJsonPath('data.assigned_dryer_id', $dryer->id);

    expect($supply->refresh()->stock)->toBe(8);
    expect($washer->refresh()->status)->toBe(MachineStatus::RESERVED);
    expect($dryer->refresh()->current_cycle_started_at)->toBeNull();
    expect($booking->refresh()->intake_confirmed_at)->not->toBeNull();
})->with(['drop-off' => 'drop_off', 'self-service' => 'self_service']);

test('intake rejects invalid measured values without changing the request', function (float $weight, int $loads, string $field) {
    $staff = User::factory()->staff()->create();
    $booking = intakeRequest(User::factory()->customer()->create());

    $this->actingAs($staff)->patchJson("/api/v1/staff/bookings/{$booking->id}/intake", ['weight_kg' => $weight, 'loads_count' => $loads])
        ->assertUnprocessable()->assertJsonValidationErrors($field);

    expect($booking->refresh()->intake_status)->toBe(BookingIntakeStatus::AWAITING_INTAKE);
})->with([
    'too light' => [0.49, 1, 'weight_kg'], 'too heavy' => [100.01, 13, 'weight_kg'],
    'too few loads' => [8.01, 1, 'loads_count'], 'too many loads' => [8, 21, 'loads_count'],
]);

test('stock failure rolls back intake and revised add-ons resolve the shortage', function () {
    $staff = User::factory()->staff()->create();
    $first = Supply::factory()->create(['stock' => 5, 'unit_price' => 10]);
    $empty = Supply::factory()->outOfStock()->create(['unit_price' => 20]);
    $booking = intakeRequest(User::factory()->customer()->create(), ['items' => [
        ['supply_id' => $first->id, 'quantity' => 2], ['supply_id' => $empty->id, 'quantity' => 1],
    ]]);

    $this->actingAs($staff)->patchJson("/api/v1/staff/bookings/{$booking->id}/intake", ['weight_kg' => 4, 'loads_count' => 1])
        ->assertUnprocessable()->assertJsonValidationErrors('items');

    expect($first->refresh()->stock)->toBe(5);
    expect($booking->refresh()->assigned_staff_id)->toBeNull();
    expect($booking->statusHistory()->count())->toBe(1);
    app(BookingIntakeService::class)->confirm($booking, ['weight_kg' => 4, 'loads_count' => 1, 'items' => []], $staff->id);
    expect($booking->refresh()->total_amount)->toBe('160.00');
});

test('identical confirmation is idempotent and competing staff cannot confirm', function () {
    $staff = User::factory()->staff()->create();
    $other = User::factory()->staff()->create();
    $supply = Supply::factory()->create(['stock' => 5]);
    $booking = intakeRequest(User::factory()->customer()->create(), ['items' => [['supply_id' => $supply->id, 'quantity' => 2]]]);
    $service = app(BookingIntakeService::class);
    $service->confirm($booking, ['weight_kg' => 4, 'loads_count' => 1], $staff->id);
    $service->confirm($booking, ['weight_kg' => 4, 'loads_count' => 1], $staff->id);

    $this->actingAs($other)->patchJson("/api/v1/staff/bookings/{$booking->id}/intake", ['weight_kg' => 4, 'loads_count' => 1])->assertConflict();

    expect($supply->refresh()->stock)->toBe(3);
    expect($booking->statusHistory()->where('action', 'intake_confirmed')->count())->toBe(1);
});

test('receiving staff can correct unpaid unstarted intake without changing stock or reservations', function () {
    $staff = User::factory()->staff()->create();
    $washer = Machine::factory()->washer(1)->create();
    $supply = Supply::factory()->create(['stock' => 5, 'unit_price' => 10]);
    $booking = intakeRequest(User::factory()->customer()->create(), ['items' => [['supply_id' => $supply->id, 'quantity' => 2]]]);
    app(BookingIntakeService::class)->confirm($booking, ['weight_kg' => 4, 'loads_count' => 1], $staff->id);

    $this->actingAs($staff)->patchJson("/api/v1/staff/bookings/{$booking->id}/intake", ['weight_kg' => 10, 'loads_count' => 2])
        ->assertOk()->assertJsonPath('data.total_amount', 340)->assertJsonPath('data.assigned_washer_id', $washer->id);

    expect($supply->refresh()->stock)->toBe(3);
    expect($booking->statusHistory()->where('action', 'intake_corrected')->count())->toBe(1);
});

test('correction is blocked after processing or payment', function (string $status, string $payment) {
    $staff = User::factory()->staff()->create();
    $booking = Booking::factory()->create(['assigned_staff_id' => $staff->id, 'status' => $status, 'payment_status' => $payment, 'weight_kg' => 8, 'loads_count' => 1]);

    $this->actingAs($staff)->patchJson("/api/v1/staff/bookings/{$booking->id}/intake", ['weight_kg' => 10, 'loads_count' => 2])->assertUnprocessable();

    expect($booking->refresh()->weight_kg)->toBe('8.00');
})->with(['started' => ['washing', 'unpaid'], 'paid' => ['assigned', 'paid']]);

test('awaiting requests never participate in machine queues or processing shortcuts', function () {
    $customer = User::factory()->customer()->create();
    $staff = User::factory()->staff()->create();
    $booking = intakeRequest($customer, ['service_mode' => 'self_service']);
    $repo = app(BookingRepositoryInterface::class);

    $this->actingAs($customer)->patchJson("/api/v1/customer/bookings/{$booking->id}/status", ['status' => 'washing'])->assertUnprocessable();

    expect($repo->getQueuedBookings())->toHaveCount(0);
    expect(app(BookingService::class)->assignQueuedMachines($booking))->toBeNull();
    expect(fn () => app(BookingService::class)->claimBooking($booking, $staff->id))->toThrow(HttpException::class);
    expect(fn () => app(BookingService::class)->assignStaffAndMachine($booking, $staff->id, null))->toThrow(HttpException::class);
});

test('partial allocation is retained while only the missing machine waits', function () {
    Queue::fake();
    $staff = User::factory()->staff()->create();
    $washer = Machine::factory()->washer(1)->create();
    $booking = intakeRequest(User::factory()->customer()->create());

    app(BookingIntakeService::class)->confirm($booking, ['weight_kg' => 0.5, 'loads_count' => 1], $staff->id);

    expect($booking->refresh()->assigned_washer_id)->toBe($washer->id);
    expect($booking->assigned_dryer_id)->toBeNull();
    expect($booking->slot_status->value)->toBe('queued_waiting');
    expect(app(BookingRepositoryInterface::class)->getQueuedBookings()->modelKeys())->toBe([$booking->id]);
});

test('legacy bookings default to confirmed with no invented weighing timestamp', function () {
    $booking = Booking::factory()->create(['weight_kg' => 8, 'loads_count' => 1, 'total_amount' => 275]);

    $booking->refresh();

    expect($booking->intake_status)->toBe(BookingIntakeStatus::CONFIRMED);
    expect($booking->intake_confirmed_at)->toBeNull();
    expect($booking->total_amount)->toBe('275.00');
});

test('customer and unauthenticated users cannot receive laundry', function () {
    $customer = User::factory()->customer()->create();
    $booking = intakeRequest($customer);

    $this->actingAs($customer)->patchJson("/api/v1/staff/bookings/{$booking->id}/intake", ['weight_kg' => 8, 'loads_count' => 1])->assertForbidden();
});

test('customer submits a request without any weight or machine fields', function (string $mode) {
    $customer = User::factory()->customer()->create();

    $this->actingAs($customer)->postJson('/api/v1/customer/bookings', ['service_type' => 'wash', 'service_mode' => $mode])
        ->assertCreated()->assertJsonPath('data.weight_kg', null)->assertJsonPath('data.intake_status', 'awaiting_intake');

    $this->assertDatabaseHas('bookings', ['customer_id' => $customer->id, 'weight_kg' => null, 'total_amount' => null]);
})->with(['drop-off' => 'drop_off', 'self-service' => 'self_service']);

test('intake supports boundary weights and up to twenty separated loads', function (float $weight, int $loads, int $total) {
    $staff = User::factory()->staff()->create();
    $booking = intakeRequest(User::factory()->customer()->create());

    $this->actingAs($staff)->patchJson("/api/v1/staff/bookings/{$booking->id}/intake", ['weight_kg' => $weight, 'loads_count' => $loads])
        ->assertOk()->assertJsonPath('data.total_amount', $total)->assertJsonPath('data.loads_count', $loads);
})->with(['minimum' => [0.5, 1, 160], 'maximum weight' => [100, 13, 2080], 'separated clothes' => [8, 20, 3200]]);

test('new self-service walk-ins reserve machines without starting them', function () {
    $staff = User::factory()->staff()->create();
    $washer = Machine::factory()->washer(1)->create();

    $this->actingAs($staff)->postJson('/api/v1/staff/bookings', [
        'customer_name' => 'Walk-in guest', 'service_type' => 'wash', 'service_mode' => 'self_service',
        'weight_kg' => 9, 'loads_count' => 2,
    ])->assertCreated()->assertJsonPath('data.status', 'assigned')->assertJsonPath('data.intake_status', 'confirmed')
        ->assertJsonPath('data.total_amount', 160)->assertJsonPath('data.assigned_staff_id', $staff->id);

    expect($washer->refresh()->status)->toBe(MachineStatus::RESERVED);
    expect($washer->current_cycle_started_at)->toBeNull();
});

test('an older unreceived request does not prevent confirmed intake from receiving a machine', function () {
    $staff = User::factory()->staff()->create();
    $older = intakeRequest(User::factory()->customer()->create());
    $newer = intakeRequest(User::factory()->customer()->create());
    $washer = Machine::factory()->washer(1)->create();

    app(BookingIntakeService::class)->confirm($newer, ['weight_kg' => 8, 'loads_count' => 1], $staff->id);

    expect($newer->refresh()->assigned_washer_id)->toBe($washer->id);
    expect($older->refresh()->assigned_washer_id)->toBeNull();
});

test('initial intake can revise add-ons and uses current server prices', function () {
    $staff = User::factory()->staff()->create();
    $supply = Supply::factory()->create(['stock' => 5, 'unit_price' => 10]);
    $booking = intakeRequest(User::factory()->customer()->create(), ['items' => [['supply_id' => $supply->id, 'quantity' => 2]]]);
    $supply->update(['unit_price' => 15]);

    $this->actingAs($staff)->patchJson("/api/v1/staff/bookings/{$booking->id}/intake", [
        'weight_kg' => 8, 'loads_count' => 1, 'items' => [['supply_id' => $supply->id, 'quantity' => 1]],
        'total_amount' => 1, 'price_per_load' => 1,
    ])->assertOk()->assertJsonPath('data.total_amount', 175)->assertJsonPath('data.items.0.quantity', 1);

    expect($supply->refresh()->stock)->toBe(4);
});

test('intake endpoint requires authentication', function () {
    $booking = intakeRequest(User::factory()->customer()->create());

    $this->patchJson("/api/v1/staff/bookings/{$booking->id}/intake", ['weight_kg' => 8, 'loads_count' => 1])->assertUnauthorized();
});

test('schema upgrade preserves legacy values reservations and history without a weighing timestamp', function () {
    $originalConnection = DB::getDefaultConnection();
    config(['database.connections.intake_upgrade' => array_replace(config('database.connections.sqlite'), ['database' => ':memory:'])]);
    DB::setDefaultConnection('intake_upgrade');
    try {
        // Schema rebuilding must run outside RefreshDatabase's SQLite transaction, as in real migrations.
        Artisan::call('migrate', ['--database' => 'intake_upgrade', '--force' => true]);
        $staff = User::factory()->staff()->create();
        $washer = Machine::factory()->washer(1)->create(['status' => MachineStatus::RESERVED]);
        $booking = Booking::factory()->create([
            'assigned_staff_id' => $staff->id, 'assigned_washer_id' => $washer->id,
            'weight_kg' => 9, 'loads_count' => 2, 'total_amount' => 320, 'status' => BookingStatus::ASSIGNED,
        ]);
        app(BookingRepositoryInterface::class)->recordStatusChange($booking, $staff->id, null, BookingStatus::ASSIGNED, 'created');
        $priorityMigration = require database_path('migrations/2026_10_04_084832_add_queue_priority_to_bookings_table.php');
        $priorityMigration->down();

        $migration = require database_path('migrations/2026_10_03_091002_add_intake_fields_to_bookings_table.php');
        $migration->down();

        $migration->up();

        expect($booking->refresh()->intake_status)->toBe(BookingIntakeStatus::CONFIRMED);
        expect($booking->intake_confirmed_at)->toBeNull();
        expect($booking->weight_kg)->toBe('9.00');
        expect($booking->loads_count)->toBe(2);
        expect($booking->total_amount)->toBe('320.00');
        expect($booking->assigned_washer_id)->toBe($washer->id);
        expect($booking->statusHistory()->count())->toBe(1);
        expect($washer->refresh()->status)->toBe(MachineStatus::RESERVED);
    } finally {
        DB::setDefaultConnection($originalConnection);
        DB::purge('intake_upgrade');
    }
});

test('machine timer and reservation services cannot bypass pending intake', function () {
    $booking = intakeRequest(User::factory()->customer()->create());
    $washer = Machine::factory()->washer(1)->create(['current_order_reference' => $booking->booking_code]);
    $cycles = app(MachineCycleManager::class);

    expect(fn () => $cycles->reserve($washer->id, $booking))->toThrow(HttpException::class);
    expect(fn () => $cycles->start($washer->id, $booking))->toThrow(HttpException::class);
    expect(fn () => app(MachineService::class)->updateStatus($washer, MachineStatus::RUNNING))->toThrow(HttpException::class);

    expect($washer->refresh()->status)->toBe(MachineStatus::AVAILABLE);
    expect($booking->refresh()->status)->toBe(BookingStatus::PENDING);
    expect($booking->intake_confirmed_at)->toBeNull();
});
