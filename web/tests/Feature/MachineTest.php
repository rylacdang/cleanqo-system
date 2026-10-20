<?php

use App\Enums\BookingIntakeStatus;
use App\Enums\BookingServiceMode;
use App\Enums\BookingServiceType;
use App\Enums\BookingSlotStatus;
use App\Enums\BookingStatus;
use App\Enums\MachineCycleMode;
use App\Enums\MachineStatus;
use App\Jobs\AssignQueuedBookings;
use App\Models\Booking;
use App\Models\Machine;
use App\Models\MachineLog;
use App\Models\User;
use App\Repositories\Booking\BookingRepositoryInterface;
use App\Repositories\Operation\OperationRepositoryInterface;
use App\Services\Booking\BookingService;
use App\Services\Booking\MachineCycleManager;
use Illuminate\Support\Facades\Queue;
use Inertia\Testing\AssertableInertia as Assert;

test('guests are redirected from machine monitoring endpoints', function () {
    $response = $this->get(route('machines.index'));
    $response->assertRedirect(route('login'));
});

test('non-admin users cannot access machine monitor', function () {
    $staff = User::factory()->staff()->create();
    $this->actingAs($staff);

    $response = $this->get(route('machines.index'));
    $response->assertForbidden();
});

test('admin can view machine monitoring dashboard with 10 machines and metrics', function () {
    $admin = User::factory()->admin()->create();
    Machine::factory()->count(10)->create();

    $this->actingAs($admin);

    $response = $this->get(route('machines.index'));
    $response->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('machines/index')
            ->has('machines.data', 10)
            ->has('metrics.total')
            ->has('metrics.available')
            ->has('metrics.running')
            ->has('metrics.completed')
            ->has('metrics.maintenance')
            ->has('metrics.out_of_order')
            ->has('statuses')
            ->has('types')
            ->has('cycle_modes')
        );
});

test('admin can update machine specifications and metadata', function () {
    $admin = User::factory()->admin()->create();
    $machine = Machine::factory()->washer(1)->create([
        'name' => 'Bay 1 - Washer',
        'code' => 'W-01',
        'model_number' => 'Old Model',
        'duration_minutes' => 37,
    ]);

    $this->actingAs($admin);

    $payload = [
        'name' => 'Bay 1 - Washer (Heavy Duty)',
        'model_number' => 'LG Commercial Washer Titan-C',
        'serial_number' => 'SN-998822',
        'duration_minutes' => 35,
        'notes' => 'Inspected and serviced recently.',
    ];

    $response = $this->put(route('machines.update', $machine), $payload);
    $response->assertRedirect(route('machines.index'));

    $this->assertDatabaseHas('machines', [
        'id' => $machine->id,
        'name' => 'Bay 1 - Washer (Heavy Duty)',
        'model_number' => 'LG Commercial Washer Titan-C',
        'serial_number' => 'SN-998822',
        'duration_minutes' => 35,
    ]);
});

test('expired machine cycle automatically syncs to completed on monitor load', function () {
    $admin = User::factory()->admin()->create();
    $machine = Machine::factory()->create([
        'status' => MachineStatus::RUNNING,
        'current_cycle_mode' => MachineCycleMode::WASH,
        'current_cycle_started_at' => now()->subMinutes(40),
        'current_cycle_ends_at' => now()->subMinutes(3), // ended 3 minutes ago
        'current_cycle_duration_minutes' => 37,
    ]);

    $this->actingAs($admin);

    $response = $this->get(route('machines.index'));
    $response->assertOk();

    $this->assertDatabaseHas('machines', [
        'id' => $machine->id,
        'status' => MachineStatus::COMPLETED->value,
    ]);

    $this->assertDatabaseHas('machine_logs', [
        'machine_id' => $machine->id,
        'action' => 'cycle_completed',
        'new_status' => MachineStatus::COMPLETED->value,
    ]);
});

test('admin can view paginated machine logs for monitoring reports', function () {
    $admin = User::factory()->admin()->create();
    $machine = Machine::factory()->create();

    MachineLog::query()->create([
        'machine_id' => $machine->id,
        'action' => 'cycle_started',
        'cycle_mode' => MachineCycleMode::WASH,
        'duration_minutes' => 37,
        'triggered_by_user_id' => $admin->id,
        'customer_name' => 'Juan Dela Cruz',
        'started_at' => now(),
    ]);

    $this->actingAs($admin);

    $response = $this->get(route('machines.logs'));
    $response->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('machines/logs')
            ->has('logs.data', 1)
            ->where('logs.data.0.customer_name', 'Juan Dela Cruz')
            ->has('machines')
        );
});

test('staff can retrieve machine monitor data via API', function () {
    $staff = User::factory()->staff()->create();
    Machine::factory()->count(5)->create();

    $this->actingAs($staff);

    $response = $this->getJson('/api/v1/machines');
    $response->assertOk()
        ->assertJsonPath('success', true)
        ->assertJsonCount(5, 'data.machines')
        ->assertJsonStructure([
            'success',
            'message',
            'data' => [
                'machines' => [
                    '*' => [
                        'id',
                        'name',
                        'code',
                        'status',
                        'status_label',
                        'capacity_kg',
                        'capacity_formatted',
                    ],
                ],
                'metrics' => [
                    'total',
                    'available',
                    'reserved',
                    'running',
                    'completed',
                    'maintenance',
                    'out_of_order',
                ],
            ],
        ]);
});

test('staff can adjust machine status to maintenance with notes', function () {
    $staff = User::factory()->staff()->create();
    $machine = Machine::factory()->create([
        'status' => MachineStatus::AVAILABLE,
    ]);

    $this->actingAs($staff);

    $response = $this->patchJson("/api/v1/staff/machines/{$machine->id}/status", [
        'status' => MachineStatus::MAINTENANCE->value,
        'notes' => 'Scheduled lint cleaning and drum inspection.',
    ]);

    $response->assertOk()
        ->assertJsonPath('success', true)
        ->assertJsonPath('data.status', MachineStatus::MAINTENANCE->value);

    $this->assertDatabaseHas('machines', [
        'id' => $machine->id,
        'status' => MachineStatus::MAINTENANCE->value,
    ]);

    $this->assertDatabaseHas('machine_logs', [
        'machine_id' => $machine->id,
        'action' => 'maintenance_logged',
        'previous_status' => MachineStatus::AVAILABLE->value,
        'new_status' => MachineStatus::MAINTENANCE->value,
        'triggered_by_user_id' => $staff->id,
        'notes' => 'Scheduled lint cleaning and drum inspection.',
    ]);
});

test('starting a machine without a booking returns 422 without creating an untimed cycle', function (string $role, MachineStatus $status) {
    $user = User::factory()->{$role}()->create();
    $machine = Machine::factory()->washer(1)->create([
        'status' => $status,
        'total_cycles_count' => 0,
        'current_cycle_mode' => null,
        'current_cycle_started_at' => null,
        'current_cycle_ends_at' => null,
    ]);

    $this->actingAs($user)->patchJson("/api/v1/staff/machines/{$machine->id}/status", ['status' => 'running'])
        ->assertUnprocessable()
        ->assertJsonPath('message', 'Create or assign a booking to this machine before starting a cycle.');

    $this->assertDatabaseHas('machines', [
        'id' => $machine->id,
        'status' => $status->value,
        'current_cycle_started_at' => null,
        'current_cycle_ends_at' => null,
        'total_cycles_count' => 0,
    ]);
    $this->assertDatabaseMissing('machine_logs', ['machine_id' => $machine->id]);
})->with([
    'available washer' => ['staff', MachineStatus::AVAILABLE],
    'reserved washer' => ['staff', MachineStatus::RESERVED],
    'legacy untimed washer' => ['staff', MachineStatus::RUNNING],
    'admin uses the same restriction' => ['admin', MachineStatus::AVAILABLE],
]);

test('staff can start and retry a timed self service walk in cycle without a customer account', function (bool $dry, bool $legacy) {
    $this->freezeTime();
    $staff = User::factory()->staff()->create();
    $machine = ($dry ? Machine::factory()->dryer(1) : Machine::factory()->washer(1))->create([
        'status' => $legacy ? MachineStatus::RUNNING : MachineStatus::RESERVED,
        'total_cycles_count' => 0,
        'current_cycle_mode' => null,
        'current_cycle_started_at' => null,
        'current_cycle_ends_at' => null,
    ]);
    $booking = Booking::factory()->create([
        'customer_id' => null,
        'assigned_staff_id' => $staff->id,
        'assigned_machine_id' => $machine->id,
        'assigned_washer_id' => $dry ? null : $machine->id,
        'assigned_dryer_id' => $dry ? $machine->id : null,
        'service_mode' => BookingServiceMode::SELF_SERVICE,
        'service_type' => $dry ? BookingServiceType::DRY : BookingServiceType::WASH,
        'status' => $legacy ? ($dry ? BookingStatus::DRYING : BookingStatus::WASHING) : BookingStatus::ASSIGNED,
        'intake_status' => BookingIntakeStatus::CONFIRMED,
    ]);
    $machine->update(['current_order_reference' => $booking->booking_code]);
    $duration = $dry ? 40 : 37;
    $endsAt = now()->addMinutes($duration)->toIso8601String();

    $this->actingAs($staff)->patchJson("/api/v1/staff/machines/{$machine->id}/status", ['status' => 'running'])
        ->assertOk()
        ->assertJsonPath('data.status', 'running')
        ->assertJsonPath('data.current_cycle.mode', $dry ? 'dry' : 'wash')
        ->assertJsonPath('data.current_cycle.ends_at', $endsAt)
        ->assertJsonPath('data.current_cycle.remaining_seconds', $duration * 60);

    $this->assertDatabaseHas('bookings', ['id' => $booking->id, 'status' => $dry ? 'drying' : 'washing']);
    $this->assertDatabaseHas('machines', ['id' => $machine->id, 'total_cycles_count' => 1]);
    if (! $legacy) {
        $this->assertDatabaseHas('machine_logs', [
            'machine_id' => $machine->id, 'action' => 'machine_cycle_started', 'triggered_by_user_id' => $staff->id,
        ]);
        $this->assertDatabaseHas('booking_status_histories', [
            'booking_id' => $booking->id, 'new_status' => $dry ? 'drying' : 'washing',
        ]);
    }
    $this->travel(1)->minutes();
    $this->patchJson("/api/v1/staff/machines/{$machine->id}/status", ['status' => 'running'])
        ->assertOk()->assertJsonPath('data.current_cycle.ends_at', $endsAt);
    $this->assertDatabaseHas('machines', ['id' => $machine->id, 'total_cycles_count' => 1]);
})->with([
    'washer' => [false, false],
    'dryer' => [true, false],
    'legacy untimed washer' => [false, true],
]);

test('staff dryer start waits for washer completion then transfers the booking', function () {
    $this->freezeTime();
    $staff = User::factory()->staff()->create();
    $washer = Machine::factory()->washer(1)->create(['status' => MachineStatus::RUNNING]);
    $dryer = Machine::factory()->dryer(2)->create(['status' => MachineStatus::RESERVED, 'total_cycles_count' => 0]);
    $booking = Booking::factory()->create([
        'service_mode' => BookingServiceMode::SELF_SERVICE,
        'service_type' => BookingServiceType::WASH_AND_DRY,
        'status' => BookingStatus::WASHING,
        'intake_status' => BookingIntakeStatus::CONFIRMED,
        'assigned_staff_id' => $staff->id,
        'assigned_machine_id' => $washer->id,
        'assigned_washer_id' => $washer->id,
        'assigned_dryer_id' => $dryer->id,
    ]);
    $washer->update(['current_order_reference' => $booking->booking_code]);
    $dryer->update(['current_order_reference' => $booking->booking_code]);

    $this->actingAs($staff)->patchJson("/api/v1/staff/machines/{$dryer->id}/status", ['status' => 'running'])
        ->assertUnprocessable()->assertJsonPath('message', 'Finish the washer cycle before starting the dryer.');

    $this->assertDatabaseHas('bookings', ['id' => $booking->id, 'status' => 'washing']);
    $this->assertDatabaseHas('machines', ['id' => $dryer->id, 'status' => 'reserved', 'total_cycles_count' => 0]);
    $washer->update(['status' => MachineStatus::COMPLETED]);
    $this->patchJson("/api/v1/staff/machines/{$dryer->id}/status", ['status' => 'running'])
        ->assertOk()->assertJsonPath('data.current_cycle.ends_at', now()->addMinutes(40)->toIso8601String());
    $this->assertDatabaseHas('bookings', ['id' => $booking->id, 'status' => 'drying']);
    $this->assertDatabaseHas('machines', ['id' => $washer->id, 'status' => 'available', 'current_order_reference' => null]);
    $this->patchJson("/api/v1/staff/machines/{$dryer->id}/status", ['status' => 'completed'])->assertOk();
    $this->patchJson("/api/v1/staff/machines/{$dryer->id}/status", ['status' => 'available'])->assertOk();
    $this->assertDatabaseHas('bookings', ['id' => $booking->id, 'status' => 'completed']);
    $this->assertDatabaseHas('machines', ['id' => $dryer->id, 'status' => 'available', 'current_order_reference' => null]);
});

test('machine start returns 422 for an invalid linked booking without starting a timer', function (string $scenario) {
    $staff = User::factory()->staff()->create();
    $machine = Machine::factory()->washer(1)->create(['status' => MachineStatus::RESERVED, 'total_cycles_count' => 0]);
    $booking = Booking::factory()->create([
        'service_mode' => $scenario === 'drop off' ? BookingServiceMode::DROP_OFF : BookingServiceMode::SELF_SERVICE,
        'service_type' => BookingServiceType::WASH,
        'status' => $scenario === 'finished' ? BookingStatus::COMPLETED : BookingStatus::ASSIGNED,
        'intake_status' => $scenario === 'awaiting intake' ? BookingIntakeStatus::AWAITING_INTAKE : BookingIntakeStatus::CONFIRMED,
        'assigned_machine_id' => $scenario === 'wrong assignment' ? null : $machine->id,
        'assigned_washer_id' => $scenario === 'wrong assignment' ? null : $machine->id,
    ]);
    $machine->update(['current_order_reference' => $booking->booking_code]);

    $this->actingAs($staff)->patchJson("/api/v1/staff/machines/{$machine->id}/status", ['status' => 'running'])
        ->assertUnprocessable();

    $this->assertDatabaseHas('machines', ['id' => $machine->id, 'status' => 'reserved', 'current_cycle_started_at' => null, 'total_cycles_count' => 0]);
    $this->assertDatabaseHas('bookings', ['id' => $booking->id, 'status' => $booking->status->value]);
    $this->assertDatabaseMissing('machine_logs', ['machine_id' => $machine->id]);
})->with(['drop off', 'awaiting intake', 'wrong assignment', 'finished']);

test('a faulty machine keeps the booking stage and queues a fresh replacement cycle', function (string $mode, bool $drying, string $fault) {
    $this->freezeTime();
    Queue::fake();
    $staff = User::factory()->staff()->create();
    $washer = Machine::factory()->washer(1)->create(['status' => $drying ? MachineStatus::COMPLETED : MachineStatus::AVAILABLE]);
    $dryer = Machine::factory()->dryer(1)->create(['status' => MachineStatus::RESERVED]);
    $machine = $drying ? $dryer : $washer;
    $stage = $drying ? BookingStatus::DRYING : BookingStatus::WASHING;
    $booking = Booking::factory()->create([
        'service_mode' => BookingServiceMode::from($mode),
        'service_type' => BookingServiceType::WASH_AND_DRY,
        'status' => $stage,
        'intake_status' => BookingIntakeStatus::CONFIRMED,
        'assigned_staff_id' => $staff->id,
        'assigned_machine_id' => $machine->id,
        'assigned_washer_id' => $washer->id,
        'assigned_dryer_id' => $dryer->id,
    ]);
    $washer->update(['current_order_reference' => $booking->booking_code]);
    $dryer->update(['current_order_reference' => $booking->booking_code]);
    app(MachineCycleManager::class)->start($machine->id, $booking);

    $this->actingAs($staff)->patchJson("/api/v1/staff/machines/{$machine->id}/status", ['status' => $fault])
        ->assertOk()->assertJsonPath('data.current_cycle', null);

    $this->assertDatabaseHas('bookings', [
        'id' => $booking->id,
        'status' => $stage->value,
        $drying ? 'assigned_dryer_id' : 'assigned_washer_id' => null,
        'slot_status' => BookingSlotStatus::QUEUED_WAITING->value,
    ]);
    $this->assertDatabaseHas('machines', ['id' => $machine->id, 'status' => $fault, 'current_cycle_ends_at' => null]);
    $this->assertDatabaseHas('booking_status_histories', ['booking_id' => $booking->id, 'action' => 'machine_cycle_interrupted', 'new_status' => $stage->value]);
    Queue::assertPushed(AssignQueuedBookings::class);
    $next = $drying ? 'ready_for_pickup' : 'drying';
    $this->patchJson("/api/v1/staff/bookings/{$booking->id}/status", ['status' => $next])
        ->assertUnprocessable()->assertJsonPath('message', 'This cycle was interrupted. Wait for a replacement machine and restart the current stage.');

    $replacement = ($drying ? Machine::factory()->dryer(2) : Machine::factory()->washer(2))
        ->available()->create(['total_cycles_count' => 0]);
    (new AssignQueuedBookings)->handle(app(BookingRepositoryInterface::class), app(BookingService::class), app(OperationRepositoryInterface::class));
    $this->assertDatabaseHas('machines', ['id' => $replacement->id, 'status' => 'reserved', 'current_cycle_started_at' => null]);
    $this->patchJson("/api/v1/staff/bookings/{$booking->id}/status", ['status' => $next])->assertUnprocessable();
    $this->patchJson("/api/v1/staff/machines/{$replacement->id}/status", ['status' => 'completed'])->assertUnprocessable();
    $this->patchJson("/api/v1/staff/machines/{$replacement->id}/status", ['status' => 'available'])->assertUnprocessable();
    $this->travel(5)->minutes();

    if ($mode === 'self_service') {
        $this->patchJson("/api/v1/staff/machines/{$replacement->id}/status", ['status' => 'running'])->assertOk();
    } else {
        $this->patchJson("/api/v1/staff/bookings/{$booking->id}/status", ['status' => $stage->value])->assertOk();
    }

    $this->assertDatabaseHas('bookings', ['id' => $booking->id, 'status' => $stage->value]);
    $this->assertDatabaseHas('machines', ['id' => $machine->id, 'status' => $fault]);
    $this->assertDatabaseHas('machines', ['id' => $replacement->id, 'status' => 'running', 'total_cycles_count' => 1]);
    expect($replacement->refresh()->current_cycle_ends_at->toIso8601String())
        ->toBe(now()->addMinutes($drying ? 40 : 37)->toIso8601String());
    $this->assertDatabaseHas('booking_status_histories', ['booking_id' => $booking->id, 'action' => 'machine_cycle_restarted']);

    $this->patchJson("/api/v1/staff/machines/{$machine->id}/status", ['status' => 'completed'])->assertUnprocessable();
    $this->patchJson("/api/v1/staff/machines/{$machine->id}/status", ['status' => 'available'])->assertOk();
    $this->assertDatabaseHas('bookings', ['id' => $booking->id, 'status' => $stage->value]);
})->with(['self_service', 'drop_off'])->with([false, true])->with(['maintenance', 'out_of_order']);

test('releasing a faulty assigned machine does not return it to service', function () {
    $machine = Machine::factory()->washer(1)->create([
        'status' => MachineStatus::MAINTENANCE,
        'current_order_reference' => 'BKG-INTERRUPTED',
    ]);

    app(MachineCycleManager::class)->complete($machine->id, 'BKG-INTERRUPTED');

    $this->assertDatabaseHas('machines', ['id' => $machine->id, 'status' => 'maintenance']);

    app(MachineCycleManager::class)->release($machine->id, 'BKG-INTERRUPTED');

    $this->assertDatabaseHas('machines', ['id' => $machine->id, 'status' => 'maintenance', 'current_order_reference' => null]);
});

test('servicing a finished washer does not interrupt a booking already drying', function () {
    $staff = User::factory()->staff()->create();
    $washer = Machine::factory()->washer(1)->create(['status' => MachineStatus::COMPLETED]);
    $dryer = Machine::factory()->dryer(1)->create(['status' => MachineStatus::RUNNING]);
    $booking = Booking::factory()->create([
        'service_type' => BookingServiceType::WASH_AND_DRY,
        'status' => BookingStatus::DRYING,
        'intake_status' => BookingIntakeStatus::CONFIRMED,
        'slot_status' => BookingSlotStatus::SLOT_SECURED,
        'assigned_washer_id' => $washer->id,
        'assigned_dryer_id' => $dryer->id,
    ]);
    $washer->update(['current_order_reference' => $booking->booking_code]);

    $this->actingAs($staff)->patchJson("/api/v1/staff/machines/{$washer->id}/status", ['status' => 'maintenance'])->assertOk();

    $this->assertDatabaseHas('bookings', ['id' => $booking->id, 'status' => 'drying', 'slot_status' => 'slot_secured']);
    $this->assertDatabaseHas('machines', ['id' => $dryer->id, 'status' => 'running']);
    $this->assertDatabaseMissing('booking_status_histories', ['booking_id' => $booking->id, 'action' => 'machine_cycle_interrupted']);
});

test('making a reserved machine available removes only its booking assignment', function (string $mode, bool $releaseDryer, bool $legacyAvailable) {
    Queue::fake([AssignQueuedBookings::class]);
    $staff = User::factory()->staff()->create();
    $washer = Machine::factory()->washer(1)->create(['status' => MachineStatus::RESERVED]);
    $dryer = Machine::factory()->dryer(1)->create(['status' => MachineStatus::RESERVED]);
    $machine = $releaseDryer ? $dryer : $washer;
    $booking = Booking::factory()->create([
        'service_mode' => BookingServiceMode::from($mode),
        'service_type' => BookingServiceType::WASH_AND_DRY,
        'status' => BookingStatus::ASSIGNED,
        'intake_status' => BookingIntakeStatus::CONFIRMED,
        'slot_status' => BookingSlotStatus::SLOT_SECURED,
        'assigned_staff_id' => $staff->id,
        'assigned_machine_id' => $washer->id,
        'assigned_washer_id' => $washer->id,
        'assigned_dryer_id' => $dryer->id,
    ]);
    $washer->update(['current_order_reference' => $booking->booking_code]);
    $dryer->update(['current_order_reference' => $booking->booking_code]);

    if ($legacyAvailable) {
        $machine->update(['status' => MachineStatus::AVAILABLE, 'current_order_reference' => null]);
    }

    $this->actingAs($staff)->patchJson("/api/v1/staff/machines/{$machine->id}/status", ['status' => 'available'])
        ->assertOk()->assertJsonPath('data.status', 'available');

    $this->assertDatabaseHas('bookings', [
        'id' => $booking->id,
        'status' => 'assigned',
        'assigned_staff_id' => $staff->id,
        'assigned_machine_id' => $releaseDryer ? $washer->id : null,
        'assigned_washer_id' => $releaseDryer ? $washer->id : null,
        'assigned_dryer_id' => $releaseDryer ? null : $dryer->id,
        'slot_status' => 'queued_waiting',
    ]);
    $this->assertDatabaseHas('machines', ['id' => $machine->id, 'status' => 'available', 'current_order_reference' => null]);
    $this->assertDatabaseHas('machines', [
        'id' => $releaseDryer ? $washer->id : $dryer->id,
        'status' => 'reserved',
        'current_order_reference' => $booking->booking_code,
    ]);
    $this->assertDatabaseHas('booking_status_histories', [
        'booking_id' => $booking->id, 'action' => 'machine_reservation_released', 'new_status' => 'assigned',
    ]);
    $this->assertDatabaseHas('machine_logs', ['machine_id' => $machine->id, 'action' => 'reservation_released']);
    Queue::assertPushed(AssignQueuedBookings::class);

    (new AssignQueuedBookings)->handle(app(BookingRepositoryInterface::class), app(BookingService::class), app(OperationRepositoryInterface::class));

    $this->assertDatabaseHas('bookings', [
        'id' => $booking->id, 'assigned_washer_id' => $washer->id, 'assigned_dryer_id' => $dryer->id,
        'slot_status' => 'slot_secured', 'status' => 'assigned',
    ]);
    $this->assertDatabaseHas('machines', ['id' => $machine->id, 'status' => 'reserved', 'current_order_reference' => $booking->booking_code]);
})->with(['self_service', 'drop_off'])->with([false, true])->with([false, true]);

test('an unused reserved dryer can be released while the washer stage continues', function (string $mode, MachineStatus $washerStatus) {
    Queue::fake([AssignQueuedBookings::class]);
    $staff = User::factory()->staff()->create();
    $washer = Machine::factory()->washer(1)->create(['status' => $washerStatus]);
    $dryer = Machine::factory()->dryer(1)->create(['status' => MachineStatus::RESERVED]);
    $booking = Booking::factory()->create([
        'service_mode' => BookingServiceMode::from($mode),
        'service_type' => BookingServiceType::WASH_AND_DRY,
        'status' => BookingStatus::WASHING,
        'intake_status' => BookingIntakeStatus::CONFIRMED,
        'slot_status' => BookingSlotStatus::SLOT_SECURED,
        'assigned_machine_id' => $washer->id,
        'assigned_washer_id' => $washer->id,
        'assigned_dryer_id' => $dryer->id,
    ]);
    $washer->update(['current_order_reference' => $booking->booking_code]);
    $dryer->update(['current_order_reference' => $booking->booking_code]);

    $this->actingAs($staff)->patchJson("/api/v1/staff/machines/{$dryer->id}/status", ['status' => 'completed'])
        ->assertUnprocessable();
    $this->patchJson("/api/v1/staff/machines/{$dryer->id}/status", ['status' => 'available'])
        ->assertOk()->assertJsonPath('data.status', 'available');

    $this->assertDatabaseHas('bookings', [
        'id' => $booking->id,
        'status' => 'washing',
        'assigned_machine_id' => $washer->id,
        'assigned_washer_id' => $washer->id,
        'assigned_dryer_id' => null,
        'slot_status' => 'queued_waiting',
    ]);
    $this->assertDatabaseHas('machines', ['id' => $washer->id, 'status' => $washerStatus->value]);
    $this->assertDatabaseHas('machines', ['id' => $dryer->id, 'status' => 'available', 'current_order_reference' => null]);
    $this->assertDatabaseHas('booking_status_histories', ['booking_id' => $booking->id, 'action' => 'machine_reservation_released']);
    Queue::assertPushed(AssignQueuedBookings::class);
})->with(['self_service', 'drop_off'])->with([MachineStatus::RUNNING, MachineStatus::RESERVED]);

test('a running machine cannot be made available until its cycle is completed', function (string $mode, bool $isDryer) {
    $this->freezeTime();
    Queue::fake([AssignQueuedBookings::class]);
    $staff = User::factory()->staff()->create();
    $machine = ($isDryer ? Machine::factory()->dryer(1) : Machine::factory()->washer(1))->create([
        'status' => MachineStatus::RUNNING,
        'current_cycle_mode' => $isDryer ? MachineCycleMode::DRY : MachineCycleMode::WASH,
        'current_cycle_started_at' => now(),
        'current_cycle_ends_at' => now()->addMinutes(30),
        'current_cycle_duration_minutes' => 30,
    ]);
    $stage = $isDryer ? BookingStatus::DRYING : BookingStatus::WASHING;
    $booking = Booking::factory()->create([
        'service_mode' => BookingServiceMode::from($mode),
        'service_type' => $mode === 'drop_off' ? BookingServiceType::WASH_AND_DRY_AND_FOLD : BookingServiceType::WASH_AND_DRY,
        'status' => $stage,
        'intake_status' => BookingIntakeStatus::CONFIRMED,
        'assigned_machine_id' => $machine->id,
        'assigned_washer_id' => $isDryer ? null : $machine->id,
        'assigned_dryer_id' => $isDryer ? $machine->id : null,
    ]);
    $machine->update(['current_order_reference' => $booking->booking_code]);
    $endsAt = $machine->current_cycle_ends_at->toDateTimeString();

    $this->actingAs($staff)->patchJson("/api/v1/staff/machines/{$machine->id}/status", ['status' => 'available'])
        ->assertUnprocessable()
        ->assertJsonPath('message', 'Finish the cycle and mark the machine Completed before unloading it or setting it Available.');

    $this->assertDatabaseHas('machines', [
        'id' => $machine->id,
        'status' => 'running',
        'current_order_reference' => $booking->booking_code,
        'current_cycle_ends_at' => $endsAt,
    ]);
    $this->assertDatabaseHas('bookings', ['id' => $booking->id, 'status' => $stage->value]);
    $this->assertDatabaseMissing('machine_logs', ['machine_id' => $machine->id]);
    Queue::assertNothingPushed();

    $this->patchJson("/api/v1/staff/machines/{$machine->id}/status", ['status' => 'completed'])->assertOk();
    $this->patchJson("/api/v1/staff/machines/{$machine->id}/status", ['status' => 'available'])->assertOk();
    $this->assertDatabaseHas('machines', ['id' => $machine->id, 'status' => 'available', 'current_order_reference' => null]);
})->with(['self_service', 'drop_off'])->with([false, true]);

test('staff can unload completed machine and return it to available', function () {
    $staff = User::factory()->staff()->create();
    $machine = Machine::factory()->create([
        'status' => MachineStatus::COMPLETED,
        'current_cycle_mode' => MachineCycleMode::WASH,
        'current_customer_name' => 'John Doe',
        'current_order_reference' => 'BK-9999',
    ]);

    $this->actingAs($staff);

    $response = $this->patchJson("/api/v1/staff/machines/{$machine->id}/status", [
        'status' => MachineStatus::AVAILABLE->value,
        'notes' => 'Laundry unloaded and folded.',
    ]);

    $response->assertOk()
        ->assertJsonPath('success', true)
        ->assertJsonPath('data.status', MachineStatus::AVAILABLE->value)
        ->assertJsonPath('data.current_cycle', null);

    $this->assertDatabaseHas('machines', [
        'id' => $machine->id,
        'status' => MachineStatus::AVAILABLE->value,
        'current_cycle_mode' => null,
        'current_customer_name' => null,
    ]);

    $this->assertDatabaseHas('machine_logs', [
        'machine_id' => $machine->id,
        'action' => 'unloaded',
        'previous_status' => MachineStatus::COMPLETED->value,
        'new_status' => MachineStatus::AVAILABLE->value,
        'triggered_by_user_id' => $staff->id,
    ]);
});

test('customer cannot adjust machine operational status', function () {
    $customer = User::factory()->customer()->create();
    $machine = Machine::factory()->create([
        'status' => MachineStatus::AVAILABLE,
    ]);

    $this->actingAs($customer);

    $response = $this->patchJson("/api/v1/staff/machines/{$machine->id}/status", [
        'status' => MachineStatus::MAINTENANCE->value,
    ]);

    $response->assertForbidden();
});

test('staff cannot edit machine specifications', function () {
    $staff = User::factory()->staff()->create();
    $machine = Machine::factory()->create([
        'name' => 'Machine 01',
    ]);

    $this->actingAs($staff);

    $response = $this->put(route('machines.update', $machine), [
        'name' => 'Tampered Machine Name',
        'wash_duration_minutes' => 30,
        'dry_duration_minutes' => 30,
    ]);

    $response->assertForbidden();
});
