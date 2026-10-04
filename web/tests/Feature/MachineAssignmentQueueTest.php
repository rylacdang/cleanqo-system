<?php

use App\Enums\BookingServiceMode;
use App\Enums\BookingServiceType;
use App\Enums\BookingSlotStatus;
use App\Enums\BookingStatus;
use App\Enums\MachineStatus;
use App\Http\Resources\BookingResource;
use App\Jobs\AssignQueuedBookings;
use App\Models\Booking;
use App\Models\Machine;
use App\Services\Booking\MachineCycleManager;
use App\Services\BookingService;
use App\Services\MachineService;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Support\Facades\Bus;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Queue;
use Symfony\Component\HttpKernel\Exception\HttpException;

test('seeded queued booking secures available washer and dryer with valid slot statuses', function () {
    $this->freezeTime();
    Queue::fake([AssignQueuedBookings::class]);

    $this->seed(DatabaseSeeder::class);

    $booking = Booking::query()->where('booking_code', 'BKG-'.now()->format('Ymd').'-1005')->firstOrFail();
    $washer = Machine::query()->where('code', 'W-03')->firstOrFail();
    $dryer = Machine::query()->where('code', 'D-02')->firstOrFail();

    $this->assertDatabaseHas('bookings', [
        'id' => $booking->id,
        'slot_status' => BookingSlotStatus::SLOT_SECURED->value,
        'assigned_washer_id' => $washer->id,
        'assigned_dryer_id' => $dryer->id,
        'status' => BookingStatus::PENDING->value,
    ]);
    foreach ([$washer, $dryer] as $machine) {
        $this->assertDatabaseHas('machines', [
            'id' => $machine->id,
            'status' => MachineStatus::RESERVED->value,
            'current_order_reference' => $booking->booking_code,
        ]);
    }
    $resources = BookingResource::collection(Booking::query()->get())->resolve();
    expect($resources)->toHaveCount(7);
    expect(array_column($resources, 'slot_status'))->each->toBe(BookingSlotStatus::SLOT_SECURED->value);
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
