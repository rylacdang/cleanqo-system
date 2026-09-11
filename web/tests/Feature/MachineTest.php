<?php

use App\Enums\MachineCycleMode;
use App\Enums\MachineStatus;
use App\Models\Machine;
use App\Models\MachineLog;
use App\Models\User;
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
            ->has('cycle_modes')
        );
});

test('admin can update machine specifications and metadata', function () {
    $admin = User::factory()->admin()->create();
    $machine = Machine::factory()->create([
        'name' => 'Machine 01',
        'code' => 'M-01',
        'model_number' => 'Old Model',
        'wash_duration_minutes' => 37,
        'dry_duration_minutes' => 40,
    ]);

    $this->actingAs($admin);

    $payload = [
        'name' => 'Machine 01 (Front Entrance)',
        'model_number' => 'LG Commercial Combo Pro-Wash 8KG',
        'serial_number' => 'SN-998822',
        'wash_duration_minutes' => 35,
        'dry_duration_minutes' => 42,
        'notes' => 'Inspected and serviced recently.',
    ];

    $response = $this->put(route('machines.update', $machine), $payload);
    $response->assertRedirect(route('machines.index'));

    $this->assertDatabaseHas('machines', [
        'id' => $machine->id,
        'name' => 'Machine 01 (Front Entrance)',
        'model_number' => 'LG Commercial Combo Pro-Wash 8KG',
        'serial_number' => 'SN-998822',
        'wash_duration_minutes' => 35,
        'dry_duration_minutes' => 42,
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

