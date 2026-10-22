<?php

use App\Enums\BookingQueuePriority;
use App\Enums\BookingServiceMode;
use App\Enums\BookingServiceType;
use App\Enums\BookingSlotStatus;
use App\Enums\BookingStatus;
use App\Enums\MachineStatus;
use App\Http\Resources\BookingResource;
use App\Jobs\AssignQueuedBookings;
use App\Models\Booking;
use App\Models\Machine;
use App\Models\User;
use App\Services\Booking\BookingService;
use App\Services\Booking\MachineCycleManager;
use App\Services\MachineService;
use Database\Seeders\BookingSeeder;
use Database\Seeders\DatabaseSeeder;
use Database\Seeders\MachineSeeder;
use Illuminate\Support\Facades\Bus;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Queue;
use Symfony\Component\HttpKernel\Exception\HttpException;

test('seeders create three sachet supplies and two booking scenarios without changing machine data', function () {
    $this->freezeTime();
    Queue::fake([AssignQueuedBookings::class]);

    $this->seed(DatabaseSeeder::class);

    $this->assertDatabaseCount('supplies', 3);
    $this->assertDatabaseMissing('supplies', ['name' => 'Zonrox Color-Safe Bleach Original (Gallon)']);
    foreach ([
        'Ariel Power Gel Liquid Detergent Sunrise Fresh (64g Sachet)',
        'Ariel Power Gel Liquid Detergent with Downy (60g Sachet)',
        'Downy Sunrise Fresh Fabric Conditioner (38ml Sachet)',
    ] as $name) {
        $this->assertDatabaseHas('supplies', ['name' => $name, 'unit' => 'sachets']);
    }
    $this->assertDatabaseCount('bookings', 2);
    $this->assertDatabaseCount('machines', 10);
    $this->assertDatabaseHas('machines', ['code' => 'W-01', 'status' => MachineStatus::RUNNING->value]);
    foreach (['D-01', 'W-04', 'D-04'] as $code) {
        $this->assertDatabaseHas('machines', ['code' => $code, 'status' => MachineStatus::RESERVED->value]);
    }
    foreach (['W-02', 'D-02', 'W-03', 'D-03', 'W-05', 'D-05'] as $code) {
        $this->assertDatabaseHas('machines', [
            'code' => $code,
            'status' => MachineStatus::AVAILABLE->value,
            'current_customer_name' => null,
            'current_order_reference' => null,
            'current_cycle_mode' => null,
            'current_cycle_started_at' => null,
            'current_cycle_ends_at' => null,
            'current_cycle_duration_minutes' => null,
            'current_cycle_notes' => null,
            'paused_remaining_seconds' => null,
            'paused_at' => null,
        ]);
    }
    foreach (Machine::query()->whereNotNull('current_order_reference')->get() as $machine) {
        $booking = Booking::query()->where('booking_code', $machine->current_order_reference)->firstOrFail();
        expect($machine->current_customer_name)->toBe($booking->customer_name);
        expect([$booking->assigned_washer_id, $booking->assigned_dryer_id])->toContain($machine->id);
    }
    $this->assertDatabaseHas('users', ['email' => 'staff@cleanqo.com', 'name' => 'Marco Santos']);
    $this->assertDatabaseHas('users', ['email' => 'customer@cleanqo.com', 'name' => 'Daniel Reyes', 'loyalty_points' => 10]);
    $customer = User::query()->where('email', 'customer@cleanqo.com')->firstOrFail();
    $this->assertDatabaseHas('bookings', [
        'customer_id' => $customer->id,
        'customer_name' => $customer->name,
        'queue_priority' => BookingQueuePriority::LOYALTY->value,
        'service_mode' => BookingServiceMode::DROP_OFF->value,
        'intake_status' => 'confirmed',
    ]);
    $this->assertDatabaseHas('bookings', [
        'customer_id' => null,
        'queue_priority' => BookingQueuePriority::REGULAR->value,
        'service_mode' => BookingServiceMode::SELF_SERVICE->value,
        'intake_status' => 'confirmed',
    ]);
    $resources = BookingResource::collection(Booking::query()->get())->resolve();
    expect(array_column($resources, 'slot_status'))->each->toBe(BookingSlotStatus::SLOT_SECURED->value);
    $machines = Machine::query()->orderBy('id')->get()->toArray();

    $this->seed(BookingSeeder::class);

    $this->assertDatabaseCount('bookings', 2);
    $this->assertDatabaseCount('booking_status_histories', 2);
    expect(Machine::query()->orderBy('id')->get()->toArray())->toBe($machines);
    Queue::assertNotPushed(AssignQueuedBookings::class);
});

test('reseeding unused machines clears stale cycles and paused state', function () {
    $this->freezeTime();
    $this->seed(DatabaseSeeder::class);
    $machine = Machine::query()->where('code', 'W-02')->firstOrFail();
    $machine->update([
        'status' => MachineStatus::PAUSED,
        'current_customer_name' => 'Old Customer',
        'current_order_reference' => 'OLD-BOOKING',
        'current_cycle_mode' => 'wash',
        'current_cycle_started_at' => now()->subMinutes(5),
        'current_cycle_ends_at' => now()->addMinutes(32),
        'current_cycle_duration_minutes' => 37,
        'current_cycle_notes' => 'Old cycle',
        'paused_remaining_seconds' => 1920,
        'paused_at' => now(),
    ]);

    $this->seed(MachineSeeder::class);

    $this->assertDatabaseHas('machines', [
        'id' => $machine->id,
        'status' => MachineStatus::AVAILABLE->value,
        'current_customer_name' => null,
        'current_order_reference' => null,
        'current_cycle_mode' => null,
        'current_cycle_started_at' => null,
        'current_cycle_ends_at' => null,
        'current_cycle_duration_minutes' => null,
        'current_cycle_notes' => null,
        'paused_remaining_seconds' => null,
        'paused_at' => null,
    ]);
});

test('new automatic bookings wait behind older compatible bookings', function () {
    Queue::fake([AssignQueuedBookings::class]);
    $washer = Machine::factory()->washer(1)->available()->create();
    $older = Booking::factory()->create([
        'service_type' => BookingServiceType::WASH,
        'service_mode' => BookingServiceMode::DROP_OFF,
        'status' => BookingStatus::PENDING,
        'slot_status' => BookingSlotStatus::QUEUED_WAITING,
    ]);

    $newer = app(BookingService::class)->createBooking([
        'customer_name' => 'New Customer',
        'service_type' => BookingServiceType::WASH,
        'weight_kg' => 8,
    ]);
    app()->call([new AssignQueuedBookings, 'handle']);

    expect($older->fresh()->assigned_washer_id)->toBe($washer->id);
    expect($newer->fresh()->assigned_washer_id)->toBeNull();
    expect($washer->fresh()->current_order_reference)->toBe($older->booking_code);
});

test('dry bookings beyond the first fifty waiters receive available dryers', function () {
    $dryer = Machine::factory()->dryer(2)->available()->create();
    Booking::factory()->count(50)->create([
        'service_type' => BookingServiceType::WASH,
        'service_mode' => BookingServiceMode::DROP_OFF,
        'status' => BookingStatus::PENDING,
        'slot_status' => BookingSlotStatus::QUEUED_WAITING,
    ]);
    $booking = Booking::factory()->create([
        'service_type' => BookingServiceType::DRY,
        'service_mode' => BookingServiceMode::DROP_OFF,
        'status' => BookingStatus::PENDING,
        'slot_status' => BookingSlotStatus::QUEUED_WAITING,
    ]);

    Bus::dispatchSync(new AssignQueuedBookings);

    expect($booking->fresh()->assigned_dryer_id)->toBe($dryer->id);
    expect($dryer->fresh()->status)->toBe(MachineStatus::RESERVED);
});

test('washer release during dryer transfer dispatches machine assignment', function () {
    Queue::fake([AssignQueuedBookings::class]);
    $washer = Machine::factory()->washer(1)->available()->create();
    $dryer = Machine::factory()->dryer(2)->available()->create();
    $booking = app(BookingService::class)->createBooking([
        'customer_name' => 'Transfer Customer',
        'service_type' => BookingServiceType::WASH_AND_DRY,
        'assigned_machine_id' => $washer->id,
    ]);

    app(BookingService::class)->updateStatus($booking, BookingStatus::DRYING);

    expect($washer->fresh()->status)->toBe(MachineStatus::AVAILABLE);
    expect($dryer->fresh()->status)->toBe(MachineStatus::RUNNING);
    Queue::assertPushed(AssignQueuedBookings::class, 1);
});

test('manual partial assignment remains queued and later receives its missing dryer', function () {
    Queue::fake([AssignQueuedBookings::class]);
    $washer = Machine::factory()->washer(1)->available()->create();
    $booking = Booking::factory()->create([
        'service_type' => BookingServiceType::WASH_AND_DRY,
        'service_mode' => BookingServiceMode::DROP_OFF,
        'status' => BookingStatus::PENDING,
        'slot_status' => BookingSlotStatus::QUEUED_WAITING,
    ]);

    $booking = app(BookingService::class)->assignStaffAndMachine($booking, null, null, washerId: $washer->id);

    expect($booking->slot_status)->toBe(BookingSlotStatus::QUEUED_WAITING);

    $dryer = Machine::factory()->dryer(2)->available()->create();
    app()->call([new AssignQueuedBookings, 'handle']);

    expect($booking->fresh()->assigned_dryer_id)->toBe($dryer->id);
    expect($booking->fresh()->assigned_washer_id)->toBe($washer->id);
    expect($booking->fresh()->slot_status)->toBe(BookingSlotStatus::SLOT_SECURED);
});

test('a counter slot flag cannot hide missing machine assignments', function () {
    Queue::fake([AssignQueuedBookings::class]);

    $booking = app(BookingService::class)->createBooking([
        'customer_name' => 'Counter Customer',
        'service_mode' => BookingServiceMode::DROP_OFF,
        'service_type' => BookingServiceType::WASH_AND_DRY,
        'has_available_slot' => true,
    ]);

    expect($booking->slot_status)->toBe(BookingSlotStatus::QUEUED_WAITING);
    Queue::assertPushed(AssignQueuedBookings::class, 1);
});

test('washing bookings remain eligible for their missing dryer after washer unloading', function () {
    Queue::fake([AssignQueuedBookings::class]);
    $washer = Machine::factory()->washer(1)->available()->create();
    $booking = app(BookingService::class)->createBooking([
        'customer_name' => 'Partial Customer',
        'service_type' => BookingServiceType::WASH_AND_DRY,
    ]);
    app(BookingService::class)->updateStatus($booking, BookingStatus::WASHING);
    app(MachineService::class)->updateStatus($washer, MachineStatus::COMPLETED);
    app(MachineService::class)->updateStatus($washer, MachineStatus::AVAILABLE);
    $dryer = Machine::factory()->dryer(2)->available()->create();

    app()->call([new AssignQueuedBookings, 'handle']);

    expect($booking->fresh()->status)->toBe(BookingStatus::WASHING);
    expect($booking->fresh()->assigned_dryer_id)->toBe($dryer->id);
    expect($booking->fresh()->slot_status)->toBe(BookingSlotStatus::SLOT_SECURED);
});

test('queue job attributes route database jobs with three attempts', function () {
    Bus::dispatch((new AssignQueuedBookings)->onConnection('database'));

    $job = DB::table('jobs')->first();
    expect($job->queue)->toBe('machine-assignment');
    $payload = json_decode($job->payload, true);
    expect($payload['maxTries'])->toBe(3);
    expect($payload['backoff'])->toBe('5,15,30');
    expect($payload['timeout'])->toBe(60);
    expect($payload['timeout'])->toBeLessThan(config('queue.connections.database.retry_after'));
});

test('assignment batches continue from the last processed booking without skipping waiters', function () {
    Queue::fake([AssignQueuedBookings::class]);
    $bookings = Booking::factory()->count(11)->create([
        'service_type' => BookingServiceType::WASH,
        'service_mode' => BookingServiceMode::DROP_OFF,
        'status' => BookingStatus::PENDING,
        'slot_status' => BookingSlotStatus::QUEUED_WAITING,
    ]);

    app()->call([new AssignQueuedBookings, 'handle']);

    Queue::assertPushed(AssignQueuedBookings::class, 1);
    Queue::assertPushed(AssignQueuedBookings::class, fn (AssignQueuedBookings $job): bool => $job->cursor['id'] === $bookings[9]->id);

    $washer = Machine::factory()->washer(1)->available()->create();
    $bookings->take(10)->each->update(['status' => BookingStatus::CANCELLED]);

    app()->call([new AssignQueuedBookings(['priority' => 2, 'intake_at' => $bookings[9]->created_at->toDateTimeString(), 'id' => $bookings[9]->id]), 'handle']);

    $this->assertDatabaseHas('bookings', [
        'id' => $bookings[10]->id,
        'assigned_washer_id' => $washer->id,
        'slot_status' => BookingSlotStatus::SLOT_SECURED->value,
    ]);
    Queue::assertPushed(AssignQueuedBookings::class, 1);
});

test('assignment does not dispatch another batch when fewer than ten waiters remain', function () {
    Queue::fake([AssignQueuedBookings::class]);
    Booking::factory()->count(9)->create([
        'service_type' => BookingServiceType::WASH,
        'service_mode' => BookingServiceMode::DROP_OFF,
        'status' => BookingStatus::PENDING,
        'slot_status' => BookingSlotStatus::QUEUED_WAITING,
    ]);

    app()->call([new AssignQueuedBookings, 'handle']);

    Queue::assertNothingPushed();
});

test('repeated assignment jobs preserve reserved machines without starting queued cycles', function () {
    $washer = Machine::factory()->washer(1)->available()->create(['total_cycles_count' => 0]);
    $booking = Booking::factory()->create([
        'service_type' => BookingServiceType::WASH,
        'service_mode' => BookingServiceMode::SELF_SERVICE,
        'status' => BookingStatus::PENDING,
        'slot_status' => BookingSlotStatus::QUEUED_WAITING,
    ]);

    Bus::dispatchSync(new AssignQueuedBookings);
    Bus::dispatchSync(new AssignQueuedBookings);

    expect($booking->fresh()->assigned_washer_id)->toBe($washer->id);
    expect($booking->fresh()->status)->toBe(BookingStatus::PENDING);
    expect($washer->fresh()->status)->toBe(MachineStatus::RESERVED);
    expect($washer->fresh()->total_cycles_count)->toBe(0);
});

test('dry-only bookings can use a dryer while older wash-only bookings wait for washers', function () {
    Queue::fake([AssignQueuedBookings::class]);
    $dryer = Machine::factory()->dryer(2)->available()->create();
    Booking::factory()->create([
        'service_type' => BookingServiceType::WASH,
        'service_mode' => BookingServiceMode::DROP_OFF,
        'status' => BookingStatus::PENDING,
        'slot_status' => BookingSlotStatus::QUEUED_WAITING,
    ]);

    $booking = app(BookingService::class)->createBooking([
        'customer_name' => 'Dry Customer',
        'service_type' => BookingServiceType::DRY,
        'service_mode' => BookingServiceMode::DROP_OFF,
    ]);

    expect($booking->assigned_dryer_id)->toBe($dryer->id);
    expect($booking->assigned_washer_id)->toBeNull();
});

test('dryer-first partial bookings later receive a washer from another bay', function () {
    Queue::fake([AssignQueuedBookings::class]);
    $dryer = Machine::factory()->dryer(2)->available()->create();
    $booking = app(BookingService::class)->createBooking([
        'customer_name' => 'Dryer First Customer',
        'service_type' => BookingServiceType::WASH_AND_DRY,
    ]);
    expect($booking->assigned_dryer_id)->toBe($dryer->id);
    expect($booking->slot_status)->toBe(BookingSlotStatus::QUEUED_WAITING);
    $washer = Machine::factory()->washer(1)->available()->create();

    app()->call([new AssignQueuedBookings, 'handle']);

    expect($booking->fresh()->assigned_washer_id)->toBe($washer->id);
    expect($booking->fresh()->assigned_dryer_id)->toBe($dryer->id);
    expect($booking->fresh()->slot_status)->toBe(BookingSlotStatus::SLOT_SECURED);
    expect($dryer->fresh()->status)->toBe(MachineStatus::RESERVED);
});

test('manual assignment rejects a dryer for a wash-only booking without reserving it', function () {
    $dryer = Machine::factory()->dryer(2)->available()->create();
    $booking = Booking::factory()->create([
        'service_type' => BookingServiceType::WASH,
        'service_mode' => BookingServiceMode::DROP_OFF,
        'status' => BookingStatus::PENDING,
        'slot_status' => BookingSlotStatus::QUEUED_WAITING,
    ]);

    expect(fn () => app(BookingService::class)->assignStaffAndMachine($booking, null, $dryer->id))
        ->toThrow(HttpException::class, 'The selected machine is not compatible with this service.');

    expect($dryer->fresh()->status)->toBe(MachineStatus::AVAILABLE);
    expect($booking->fresh()->assigned_machine_id)->toBeNull();
});

test('rolled-back machine release does not enqueue assignment or change its reservation', function () {
    config(['queue.default' => 'database']);
    $washer = Machine::factory()->washer(1)->create([
        'status' => MachineStatus::RESERVED,
        'current_order_reference' => 'OTHER-BOOKING',
    ]);
    DB::beginTransaction();

    app(MachineService::class)->updateStatus($washer, MachineStatus::AVAILABLE);
    DB::rollBack();

    expect($washer->fresh()->status)->toBe(MachineStatus::RESERVED);
    $this->assertDatabaseCount('jobs', 0);
});

test('a reserved machine cannot be started by another booking', function () {
    $washer = Machine::factory()->washer(1)->create([
        'status' => MachineStatus::RESERVED,
        'current_order_reference' => 'OTHER-BOOKING',
    ]);
    $booking = Booking::factory()->create([
        'service_type' => BookingServiceType::WASH,
        'service_mode' => BookingServiceMode::SELF_SERVICE,
        'status' => BookingStatus::PENDING,
    ]);

    expect(fn () => app(MachineCycleManager::class)->start($washer->id, $booking))
        ->toThrow(HttpException::class, 'The selected machine is reserved for another booking.');

    expect($washer->fresh()->status)->toBe(MachineStatus::RESERVED);
    expect($washer->fresh()->current_order_reference)->toBe('OTHER-BOOKING');
});

test('restarting the same running booking does not reset its timer or cycle count', function () {
    $washer = Machine::factory()->washer(1)->available()->create(['total_cycles_count' => 0]);
    $booking = app(BookingService::class)->createBooking([
        'customer_name' => 'Running Customer',
        'service_type' => BookingServiceType::WASH,
    ]);
    $endsAt = $washer->fresh()->current_cycle_ends_at;
    $this->travel(5)->minutes();

    app(MachineCycleManager::class)->start($washer->id, $booking);

    expect($washer->fresh()->current_cycle_ends_at->eq($endsAt))->toBeTrue();
    expect($washer->fresh()->total_cycles_count)->toBe(1);
});
