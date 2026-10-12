<?php

use App\Ai\Tools\ChangeOperationStatusTool;
use App\Ai\Tools\CreateBookingTool;
use App\Ai\Tools\GetServiceInfoTool;
use App\Enums\BookingStatus;
use App\Enums\MachineStatus;
use App\Events\OperationStatusChanged;
use App\Exceptions\OperationsPausedException;
use App\Jobs\AssignQueuedBookings;
use App\Models\Booking;
use App\Models\Machine;
use App\Models\OperationStatus;
use App\Models\Supply;
use App\Models\User;
use App\Repositories\Machine\MachineRepositoryInterface;
use App\Repositories\Operation\OperationRepositoryInterface;
use App\Services\Booking\BookingIntakeService;
use App\Services\Booking\MachineCycleManager;
use App\Services\Booking\BookingService;
use App\Services\MachineService;
use App\Services\OperationService;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Exceptions;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Schema;
use Laravel\Ai\Tools\Request;

it('requires confirmation and staff permission before an AI operation change', function (string $role, mixed $confirmed, string $action, bool $allowed) {
    $user = User::factory()->create(['role' => $role]);
    $tool = new ChangeOperationStatusTool($user, app(OperationService::class));
    $result = json_decode((string) $tool->handle(new Request(['action' => $action, 'confirmed' => $confirmed])), true);

    expect($result['success'])->toBeFalse();
    if (! $allowed) {
        expect($result['code'])->toBe('FORBIDDEN');
    } elseif ($action === 'pause') {
        expect($result['confirmation_required'])->toBeTrue();
    }
    expect(app(OperationRepositoryInterface::class)->status()->is_open)->toBeTrue();
    $this->assertDatabaseCount('operation_interruptions', 0);
})->with([
    'customer cannot pause' => ['customer', true, 'pause', false],
    'customer cannot reopen' => ['customer', true, 'reopen', false],
    'staff must confirm' => ['staff', false, 'pause', true],
    'missing confirmation' => ['staff', null, 'pause', true],
    'text is not a boolean confirmation' => ['staff', 'true', 'pause', true],
    'unknown action' => ['staff', true, 'stop_machine', true],
]);

it('AI operation changes preserve timers and tolerate repeated requests', function (string $role) {
    $this->freezeTime();
    Queue::fake([AssignQueuedBookings::class]);
    $user = User::factory()->create(['role' => $role]);
    $booking = Booking::factory()->create(['status' => BookingStatus::WASHING]);
    $machine = Machine::factory()->create([
        'status' => MachineStatus::RUNNING,
        'current_cycle_started_at' => now()->subMinutes(10),
        'current_cycle_ends_at' => now()->addMinutes(20),
        'current_cycle_duration_minutes' => 30,
        'current_order_reference' => $booking->booking_code,
        'total_cycles_count' => 7,
    ]);
    $tool = new ChangeOperationStatusTool($user, app(OperationService::class));

    for ($attempt = 0; $attempt < 2; $attempt++) {
        $result = json_decode((string) $tool->handle(new Request(['action' => 'pause', 'confirmed' => true])), true);
        expect($result['success'])->toBeTrue()
            ->and($result['operation']['is_open'])->toBeFalse();
    }
    expect($machine->fresh()->status)->toBe(MachineStatus::PAUSED)
        ->and($machine->fresh()->remaining_seconds)->toBe(1200);
    $this->assertDatabaseCount('operation_interruptions', 1);
    $this->assertDatabaseHas('operation_statuses', ['changed_by_user_id' => $user->id]);

    $this->travel(1)->hours();
    for ($attempt = 0; $attempt < 2; $attempt++) {
        $result = json_decode((string) $tool->handle(new Request(['action' => 'reopen', 'confirmed' => true])), true);
        expect($result['success'])->toBeTrue()
            ->and($result['operation']['is_open'])->toBeTrue();
    }
    expect($machine->fresh()->status)->toBe(MachineStatus::RUNNING)
        ->and($machine->fresh()->remaining_seconds)->toBe(1200)
        ->and($machine->fresh()->total_cycles_count)->toBe(7)
        ->and($machine->fresh()->current_order_reference)->toBe($booking->booking_code);
    Queue::assertPushed(AssignQueuedBookings::class, 1);
})->with(['staff', 'admin']);

it('reports AI operation failures without exposing internal details or claiming success', function () {
    Exceptions::fake();
    $user = User::factory()->staff()->create();
    $operationServices = $this->mock(OperationService::class);
    $operationServices->shouldReceive('close')->once()->with($user->id)
        ->andThrow(new RuntimeException('Private database connection details'));
    $tool = new ChangeOperationStatusTool($user, $operationServices);

    $result = json_decode((string) $tool->handle(new Request(['action' => 'pause', 'confirmed' => true])), true);

    expect($result['success'])->toBeFalse()
        ->and($result['error'])->toBe('Unable to change operation status. Check the current status before retrying.');
    Exceptions::assertReported(RuntimeException::class);
    expect(app(OperationRepositoryInterface::class)->status()->is_open)->toBeTrue();
});

it('broadcasts operation status using the client realtime contract', function () {
    $status = ['is_open' => false, 'closed_at' => now()->toISOString(), 'version' => 1];

    $event = new OperationStatusChanged($status);

    expect($event->broadcastOn()[0]->name)->toBe('private-operation')
        ->and($event->broadcastAs())->toBe('operation.status.changed')
        ->and($event->broadcastWith())->toBe($status);
});

it('defaults to open and permits only staff and admins to manage the shop', function () {
    foreach (['admin', 'staff', 'customer'] as $role) {
        $user = User::factory()->create(['role' => $role]);
        expect(Gate::forUser($user)->allows('manage-operations'))->toBe($role !== 'customer');
    }
    $this->getJson('/api/v1/operation/status')->assertUnauthorized();
    $customer = User::factory()->create(['role' => 'customer']);
    $this->actingAs($customer)->getJson('/api/v1/operation/status')->assertOk()->assertJsonPath('data.is_open', true);
    $this->actingAs($customer)->postJson('/api/v1/operation/close')->assertForbidden();
    $this->actingAs($customer)->postJson('/api/v1/operation/reopen')->assertForbidden();
});

it('rolls back and reapplies machine and pickup fields independently of shop state', function () {
    $pauseMigration = require database_path('migrations/2026_10_03_202514_add_pause_fields_to_machines_table.php');
    $pickupMigration = require database_path('migrations/2026_10_03_202516_add_pickup_review_fields_to_bookings_table.php');

    $pauseMigration->down();
    $pickupMigration->down();

    expect(Schema::hasColumn('machines', 'paused_at'))->toBeFalse()
        ->and(Schema::hasColumn('bookings', 'pickup_delayed'))->toBeFalse()
        ->and(Schema::hasTable('operation_statuses'))->toBeTrue()
        ->and(Schema::hasTable('operation_interruptions'))->toBeTrue();

    $pauseMigration->up();
    $pickupMigration->up();

    expect(Schema::hasColumn('machines', 'paused_remaining_seconds'))->toBeTrue()
        ->and(Schema::hasColumn('bookings', 'pickup_reviewed_by_user_id'))->toBeTrue();
});

it('pauses running cycles and resumes remaining time without another cycle', function () {
    $this->freezeTime();
    $this->travelTo(now()->startOfSecond());
    Queue::fake([AssignQueuedBookings::class]);
    $staff = User::factory()->create(['role' => 'staff']);
    $supply = Supply::factory()->create(['stock' => 20]);
    $booking = Booking::factory()->create(['status' => BookingStatus::WASHING, 'estimated_pickup_at' => now()->addHours(3)]);
    $machine = Machine::factory()->create([
        'status' => MachineStatus::RUNNING,
        'current_cycle_mode' => 'wash',
        'current_cycle_started_at' => now()->subMinutes(10),
        'current_cycle_ends_at' => now()->addMinutes(20),
        'current_cycle_duration_minutes' => 30,
        'current_order_reference' => $booking->booking_code,
        'total_cycles_count' => 7,
    ]);
    $this->actingAs($staff)->postJson('/api/v1/operation/close')->assertOk()->assertJsonPath('data.is_open', false);
    $paused = $machine->fresh();
    expect($paused->status)->toBe(MachineStatus::PAUSED)
        ->and($paused->remaining_seconds)->toBe(1200)
        ->and($paused->progress_percentage)->toBe(33);
    $this->travel(2)->hours();
    app(MachineRepositoryInterface::class)->syncExpiredCycles();
    expect($machine->fresh()->status)->toBe(MachineStatus::PAUSED)
        ->and($machine->fresh()->remaining_seconds)->toBe(1200);
    $this->postJson('/api/v1/operation/reopen')->assertOk();
    $resumed = $machine->fresh();
    expect($resumed->status)->toBe(MachineStatus::RUNNING)
        ->and($resumed->remaining_seconds)->toBe(1200)
        ->and($resumed->progress_percentage)->toBe(33)
        ->and($resumed->total_cycles_count)->toBe(7)
        ->and($resumed->current_order_reference)->toBe($booking->booking_code)
        ->and($booking->fresh()->status)->toBe(BookingStatus::WASHING)
        ->and($booking->fresh()->pickup_delayed)->toBeTrue();
    Queue::assertPushed(AssignQueuedBookings::class, 1);
    $this->travel(5)->minutes();
    $this->postJson('/api/v1/operation/close')->assertOk();
    $this->travel(1)->hours();
    $this->postJson('/api/v1/operation/reopen')->assertOk();
    expect($machine->fresh()->remaining_seconds)->toBe(900)
        ->and($machine->fresh()->total_cycles_count)->toBe(7)
        ->and((int) $supply->fresh()->stock)->toBe(20);
    $this->assertDatabaseCount('operation_interruptions', 2);
    $this->assertDatabaseHas('machine_logs', ['machine_id' => $machine->id, 'action' => 'cycle_paused']);
    $this->assertDatabaseHas('machine_logs', ['machine_id' => $machine->id, 'action' => 'cycle_resumed']);
});

it('reconciles expired cycles and leaves other machine states untouched', function () {
    $this->freezeTime();
    $this->travelTo(now()->startOfSecond());
    $staff = User::factory()->create(['role' => 'staff']);
    $expired = Machine::factory()->create(['status' => MachineStatus::RUNNING, 'current_cycle_ends_at' => now()->subSecond()]);
    foreach ([MachineStatus::AVAILABLE, MachineStatus::RESERVED, MachineStatus::COMPLETED, MachineStatus::MAINTENANCE, MachineStatus::OUT_OF_ORDER] as $status) {
        Machine::factory()->create(['status' => $status]);
    }
    app(OperationService::class)->close($staff->id);
    expect($expired->fresh()->status)->toBe(MachineStatus::COMPLETED);
    foreach ([MachineStatus::AVAILABLE, MachineStatus::RESERVED, MachineStatus::MAINTENANCE, MachineStatus::OUT_OF_ORDER] as $status) {
        $this->assertDatabaseHas('machines', ['status' => $status->value]);
    }
});

it('keeps repeated close and reopen requests idempotent', function () {
    Queue::fake([AssignQueuedBookings::class]);
    $staff = User::factory()->create(['role' => 'staff']);
    $operationServices = app(OperationService::class);
    $operationServices->close($staff->id);
    $operationServices->close($staff->id);
    expect(app(OperationRepositoryInterface::class)->status()->version)->toBe(1);
    $operationServices->reopen($staff->id);
    $operationServices->reopen($staff->id);
    expect(app(OperationRepositoryInterface::class)->status()->version)->toBe(2);
    $this->assertDatabaseCount('operation_interruptions', 1);
    Queue::assertPushed(AssignQueuedBookings::class, 1);
});

it('blocks service writes including queue and machine cycle entrypoints', function (string $operation) {
    Queue::fake([AssignQueuedBookings::class]);
    $staff = User::factory()->create(['role' => 'staff']);
    $booking = Booking::factory()->create(['status' => BookingStatus::PENDING]);
    $machine = Machine::factory()->available()->create();
    app(OperationService::class)->close($staff->id);
    $bookings = app(BookingService::class);
    $cycles = app(MachineCycleManager::class);
    $action = match ($operation) {
        'create' => fn () => $bookings->createBooking(['customer_name' => 'John Doe']),
        'intake-request' => fn () => app(BookingIntakeService::class)->createRequest([], $staff->id),
        'intake-confirm' => fn () => app(BookingIntakeService::class)->confirm($booking, [], $staff->id),
        'assign' => fn () => $bookings->assignStaffAndMachine($booking, $staff->id, $machine->id),
        'queue' => fn () => $bookings->assignQueuedMachines($booking),
        'status' => fn () => $bookings->updateStatus($booking, BookingStatus::CANCELLED),
        'cancel' => fn () => $bookings->cancelBooking($booking),
        'claim' => fn () => $bookings->claimBooking($booking, $staff->id),
        'machine-update' => fn () => app(MachineService::class)->updateMachine($machine->id, ['status' => 'running']),
        'machine-status' => fn () => app(MachineService::class)->updateStatus($machine, MachineStatus::RUNNING),
        'reserve' => fn () => $cycles->reserve($machine->id, $booking),
        'start' => fn () => $cycles->start($machine->id, $booking),
        'complete' => fn () => $cycles->complete($machine->id, $booking->booking_code),
        'release' => fn () => $cycles->release($machine->id, $booking->booking_code),
    };
    expect($action)->toThrow(OperationsPausedException::class);
    expect($machine->fresh()->status)->toBe(MachineStatus::AVAILABLE);
    $this->assertDatabaseCount('bookings', 1);
})->with(['create', 'intake-request', 'intake-confirm', 'assign', 'queue', 'status', 'cancel', 'claim', 'machine-update', 'machine-status', 'reserve', 'start', 'complete', 'release']);

it('stops queued assignment without dispatching another batch', function () {
    Queue::fake([AssignQueuedBookings::class]);
    $staff = User::factory()->create(['role' => 'staff']);
    Booking::factory()->count(12)->create();
    app(OperationService::class)->close($staff->id);
    app()->call([new AssignQueuedBookings, 'handle']);
    Queue::assertNothingPushed();
});

it('returns a recognizable API error while preserving existing booking reads', function () {
    Log::spy();

    $staff = User::factory()->create(['role' => 'staff']);
    $customer = User::factory()->create(['role' => 'customer']);
    $booking = Booking::factory()->create(['customer_id' => $customer->id, 'status' => BookingStatus::PENDING]);
    app(OperationService::class)->close($staff->id);
    $this->actingAs($customer)->postJson('/api/v1/customer/bookings/'.$booking->id.'/cancel')->assertConflict()->assertJsonPath('code', 'OPERATION_TEMPORARILY_CLOSED');
    $this->getJson('/api/v1/customer/bookings/'.$booking->id)->assertOk()->assertJsonPath('data.pickup_delayed', true);

    Log::shouldNotHaveReceived('error');
});

it('flags only unfinished bookings and permits staff to review pickup after reopening', function () {
    Queue::fake([AssignQueuedBookings::class]);
    $this->freezeTime();
    $this->travelTo(now()->startOfSecond());
    $staff = User::factory()->create(['role' => 'staff']);
    $original = now()->addHours(2);
    $booking = Booking::factory()->create(['status' => BookingStatus::WASHING, 'assigned_staff_id' => $staff->id, 'estimated_pickup_at' => $original]);
    foreach ([BookingStatus::READY_FOR_PICKUP, BookingStatus::COMPLETED, BookingStatus::CANCELLED] as $status) {
        Booking::factory()->create(['status' => $status]);
    }
    app(OperationService::class)->close($staff->id);
    expect($booking->fresh()->estimated_pickup_at->equalTo($original))->toBeTrue();
    foreach ([BookingStatus::READY_FOR_PICKUP, BookingStatus::COMPLETED, BookingStatus::CANCELLED] as $status) {
        $this->assertDatabaseHas('bookings', ['status' => $status->value, 'pickup_delayed' => false]);
    }
    $url = '/api/v1/bookings/'.$booking->id.'/pickup-review';
    $this->actingAs($staff)->patchJson($url)->assertConflict();
    app(OperationService::class)->reopen($staff->id);
    $this->patchJson($url, ['estimated_pickup_at' => 'invalid'])->assertUnprocessable();
    $this->patchJson($url, ['estimated_pickup_at' => now()->subHour()->toISOString()])->assertUnprocessable();
    $revised = now()->addHours(4);
    $this->patchJson($url, ['estimated_pickup_at' => $revised->toISOString()])->assertOk()->assertJsonPath('data.pickup_delayed', false);
    expect($booking->fresh()->estimated_pickup_at->equalTo($revised))->toBeTrue()
        ->and($booking->fresh()->pickup_reviewed_by_user_id)->toBe($staff->id);
    $this->assertDatabaseHas('booking_status_histories', ['booking_id' => $booking->id, 'action' => 'pickup_reviewed']);
});

it('rolls back closure and does not broadcast when its surrounding transaction fails', function () {
    Event::fake([OperationStatusChanged::class]);
    $staff = User::factory()->create(['role' => 'staff']);
    $machine = Machine::factory()->create(['status' => MachineStatus::RUNNING, 'current_cycle_ends_at' => now()->addMinutes(5)]);
    try {
        DB::transaction(function () use ($staff) {
            app(OperationService::class)->close($staff->id);
            throw new RuntimeException('Transaction failed');
        });
    } catch (RuntimeException) {
    }
    expect(OperationStatus::query()->findOrFail(1)->is_open)->toBeTrue()
        ->and($machine->fresh()->status)->toBe(MachineStatus::RUNNING);
    $this->assertDatabaseCount('operation_interruptions', 0);
    Event::assertNotDispatched(OperationStatusChanged::class);
});

it('keeps AI lookup available but rejects AI booking creation during closure', function () {
    $staff = User::factory()->create(['role' => 'staff']);
    $customer = User::factory()->create(['role' => 'customer']);
    app(OperationService::class)->close($staff->id);
    $info = json_decode((string) app(GetServiceInfoTool::class)->handle(new Request([])), true);
    expect($info['operation_is_open'])->toBeFalse();
    $tool = new CreateBookingTool($customer);
    $response = json_decode((string) $tool->handle(new Request(['service_type' => 'wash', 'service_mode' => 'drop_off'])), true);
    expect($response['code'])->toBe('OPERATION_TEMPORARILY_CLOSED');
    $this->assertDatabaseCount('bookings', 0);
});

it('restores FIFO queue allocation after reopening', function () {
    Queue::fake([AssignQueuedBookings::class]);
    $staff = User::factory()->create(['role' => 'staff']);
    $machine = Machine::factory()->washer(1)->available()->create();
    $first = Booking::factory()->create(['service_type' => 'wash', 'service_mode' => 'drop_off', 'status' => 'pending', 'slot_status' => 'queued_waiting']);
    $second = Booking::factory()->create(['service_type' => 'wash', 'service_mode' => 'drop_off', 'status' => 'pending', 'slot_status' => 'queued_waiting']);
    app(OperationService::class)->close($staff->id);
    app()->call([new AssignQueuedBookings, 'handle']);
    expect($first->fresh()->assigned_washer_id)->toBeNull();
    app(OperationService::class)->reopen($staff->id);
    app()->call([new AssignQueuedBookings, 'handle']);
    expect($first->fresh()->assigned_washer_id)->toBe($machine->id)
        ->and($second->fresh()->assigned_washer_id)->toBeNull();
    Queue::assertPushed(AssignQueuedBookings::class, 1);
});

it('confirms the original estimate and denies pickup review from other staff or customers', function () {
    Queue::fake([AssignQueuedBookings::class]);
    $this->freezeTime();
    $staff = User::factory()->create(['role' => 'staff']);
    $otherStaff = User::factory()->create(['role' => 'staff']);
    $customer = User::factory()->create(['role' => 'customer']);
    $booking = Booking::factory()->create(['status' => BookingStatus::PENDING, 'assigned_staff_id' => $staff->id, 'estimated_pickup_at' => now()->addHours(2)]);
    app(OperationService::class)->close($staff->id);
    app(OperationService::class)->reopen($staff->id);
    $url = '/api/v1/bookings/'.$booking->id.'/pickup-review';
    $this->actingAs($customer)->patchJson($url)->assertForbidden();
    $this->actingAs($otherStaff)->patchJson($url)->assertForbidden();
    $original = $booking->estimated_pickup_at;
    $this->actingAs($staff)->patchJson($url)->assertOk()->assertJsonPath('data.pickup_delayed', false);
    expect($booking->fresh()->estimated_pickup_at->equalTo($original))->toBeTrue()
        ->and($booking->fresh()->pickup_reviewed_by_user_id)->toBe($staff->id);
    Queue::assertPushed(AssignQueuedBookings::class, 1);
});

it('blocks an office booking write after closing through web settings', function () {
    Log::spy();

    $admin = User::factory()->create(['role' => 'admin']);
    $booking = Booking::factory()->create(['status' => BookingStatus::PENDING]);
    $this->actingAs($admin)->from('/settings/profile')->post('/operation/close')->assertRedirect('/settings/profile');
    $this->from('/bookings')->delete('/bookings/'.$booking->id)->assertRedirect('/bookings')->assertSessionHasErrors('operation');
    expect($booking->fresh()->status)->toBe(BookingStatus::PENDING);

    Log::shouldNotHaveReceived('error');
});

it('renders paused dashboard bays with frozen remaining time', function () {
    $this->freezeTime();
    $admin = User::factory()->admin()->create();
    Machine::factory()->washer(1)->create(['status' => MachineStatus::RUNNING, 'current_cycle_started_at' => now()->subMinutes(10), 'current_cycle_ends_at' => now()->addMinutes(20), 'current_cycle_duration_minutes' => 30]);
    app(OperationService::class)->close($admin->id);
    $this->travel(2)->hours();
    $this->actingAs($admin)->get(route('dashboard'))->assertOk()->assertInertia(fn ($page) => $page
        ->component('dashboard')
        ->where('operation.is_open', false)
        ->missing('shop')
        ->where('dashboard.equipment_bays.0.status', 'Paused')
        ->where('dashboard.equipment_bays.0.progress', 33)
        ->where('dashboard.equipment_bays.0.timeRemaining', '20m 00s'));
});
