<?php

use App\Ai\Tools\CreateBookingTool;
use App\Enums\BookingIntakeStatus;
use App\Enums\BookingQueuePriority;
use App\Enums\BookingServiceMode;
use App\Enums\BookingServiceType;
use App\Enums\BookingSlotStatus;
use App\Enums\BookingStatus;
use App\Enums\MachineStatus;
use App\Enums\MachineType;
use App\Events\LoyaltyPointsUpdated;
use App\Exceptions\OperationsPausedException;
use App\Http\Resources\BookingAssistantResource;
use App\Http\Resources\BookingResource;
use App\Http\Resources\CustomerResource;
use App\Http\Resources\UserResource;
use App\Jobs\AssignQueuedBookings;
use App\Models\Booking;
use App\Models\Machine;
use App\Models\User;
use App\Policies\BookingReviewPolicy;
use App\Repositories\Booking\BookingRepositoryInterface;
use App\Repositories\Loyalty\LoyaltyRepositoryInterface;
use App\Services\Booking\BookingIntakeService;
use App\Services\Booking\BookingReviewService;
use App\Services\Booking\BookingService;
use App\Services\Booking\MachineCycleManager;
use App\Services\LoyaltyService;
use App\Services\OperationService;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\Broadcast;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Queue;
use Inertia\Testing\AssertableInertia as Assert;
use Laravel\Ai\Tools\Request as ToolRequest;
use Symfony\Component\HttpKernel\Exception\HttpException;

function loyaltyWaiter(array $attributes = []): Booking
{
    return Booking::factory()->create(array_merge([
        'service_type' => BookingServiceType::WASH,
        'service_mode' => BookingServiceMode::DROP_OFF,
        'status' => BookingStatus::ASSIGNED,
        'slot_status' => BookingSlotStatus::QUEUED_WAITING,
        'intake_status' => BookingIntakeStatus::CONFIRMED,
        'intake_confirmed_at' => now(),
    ], $attributes))->refresh();
}

test('completed confirmed bookings earn five points once regardless of loads without historical backfill', function (int $loads) {
    Queue::fake([AssignQueuedBookings::class]);
    Event::fake([LoyaltyPointsUpdated::class]);
    $customer = User::factory()->customer()->create();
    loyaltyWaiter(['customer_id' => $customer->id, 'status' => BookingStatus::COMPLETED, 'loads_count' => 8]);
    $booking = loyaltyWaiter(['customer_id' => $customer->id, 'status' => BookingStatus::READY_FOR_PICKUP, 'loads_count' => $loads]);

    expect($customer->refresh()->loyalty_points)->toBe(0);
    app(BookingService::class)->updateStatus($booking, BookingStatus::COMPLETED);
    app(LoyaltyService::class)->awardCompletedBooking($booking);

    $this->assertDatabaseHas('users', ['id' => $customer->id, 'loyalty_points' => 5]);
    $this->assertDatabaseCount('loyalty_point_transactions', 1);
    $this->assertDatabaseHas('loyalty_point_transactions', ['booking_id' => $booking->id, 'points' => 5]);
    $this->assertDatabaseHas('bookings', ['id' => $booking->id, 'payment_status' => 'paid']);
    Event::assertDispatched(LoyaltyPointsUpdated::class, fn ($event) => $event->payload['loyalty_points'] === 5 && $event->payload['points_awarded'] === 5);
    expect(fn () => app(BookingService::class)->updateStatus($booking->refresh(), BookingStatus::COMPLETED))->toThrow(HttpException::class);
    expect($customer->refresh()->loyalty_points)->toBe(5);
})->with([1, 3, 10, 20]);

test('paid add-ons earn one booking bonus regardless of quantity or item count', function (int $loads, array $items, int $expectedPoints) {
    Queue::fake([AssignQueuedBookings::class]);
    Event::fake([LoyaltyPointsUpdated::class]);
    $customer = User::factory()->customer()->create();
    $booking = loyaltyWaiter(['customer_id' => $customer->id, 'status' => BookingStatus::READY_FOR_PICKUP, 'loads_count' => $loads]);
    app(BookingRepositoryInterface::class)->replaceItems($booking, array_map(fn (array $item): array => [
        'supply_name' => 'Laundry add-on',
        'quantity' => $item[0],
        'unit_price' => $item[1],
        'subtotal' => $item[0] * $item[1],
    ], $items));

    app(BookingService::class)->updateStatus($booking, BookingStatus::COMPLETED);
    app(LoyaltyService::class)->awardCompletedBooking($booking);

    $this->assertDatabaseHas('users', ['id' => $customer->id, 'loyalty_points' => $expectedPoints]);
    $this->assertDatabaseHas('loyalty_point_transactions', ['booking_id' => $booking->id, 'points' => $expectedPoints]);
    $this->assertDatabaseCount('loyalty_point_transactions', 1);
    Event::assertDispatched(LoyaltyPointsUpdated::class, fn ($event) => $event->payload['points_awarded'] === $expectedPoints);
})->with([
    'one paid add-on' => [1, [[1, 20]], 7],
    'multiple quantities and items' => [1, [[3, 20], [2, 10]], 7],
    'two loads with add-ons' => [2, [[1, 20]], 7],
    'three loads with multiple add-ons' => [3, [[3, 25], [1, 20], [2, 25]], 7],
    'free add-ons' => [1, [[2, 0]], 5],
    'zero quantity' => [1, [[0, 20]], 5],
    'free and paid add-ons' => [1, [[2, 0], [1, 20]], 7],
]);

test('one booking with add-ons and a review needs another completion to unlock priority', function () {
    Queue::fake([AssignQueuedBookings::class]);
    Event::fake([LoyaltyPointsUpdated::class]);
    $customer = User::factory()->customer()->create();
    $waiting = loyaltyWaiter(['customer_id' => $customer->id]);
    $first = loyaltyWaiter(['customer_id' => $customer->id, 'status' => BookingStatus::READY_FOR_PICKUP, 'loads_count' => 3]);
    app(BookingRepositoryInterface::class)->replaceItems($first, [
        ['supply_name' => 'Detergent', 'quantity' => 3, 'unit_price' => 25, 'subtotal' => 75],
        ['supply_name' => 'Softener', 'quantity' => 2, 'unit_price' => 25, 'subtotal' => 50],
    ]);

    app(BookingService::class)->updateStatus($first, BookingStatus::COMPLETED);

    expect($customer->refresh()->loyalty_points)->toBe(7);
    app(BookingReviewService::class)->submit($first->refresh(), $customer, ['rating' => 5]);
    expect($customer->refresh()->loyalty_points)->toBe(10);
    expect($waiting->refresh()->queue_priority)->toBe(BookingQueuePriority::REGULAR);
    expect(app(LoyaltyService::class)->resolvePriority($customer->id, null))->toBe(BookingQueuePriority::REGULAR);
    Queue::assertNotPushed(AssignQueuedBookings::class);
    $second = loyaltyWaiter(['customer_id' => $customer->id, 'status' => BookingStatus::READY_FOR_PICKUP, 'loads_count' => 2]);
    app(BookingService::class)->updateStatus($second, BookingStatus::COMPLETED);

    expect($customer->refresh()->loyalty_points)->toBe(15);
    expect($waiting->refresh()->queue_priority)->toBe(BookingQueuePriority::LOYALTY);
    $this->assertDatabaseCount('loyalty_point_transactions', 3);
    $this->assertDatabaseHas('loyalty_point_transactions', ['booking_id' => $first->id, 'type' => 'booking_completion', 'points' => 7]);
    $this->assertDatabaseHas('loyalty_point_transactions', ['booking_id' => $first->id, 'type' => 'booking_review', 'points' => 3]);
    $this->assertDatabaseHas('loyalty_point_transactions', ['booking_id' => $second->id, 'type' => 'booking_completion', 'points' => 5]);
    Event::assertDispatched(LoyaltyPointsUpdated::class, fn ($event) => $event->payload['booking_id'] === $second->id && $event->payload['loyalty_priority_eligible'] === true);
    Queue::assertPushed(AssignQueuedBookings::class);
});

test('loyalty priority starts at fifteen points', function (int $points, BookingQueuePriority $priority) {
    $customer = User::factory()->customer()->create(['loyalty_points' => $points]);

    expect(app(LoyaltyService::class)->resolvePriority($customer->id, null))->toBe($priority);
})->with([
    'below the threshold' => [14, BookingQueuePriority::REGULAR],
    'at the threshold' => [15, BookingQueuePriority::LOYALTY],
    'above the threshold' => [16, BookingQueuePriority::LOYALTY],
]);

test('loyalty awards require both completed status and paid payment', function (BookingStatus $status, string $paymentStatus) {
    Queue::fake([AssignQueuedBookings::class]);
    Event::fake([LoyaltyPointsUpdated::class]);
    $customer = User::factory()->customer()->create(['loyalty_points' => 5]);
    $waiting = loyaltyWaiter(['customer_id' => $customer->id]);
    $booking = loyaltyWaiter([
        'customer_id' => $customer->id,
        'status' => $status,
        'payment_status' => $paymentStatus,
        'loads_count' => 2,
    ]);
    app(BookingRepositoryInterface::class)->replaceItems($booking, [
        ['supply_name' => 'Detergent', 'quantity' => 1, 'unit_price' => 20, 'subtotal' => 20],
    ]);

    app(LoyaltyService::class)->awardCompletedBooking($booking);

    expect($customer->refresh()->loyalty_points)->toBe(5);
    expect($waiting->refresh()->queue_priority)->toBe(BookingQueuePriority::REGULAR);
    $this->assertDatabaseCount('loyalty_point_transactions', 0);
    Event::assertNotDispatched(LoyaltyPointsUpdated::class);
    Queue::assertNotPushed(AssignQueuedBookings::class);
})->with([
    'completed but unpaid' => [BookingStatus::COMPLETED, 'unpaid'],
    'ready and paid' => [BookingStatus::READY_FOR_PICKUP, 'paid'],
    'cancelled and paid' => [BookingStatus::CANCELLED, 'paid'],
]);

test('reaching fifteen points upgrades waiting bookings without replacing admin priority or reservations', function () {
    Queue::fake([AssignQueuedBookings::class]);
    $customer = User::factory()->customer()->create(['loyalty_points' => 8]);
    $waiting = loyaltyWaiter(['customer_id' => $customer->id]);
    $admin = loyaltyWaiter(['customer_id' => $customer->id, 'queue_priority' => BookingQueuePriority::ADMIN]);
    $washer = Machine::factory()->washer(1)->create(['status' => MachineStatus::RESERVED]);
    $partial = loyaltyWaiter(['customer_id' => $customer->id, 'service_type' => BookingServiceType::WASH_AND_DRY, 'status' => BookingStatus::WASHING, 'assigned_washer_id' => $washer->id]);
    $ready = loyaltyWaiter(['customer_id' => $customer->id, 'status' => BookingStatus::READY_FOR_PICKUP]);
    $completed = loyaltyWaiter(['customer_id' => $customer->id, 'status' => BookingStatus::READY_FOR_PICKUP, 'loads_count' => 1]);
    app(BookingRepositoryInterface::class)->replaceItems($completed, [
        ['supply_name' => 'Detergent', 'quantity' => 2, 'unit_price' => 20, 'subtotal' => 40],
    ]);

    app(BookingService::class)->updateStatus($completed, BookingStatus::COMPLETED);

    expect($customer->refresh()->loyalty_points)->toBe(15);
    expect($waiting->refresh()->queue_priority)->toBe(BookingQueuePriority::LOYALTY);
    expect($partial->refresh()->queue_priority)->toBe(BookingQueuePriority::LOYALTY);
    expect($partial->assigned_washer_id)->toBe($washer->id);
    expect($washer->refresh()->status)->toBe(MachineStatus::RESERVED);
    expect($admin->refresh()->queue_priority)->toBe(BookingQueuePriority::ADMIN);
    expect($ready->refresh()->queue_priority)->toBe(BookingQueuePriority::REGULAR);
    Queue::assertPushed(AssignQueuedBookings::class);
});

test('guests and noncustomer accounts receive no points', function (string $recipient) {
    Queue::fake([AssignQueuedBookings::class]);
    $user = $recipient === 'guest' ? null : User::factory()->staff()->create();
    $booking = loyaltyWaiter(['customer_id' => $user?->id, 'status' => BookingStatus::READY_FOR_PICKUP]);

    app(BookingService::class)->updateStatus($booking, BookingStatus::COMPLETED);

    $this->assertDatabaseCount('loyalty_point_transactions', 0);
})->with(['guest', 'staff']);

test('ready for pickup and cancellation do not award points', function (BookingStatus $target) {
    Queue::fake([AssignQueuedBookings::class]);
    $customer = User::factory()->customer()->create();
    $booking = loyaltyWaiter(['customer_id' => $customer->id, 'status' => $target === BookingStatus::CANCELLED ? BookingStatus::PENDING : BookingStatus::WASHING]);

    if ($target === BookingStatus::READY_FOR_PICKUP) {
        $washer = Machine::factory()->washer(1)->create(['status' => MachineStatus::COMPLETED]);
        $booking->update([
            'assigned_washer_id' => $washer->id,
            'assigned_machine_id' => $washer->id,
            'slot_status' => BookingSlotStatus::SLOT_SECURED,
        ]);
    }

    app(BookingService::class)->updateStatus($booking, $target);

    expect($customer->refresh()->loyalty_points)->toBe(0);
    $this->assertDatabaseCount('loyalty_point_transactions', 0);
})->with([BookingStatus::READY_FOR_PICKUP, BookingStatus::CANCELLED]);

test('award and priority upgrades roll back with booking completion', function () {
    config(['queue.default' => 'database']);
    Event::fake([LoyaltyPointsUpdated::class]);
    $customer = User::factory()->customer()->create(['loyalty_points' => 14]);
    $waiting = loyaltyWaiter(['customer_id' => $customer->id]);
    $booking = loyaltyWaiter(['customer_id' => $customer->id, 'status' => BookingStatus::READY_FOR_PICKUP, 'loads_count' => 1]);

    expect(fn () => DB::transaction(function () use ($booking) {
        app(BookingService::class)->updateStatus($booking, BookingStatus::COMPLETED);
        throw new RuntimeException('Rollback completion');
    }))->toThrow(RuntimeException::class);

    expect($customer->refresh()->loyalty_points)->toBe(14);
    expect($waiting->refresh()->queue_priority)->toBe(BookingQueuePriority::REGULAR);
    expect($booking->refresh()->status)->toBe(BookingStatus::READY_FOR_PICKUP);
    $this->assertDatabaseCount('loyalty_point_transactions', 0);
    Event::assertNotDispatched(LoyaltyPointsUpdated::class);
    $this->assertDatabaseCount('jobs', 0);
});

test('machine assignment uses priority then intake time then booking id', function (BookingServiceType $service) {
    $this->freezeTime();
    Queue::fake([AssignQueuedBookings::class]);
    $regular = loyaltyWaiter(['service_type' => $service, 'intake_confirmed_at' => now()->subHours(3)]);
    $loyal = loyaltyWaiter(['service_type' => $service, 'queue_priority' => BookingQueuePriority::LOYALTY, 'intake_confirmed_at' => now()->subHours(2)]);
    $admin = loyaltyWaiter(['service_type' => $service, 'queue_priority' => BookingQueuePriority::ADMIN]);
    $adminTie = loyaltyWaiter(['service_type' => $service, 'queue_priority' => BookingQueuePriority::ADMIN]);
    $machine = $service === BookingServiceType::DRY ? Machine::factory()->dryer(1)->create() : Machine::factory()->washer(1)->create();

    expect(app(BookingRepositoryInterface::class)->getQueuedBookings()->modelKeys())->toBe([$admin->id, $adminTie->id, $loyal->id, $regular->id]);
    app()->call([new AssignQueuedBookings, 'handle']);

    expect($machine->refresh()->current_order_reference)->toBe($admin->booking_code);
    expect($regular->refresh()->assigned_machine_id)->toBeNull();
    expect($loyal->refresh()->assigned_machine_id)->toBeNull();
})->with([BookingServiceType::WASH, BookingServiceType::DRY]);

test('admin creation overrides earlier regular waiters while submitted priority is ignored', function () {
    Queue::fake([AssignQueuedBookings::class]);
    $regular = loyaltyWaiter();
    $washer = Machine::factory()->washer(1)->create();
    $admin = User::factory()->admin()->create();

    $booking = app(BookingService::class)->createBooking(['service_type' => 'wash', 'service_mode' => 'drop_off', 'weight_kg' => 8, 'queue_priority' => 2], $admin->id);

    expect($booking->queue_priority)->toBe(BookingQueuePriority::ADMIN);
    expect($booking->assigned_washer_id)->toBe($washer->id);
    expect($regular->refresh()->assigned_washer_id)->toBeNull();
    expect($booking->created_by_user_id)->toBe($admin->id);
    app(BookingService::class)->assignStaffAndMachine($booking, User::factory()->staff()->create()->id, null);
    expect($booking->refresh()->queue_priority)->toBe(BookingQueuePriority::ADMIN);
});

test('admin web and staff api creations retain authenticated creator priority', function (string $entry) {
    Queue::fake([AssignQueuedBookings::class]);
    $admin = User::factory()->admin()->create();
    $payload = ['customer_name' => 'John Doe', 'service_type' => 'wash', 'service_mode' => 'drop_off', 'weight_kg' => 8];

    $this->actingAs($admin);
    if ($entry === 'web') {
        $this->post(route('bookings.store'), $payload)->assertRedirect();
    } else {
        $this->postJson('/api/v1/staff/bookings', $payload)->assertCreated()->assertJsonPath('data.queue_priority', 0);
    }

    $this->assertDatabaseHas('bookings', ['created_by_user_id' => $admin->id, 'queue_priority' => 0]);
})->with(['web', 'api']);

test('ai creation derives admin priority from the tool user', function () {
    Queue::fake([AssignQueuedBookings::class]);
    $admin = User::factory()->admin()->create();

    $result = json_decode((string) (new CreateBookingTool($admin))->handle(new ToolRequest(['service_type' => 'wash', 'weight_kg' => 8, 'customer_name' => 'John Doe'])), true);

    expect($result['success'])->toBeTrue();
    expect($result['queue_priority'])->toBe(0);
});

test('customer requests recalculate priority at physical intake and cannot reserve early', function () {
    Queue::fake([AssignQueuedBookings::class]);
    $customer = User::factory()->customer()->create();
    $request = app(BookingIntakeService::class)->createRequest(['service_type' => 'wash', 'customer_name' => $customer->name], $customer->id);
    $customer->update(['loyalty_points' => 15]);
    $olderArrival = loyaltyWaiter(['customer_id' => User::factory()->customer()->create(['loyalty_points' => 15])->id, 'queue_priority' => BookingQueuePriority::LOYALTY, 'intake_confirmed_at' => now()->subMinute()]);
    $washer = Machine::factory()->washer(1)->create();

    $received = app(BookingIntakeService::class)->confirm($request, ['weight_kg' => 8, 'loads_count' => 1], User::factory()->staff()->create()->id);
    app()->call([new AssignQueuedBookings, 'handle']);

    expect($received->queue_priority)->toBe(BookingQueuePriority::LOYALTY);
    expect($washer->refresh()->current_order_reference)->toBe($olderArrival->booking_code);
    expect($received->assigned_washer_id)->toBeNull();
});

test('manual reservation assignment and cycle start cannot bypass higher priority waiters', function (string $path) {
    Queue::fake([AssignQueuedBookings::class]);
    loyaltyWaiter(['queue_priority' => BookingQueuePriority::ADMIN]);
    $regular = loyaltyWaiter();
    $washer = Machine::factory()->washer(1)->create(['total_cycles_count' => 0]);
    $action = match ($path) {
        'reserve' => fn () => app(MachineCycleManager::class)->reserve($washer->id, $regular),
        'start' => fn () => app(MachineCycleManager::class)->start($washer->id, $regular),
        'assign' => fn () => app(BookingService::class)->assignStaffAndMachine($regular, null, null, washerId: $washer->id),
        'fallback' => fn () => app(BookingService::class)->updateStatus($regular, BookingStatus::WASHING),
    };

    expect($action)->toThrow(HttpException::class);

    expect($washer->refresh()->status)->toBe(MachineStatus::AVAILABLE);
    expect($washer->total_cycles_count)->toBe(0);
    expect($regular->refresh()->assigned_washer_id)->toBeNull();
})->with(['reserve', 'start', 'assign', 'fallback']);

test('customer creation rejects protected loyalty fields', function (string $field) {
    $customer = User::factory()->customer()->create();

    $this->actingAs($customer)->postJson('/api/v1/customer/bookings', ['service_type' => 'wash', $field => 100])
        ->assertUnprocessable()->assertJsonValidationErrors($field);

    $this->assertDatabaseCount('bookings', 0);
    expect($customer->refresh()->loyalty_points)->toBe(0);
})->with(['loyalty_points', 'queue_priority', 'created_by_user_id']);

test('closed operation blocks points and assignments and reopening restores priority order', function () {
    Queue::fake([AssignQueuedBookings::class]);
    $customer = User::factory()->customer()->create();
    $ready = loyaltyWaiter(['customer_id' => $customer->id, 'status' => BookingStatus::READY_FOR_PICKUP]);
    $adminBooking = loyaltyWaiter(['queue_priority' => BookingQueuePriority::ADMIN]);
    loyaltyWaiter();
    $washer = Machine::factory()->washer(1)->create();
    $admin = User::factory()->admin()->create();
    app(OperationService::class)->close($admin->id);

    expect(fn () => app(BookingService::class)->updateStatus($ready, BookingStatus::COMPLETED))->toThrow(OperationsPausedException::class);
    app()->call([new AssignQueuedBookings, 'handle']);
    expect($washer->refresh()->status)->toBe(MachineStatus::AVAILABLE);
    $this->assertDatabaseCount('loyalty_point_transactions', 0);
    app(OperationService::class)->reopen($admin->id);
    app()->call([new AssignQueuedBookings, 'handle']);

    expect($washer->refresh()->current_order_reference)->toBe($adminBooking->booking_code);
});

test('loyalty resources and events expose account fields only on authorized channels', function () {
    $customer = User::factory()->customer()->create(['loyalty_points' => 15]);
    $staff = User::factory()->staff()->create();
    $admin = User::factory()->admin()->create();
    $booking = loyaltyWaiter(['queue_priority' => BookingQueuePriority::LOYALTY]);

    $user = (new UserResource($customer->refresh()))->resolve();
    expect($user['loyalty_points'])->toBe(15);
    expect($user['loyalty_priority_eligible'])->toBeTrue();
    expect($user['loyalty_priority_threshold'])->toBe(15);
    $customerResource = (new CustomerResource($customer))->resolve();
    expect($customerResource['loyalty_points'])->toBe(15);
    expect($customerResource['loyalty_priority_eligible'])->toBeTrue();
    expect($customerResource['loyalty_priority_threshold'])->toBe(15);
    expect((new BookingResource($booking))->resolve()['queue_priority'])->toBe(1);
    expect((new BookingAssistantResource($booking))->resolve()['queue_priority_label'])->toBe('Loyalty priority');
    $callbacks = Broadcast::getChannels();
    expect($callbacks['bookings.staff']($customer))->toBeFalse();
    expect($callbacks['bookings.staff']($staff))->toBeTrue();
    expect($callbacks['bookings.staff']($admin))->toBeTrue();
    expect($callbacks['App.Models.User.{id}']($customer, $staff->id))->toBeFalse();
    $event = new LoyaltyPointsUpdated(['customer_id' => $customer->id]);
    expect(array_map(fn ($channel) => $channel->name, $event->broadcastOn()))->toBe(['private-App.Models.User.'.$customer->id, 'private-bookings.staff']);
    expect($event->broadcastAs())->toBe('loyalty.points.updated');
});

test('priority batching reaches lower id bookings in later priority groups', function () {
    Queue::fake([AssignQueuedBookings::class]);
    $dry = loyaltyWaiter(['service_type' => BookingServiceType::DRY]);
    for ($i = 0; $i < 10; $i++) {
        loyaltyWaiter(['queue_priority' => BookingQueuePriority::ADMIN]);
    }
    $dryer = Machine::factory()->dryer(1)->create();

    app()->call([new AssignQueuedBookings, 'handle']);
    $continuation = Queue::pushed(AssignQueuedBookings::class)->first();
    app()->call([$continuation, 'handle']);

    expect($dry->refresh()->assigned_dryer_id)->toBe($dryer->id);
});

test('priority upgrades restart scanning when a booking moves behind the current cursor', function () {
    Queue::fake([AssignQueuedBookings::class]);
    $customer = User::factory()->customer()->create(['loyalty_points' => 14]);
    $waiting = loyaltyWaiter(['customer_id' => $customer->id, 'intake_confirmed_at' => now()->subHour()]);
    for ($i = 0; $i < 10; $i++) {
        loyaltyWaiter(['queue_priority' => BookingQueuePriority::LOYALTY]);
    }
    app()->call([new AssignQueuedBookings, 'handle']);
    $continuation = Queue::pushed(AssignQueuedBookings::class)->first();
    $ready = loyaltyWaiter(['customer_id' => $customer->id, 'status' => BookingStatus::READY_FOR_PICKUP, 'loads_count' => 1]);

    app(BookingService::class)->updateStatus($ready, BookingStatus::COMPLETED);
    $washer = Machine::factory()->washer(1)->create();
    app()->call([$continuation, 'handle']);
    expect($washer->refresh()->status)->toBe(MachineStatus::AVAILABLE);
    app()->call([new AssignQueuedBookings, 'handle']);

    expect($washer->refresh()->current_order_reference)->toBe($waiting->booking_code);
    Queue::assertPushed(AssignQueuedBookings::class, fn ($job) => $job->cursor === null);
});

test('a higher priority waiter never takes an existing reservation or interrupts its cycle', function () {
    Queue::fake([AssignQueuedBookings::class]);
    $regular = loyaltyWaiter();
    $washer = Machine::factory()->washer(1)->create([
        'status' => MachineStatus::RESERVED,
        'current_order_reference' => $regular->booking_code,
        'total_cycles_count' => 0,
    ]);
    $regular->update(['assigned_washer_id' => $washer->id, 'assigned_machine_id' => $washer->id, 'slot_status' => BookingSlotStatus::SLOT_SECURED]);
    $admin = loyaltyWaiter(['queue_priority' => BookingQueuePriority::ADMIN]);

    app(MachineCycleManager::class)->start($washer->id, $regular);
    app()->call([new AssignQueuedBookings, 'handle']);

    expect($washer->refresh()->status)->toBe(MachineStatus::RUNNING);
    expect($washer->current_order_reference)->toBe($regular->booking_code);
    expect($washer->total_cycles_count)->toBe(1);
    expect($admin->refresh()->assigned_washer_id)->toBeNull();
});

test('loyalty customers get priority in both service modes without buying a different service', function (BookingServiceMode $mode) {
    Queue::fake([AssignQueuedBookings::class]);
    $regular = loyaltyWaiter();
    $customer = User::factory()->customer()->create(['loyalty_points' => 15]);
    $washer = Machine::factory()->washer(1)->create(['total_cycles_count' => 0]);

    $booking = app(BookingService::class)->createBooking([
        'customer_id' => $customer->id, 'service_type' => 'wash', 'service_mode' => $mode,
        'weight_kg' => 8, 'queue_priority' => 0,
    ], User::factory()->staff()->create()->id);

    expect($booking->queue_priority)->toBe(BookingQueuePriority::LOYALTY);
    expect($booking->assigned_washer_id)->toBe($washer->id);
    expect($regular->refresh()->assigned_washer_id)->toBeNull();
})->with([BookingServiceMode::DROP_OFF, BookingServiceMode::SELF_SERVICE]);

test('failed realtime delivery cannot undo completion or points', function () {
    Queue::fake([AssignQueuedBookings::class]);
    Event::listen(LoyaltyPointsUpdated::class, function () {
        throw new RuntimeException('Realtime delivery unavailable');
    });
    $customer = User::factory()->customer()->create();
    $booking = loyaltyWaiter(['customer_id' => $customer->id, 'status' => BookingStatus::READY_FOR_PICKUP, 'loads_count' => 1]);

    $completed = app(BookingService::class)->updateStatus($booking, BookingStatus::COMPLETED);

    expect($completed->status)->toBe(BookingStatus::COMPLETED);
    expect($customer->refresh()->loyalty_points)->toBe(5);
    $this->assertDatabaseCount('loyalty_point_transactions', 1);
});

test('booking reviews earn three points for every rating in both service modes', function (int $rating, BookingServiceMode $mode) {
    Event::fake([LoyaltyPointsUpdated::class]);
    Queue::fake([AssignQueuedBookings::class]);
    $customer = User::factory()->customer()->create();
    $booking = loyaltyWaiter([
        'customer_id' => $customer->id, 'status' => BookingStatus::COMPLETED,
        'payment_status' => 'paid', 'service_mode' => $mode, 'created_at' => now()->subYear(),
    ]);

    $this->actingAs($customer)->postJson('/api/v1/customer/bookings/'.$booking->id.'/review', ['rating' => $rating])
        ->assertCreated()
        ->assertJsonPath('data.review.rating', $rating)
        ->assertJsonPath('data.review.comment', null)
        ->assertJsonPath('data.review.points_awarded', 3)
        ->assertJsonPath('data.review.booking_code', $booking->booking_code)
        ->assertJsonPath('data.review.customer_name', $customer->name)
        ->assertJsonPath('data.loyalty_points', 3);

    $this->assertDatabaseHas('loyalty_point_transactions', [
        'booking_id' => $booking->id, 'type' => 'booking_review', 'points' => 3, 'actor_user_id' => $customer->id,
    ]);
    expect($customer->refresh()->loyalty_points)->toBe(3);
    Event::assertDispatchedTimes(LoyaltyPointsUpdated::class, 1);
})->with([1, 2, 3, 4, 5])->with([BookingServiceMode::DROP_OFF, BookingServiceMode::SELF_SERVICE]);

test('duplicate review submission preserves the original and does not reward again', function () {
    Event::fake([LoyaltyPointsUpdated::class]);
    $customer = User::factory()->customer()->create();
    $booking = loyaltyWaiter(['customer_id' => $customer->id, 'status' => BookingStatus::COMPLETED, 'payment_status' => 'paid']);
    app(BookingReviewService::class)->submit($booking, $customer, ['rating' => 1, 'comment' => 'First review']);

    $this->actingAs($customer)->postJson('/api/v1/customer/bookings/'.$booking->id.'/review', ['rating' => 5, 'comment' => 'Retry'])
        ->assertOk()->assertJsonPath('data.review.rating', 1)->assertJsonPath('data.review.comment', 'First review');

    $this->assertDatabaseCount('booking_reviews', 1);
    $this->assertDatabaseCount('loyalty_point_transactions', 1);
    expect($customer->refresh()->loyalty_points)->toBe(3);
    Event::assertDispatchedTimes(LoyaltyPointsUpdated::class, 1);
});

test('customers can edit reviews and clear comments without additional points', function () {
    Event::fake([LoyaltyPointsUpdated::class]);
    $customer = User::factory()->customer()->create();
    $booking = loyaltyWaiter(['customer_id' => $customer->id, 'status' => BookingStatus::COMPLETED, 'payment_status' => 'paid']);
    app(BookingReviewService::class)->submit($booking, $customer, ['rating' => 1, 'comment' => 'Original']);

    $this->actingAs($customer)->patchJson('/api/v1/customer/bookings/'.$booking->id.'/review', ['rating' => 4, 'comment' => '   '])
        ->assertOk()->assertJsonPath('data.rating', 4)->assertJsonPath('data.comment', null);

    $this->assertDatabaseHas('booking_reviews', ['booking_id' => $booking->id, 'rating' => 4, 'comment' => null]);
    expect($customer->refresh()->loyalty_points)->toBe(3);
    $this->assertDatabaseCount('loyalty_point_transactions', 1);
    Event::assertDispatchedTimes(LoyaltyPointsUpdated::class, 1);
});

test('review edits validate input without changing the saved review or rewards', function (array $payload, string $field) {
    Event::fake([LoyaltyPointsUpdated::class]);
    $customer = User::factory()->customer()->create();
    $booking = loyaltyWaiter(['customer_id' => $customer->id, 'status' => BookingStatus::COMPLETED, 'payment_status' => 'paid']);
    app(BookingReviewService::class)->submit($booking, $customer, ['rating' => 1, 'comment' => 'Original']);

    $this->actingAs($customer)->patchJson('/api/v1/customer/bookings/'.$booking->id.'/review', $payload)
        ->assertUnprocessable()->assertJsonValidationErrors($field);

    $this->assertDatabaseHas('booking_reviews', ['booking_id' => $booking->id, 'rating' => 1, 'comment' => 'Original']);
    expect($customer->refresh()->loyalty_points)->toBe(3);
    $this->assertDatabaseCount('loyalty_point_transactions', 1);
    Event::assertDispatchedTimes(LoyaltyPointsUpdated::class, 1);
})->with([
    'missing rating' => [[], 'rating'],
    'invalid rating' => [['rating' => 6], 'rating'],
    'markup' => [['rating' => 3, 'comment' => '<b>Great</b>'], 'comment'],
    'reward spoof' => [['rating' => 3, 'points' => 300], 'points'],
]);

test('review validation rejects invalid ratings comments and reward spoofing', function (array $payload, string $field) {
    $customer = User::factory()->customer()->create();
    $booking = loyaltyWaiter(['customer_id' => $customer->id, 'status' => BookingStatus::COMPLETED, 'payment_status' => 'paid']);

    $this->actingAs($customer)->postJson('/api/v1/customer/bookings/'.$booking->id.'/review', $payload)
        ->assertUnprocessable()->assertJsonValidationErrors($field);

    $this->assertDatabaseCount('booking_reviews', 0);
    expect($customer->refresh()->loyalty_points)->toBe(0);
})->with([
    'missing rating' => [[], 'rating'],
    'zero' => [['rating' => 0], 'rating'],
    'six' => [['rating' => 6], 'rating'],
    'fraction' => [['rating' => 2.5], 'rating'],
    'text' => [['rating' => 'bad'], 'rating'],
    'long comment' => [['rating' => 3, 'comment' => str_repeat('a', 1001)], 'comment'],
    'array comment' => [['rating' => 3, 'comment' => []], 'comment'],
    'markup' => [['rating' => 3, 'comment' => '<b>Great</b>'], 'comment'],
    'customer spoof' => [['rating' => 3, 'customer_id' => 1], 'customer_id'],
    'booking spoof' => [['rating' => 3, 'booking_id' => 1], 'booking_id'],
    'points spoof' => [['rating' => 3, 'points' => 300], 'points'],
    'balance spoof' => [['rating' => 3, 'loyalty_points' => 300], 'loyalty_points'],
    'type spoof' => [['rating' => 3, 'type' => 'booking_completion'], 'type'],
    'reward spoof' => [['rating' => 3, 'reward_type' => 'booking_completion'], 'reward_type'],
]);

test('only completed paid bookings can receive reviews', function (BookingStatus $status, string $payment) {
    $customer = User::factory()->customer()->create();
    $booking = loyaltyWaiter(['customer_id' => $customer->id, 'status' => $status, 'payment_status' => $payment]);

    $this->actingAs($customer)->postJson('/api/v1/customer/bookings/'.$booking->id.'/review', ['rating' => 5])->assertUnprocessable();

    $this->assertDatabaseCount('booking_reviews', 0);
    $this->assertDatabaseCount('loyalty_point_transactions', 0);
})->with([
    [BookingStatus::PENDING, 'paid'],
    [BookingStatus::READY_FOR_PICKUP, 'paid'],
    [BookingStatus::CANCELLED, 'paid'],
    [BookingStatus::COMPLETED, 'unpaid'],
]);

test('review endpoints require authentication', function (string $method) {
    $booking = loyaltyWaiter();
    $this->json($method, '/api/v1/customer/bookings/'.$booking->id.'/review', ['rating' => 5])->assertUnauthorized();
})->with(['GET', 'POST', 'PATCH']);

test('other customers staff admins and guests cannot submit or read a customer review', function (string $role) {
    $owner = User::factory()->customer()->create();
    $actor = User::factory()->{$role}()->create();
    $booking = loyaltyWaiter(['customer_id' => $owner->id, 'status' => BookingStatus::COMPLETED, 'payment_status' => 'paid']);

    $this->actingAs($actor)->postJson('/api/v1/customer/bookings/'.$booking->id.'/review', ['rating' => 5])->assertForbidden();
    $this->getJson('/api/v1/customer/bookings/'.$booking->id.'/review')->assertForbidden();
    $this->patchJson('/api/v1/customer/bookings/'.$booking->id.'/review', ['rating' => 5])->assertForbidden();

    expect((new BookingReviewPolicy)->create($actor, $booking))->toBeFalse();
    $booking->update(['customer_id' => null]);
    $this->postJson('/api/v1/customer/bookings/'.$booking->id.'/review', ['rating' => 5])->assertForbidden();
})->with(['customer', 'staff', 'admin']);

test('reviews are private and paginated with booking and rating filters', function (string $role) {
    Event::fake([LoyaltyPointsUpdated::class]);
    $owner = User::factory()->customer()->create();
    $other = User::factory()->customer()->create();
    $actor = $role === 'customer' ? $owner : User::factory()->{$role}()->create();
    $bookings = collect([$owner, $other])->map(function (User $customer) {
        $booking = loyaltyWaiter(['customer_id' => $customer->id, 'status' => BookingStatus::COMPLETED, 'payment_status' => 'paid']);
        app(BookingReviewService::class)->submit($booking, $customer, ['rating' => 4]);

        return $booking;
    });

    $reviewUrl = $role === 'customer' ? '/api/v1/customer/reviews' : '/api/v1/staff/reviews';

    $this->actingAs($actor)->getJson($reviewUrl.'?per_page=1')
        ->assertOk()->assertJsonPath('data.total', $role === 'customer' ? 1 : 2)
        ->assertJsonCount(1, 'data.data');
    $this->getJson($reviewUrl.'?booking_id='.$bookings->last()->id.'&rating=4')
        ->assertOk()->assertJsonPath('data.total', $role === 'customer' ? 0 : 1);
    $this->getJson($reviewUrl.'?rating=5')->assertOk()->assertJsonPath('data.total', 0);
    $this->getJson($reviewUrl.'?per_page=101')->assertUnprocessable();
})->with(['customer', 'staff', 'admin']);

test('review details return null before submission and booking resources expose eligibility', function () {
    Event::fake([LoyaltyPointsUpdated::class]);
    $customer = User::factory()->customer()->create();
    $booking = loyaltyWaiter(['customer_id' => $customer->id, 'status' => BookingStatus::COMPLETED, 'payment_status' => 'paid']);

    $this->actingAs($customer)->getJson('/api/v1/customer/bookings/'.$booking->id.'/review')->assertOk()->assertJsonPath('data', null);
    $this->getJson('/api/v1/customer/bookings/'.$booking->id)->assertOk()->assertJsonPath('data.can_review', true)->assertJsonPath('data.review', null);
    $this->patchJson('/api/v1/customer/bookings/'.$booking->id.'/review', ['rating' => 5])->assertNotFound();
    app(BookingReviewService::class)->submit($booking, $customer, ['rating' => 2]);
    $this->getJson('/api/v1/customer/bookings/'.$booking->id)->assertOk()->assertJsonPath('data.can_review', false)->assertJsonPath('data.review.rating', 2);
});

test('review points and completion points do not suppress each other', function (bool $reviewFirst) {
    Event::fake([LoyaltyPointsUpdated::class]);
    $customer = User::factory()->customer()->create();
    $booking = loyaltyWaiter(['customer_id' => $customer->id, 'status' => BookingStatus::COMPLETED, 'payment_status' => 'paid', 'loads_count' => 2]);
    $review = fn () => app(BookingReviewService::class)->submit($booking, $customer, ['rating' => 1]);
    $completion = fn () => app(LoyaltyService::class)->awardCompletedBooking($booking);

    $reviewFirst ? $review() : $completion();
    $reviewFirst ? $completion() : $review();
    $review();
    $completion();

    expect($customer->refresh()->loyalty_points)->toBe(8);
    $this->assertDatabaseCount('loyalty_point_transactions', 2);
    $this->assertDatabaseHas('loyalty_point_transactions', ['booking_id' => $booking->id, 'type' => 'booking_completion', 'points' => 5]);
    $this->assertDatabaseHas('loyalty_point_transactions', ['booking_id' => $booking->id, 'type' => 'booking_review', 'points' => 3]);
})->with([true, false]);

test('review threshold upgrades waiting work during pauses without assigning machines', function (bool $open) {
    Event::fake([LoyaltyPointsUpdated::class]);
    Queue::fake([AssignQueuedBookings::class]);
    $customer = User::factory()->customer()->create(['loyalty_points' => 12]);
    $staff = User::factory()->staff()->create();
    $waiting = loyaltyWaiter(['customer_id' => $customer->id]);
    $admin = loyaltyWaiter(['customer_id' => $customer->id, 'queue_priority' => BookingQueuePriority::ADMIN]);
    $washer = Machine::factory()->washer(1)->create(['total_cycles_count' => 0]);
    $booking = loyaltyWaiter(['customer_id' => $customer->id, 'status' => BookingStatus::COMPLETED, 'payment_status' => 'paid']);

    if (! $open) {
        app(OperationService::class)->close($staff->id);
        Queue::fake([AssignQueuedBookings::class]);
    }

    $this->actingAs($customer)->postJson('/api/v1/customer/bookings/'.$booking->id.'/review', ['rating' => 1])->assertCreated();

    expect($customer->refresh()->loyalty_points)->toBe(15)
        ->and($waiting->refresh()->queue_priority)->toBe(BookingQueuePriority::LOYALTY)
        ->and($admin->refresh()->queue_priority)->toBe(BookingQueuePriority::ADMIN)
        ->and($washer->refresh()->status)->toBe(MachineStatus::AVAILABLE)
        ->and($washer->total_cycles_count)->toBe(0);

    Event::assertDispatched(LoyaltyPointsUpdated::class, fn ($event) => $event->payload['affected_booking_ids'] === [$waiting->id]);

    if ($open) {
        Queue::assertPushed(AssignQueuedBookings::class);
    } else {
        Queue::assertNotPushed(AssignQueuedBookings::class);
        app(OperationService::class)->reopen($staff->id);
        Queue::assertPushed(AssignQueuedBookings::class);
        app()->call([new AssignQueuedBookings, 'handle']);
        expect($washer->refresh()->current_order_reference)->toBe($admin->booking_code);
    }
})->with([true, false]);

test('review submission rolls back review balance ledger and priority together', function () {
    Event::fake([LoyaltyPointsUpdated::class]);
    Queue::fake([AssignQueuedBookings::class]);
    $customer = User::factory()->customer()->create(['loyalty_points' => 12]);
    $waiting = loyaltyWaiter(['customer_id' => $customer->id]);
    $booking = loyaltyWaiter(['customer_id' => $customer->id, 'status' => BookingStatus::COMPLETED, 'payment_status' => 'paid']);

    expect(function () use ($booking, $customer) {
        DB::transaction(function () use ($booking, $customer) {
            app(BookingReviewService::class)->submit($booking, $customer, ['rating' => 5]);
            throw new RuntimeException('Rollback');
        });
    })->toThrow(RuntimeException::class, 'Rollback');

    expect($customer->refresh()->loyalty_points)->toBe(12)
        ->and($waiting->refresh()->queue_priority)->toBe(BookingQueuePriority::REGULAR);
    $this->assertDatabaseCount('booking_reviews', 0);
    $this->assertDatabaseCount('loyalty_point_transactions', 0);
    Event::assertNotDispatched(LoyaltyPointsUpdated::class);
    Queue::assertNotPushed(AssignQueuedBookings::class);
});

test('review awards cannot be requested without an actual saved review', function () {
    $customer = User::factory()->customer()->create();
    $booking = loyaltyWaiter(['customer_id' => $customer->id, 'status' => BookingStatus::COMPLETED, 'payment_status' => 'paid']);

    expect(fn () => app(LoyaltyService::class)->awardBookingReview($booking, $customer))->toThrow(HttpException::class);
    $this->assertDatabaseCount('loyalty_point_transactions', 0);
});

test('failed loyalty insertion cannot leave an unrewarded review', function () {
    $customer = User::factory()->customer()->create();
    $booking = loyaltyWaiter(['customer_id' => $customer->id, 'status' => BookingStatus::COMPLETED, 'payment_status' => 'paid']);
    $this->mock(LoyaltyRepositoryInterface::class, function ($mock) {
        $mock->shouldReceive('hasAwardForBooking')->once()->andReturn(false);
        $mock->shouldReceive('create')->once()->andThrow(new RuntimeException('Ledger failure'));
    });

    expect(fn () => app(BookingReviewService::class)->submit($booking, $customer, ['rating' => 3]))->toThrow(RuntimeException::class, 'Ledger failure');
    $this->assertDatabaseCount('booking_reviews', 0);
    expect($customer->refresh()->loyalty_points)->toBe(0);
});

test('review broadcast failures do not undo the reward', function () {
    Event::listen(LoyaltyPointsUpdated::class, function () {
        throw new RuntimeException('Realtime unavailable');
    });
    $customer = User::factory()->customer()->create();
    $booking = loyaltyWaiter(['customer_id' => $customer->id, 'status' => BookingStatus::COMPLETED, 'payment_status' => 'paid']);

    $this->actingAs($customer)->postJson('/api/v1/customer/bookings/'.$booking->id.'/review', ['rating' => 1])->assertCreated();

    $this->assertDatabaseCount('booking_reviews', 1);
    expect($customer->refresh()->loyalty_points)->toBe(3);
});

test('database constraints reject duplicate review and reward rows', function () {
    Event::fake([LoyaltyPointsUpdated::class]);
    $customer = User::factory()->customer()->create();
    $booking = loyaltyWaiter(['customer_id' => $customer->id, 'status' => BookingStatus::COMPLETED, 'payment_status' => 'paid']);
    app(BookingReviewService::class)->submit($booking, $customer, ['rating' => 3]);

    expect(fn () => DB::transaction(fn () => DB::table('booking_reviews')->insert([
        'booking_id' => $booking->id, 'customer_id' => $customer->id, 'rating' => 4,
    ])))->toThrow(QueryException::class);
    expect(fn () => DB::transaction(fn () => DB::table('loyalty_point_transactions')->insert([
        'booking_id' => $booking->id, 'customer_id' => $customer->id, 'type' => 'booking_review', 'points' => 3,
    ])))->toThrow(QueryException::class);

    $this->assertDatabaseCount('booking_reviews', 1);
    $this->assertDatabaseCount('loyalty_point_transactions', 1);
});

test('review locks block a second MySQL connection before reward writes', function () {
    if (DB::getDriverName() !== 'mysql') {
        $this->markTestSkipped('MySQL row locks require the isolated MySQL test database.');
    }

    Event::fake([LoyaltyPointsUpdated::class]);
    $customer = User::factory()->customer()->create();
    $booking = loyaltyWaiter(['customer_id' => $customer->id, 'status' => BookingStatus::COMPLETED, 'payment_status' => 'paid']);
    $settings = config('database.connections.mysql');
    $second = new PDO('mysql:host='.$settings['host'].';port='.$settings['port'].';dbname='.$settings['database'], $settings['username'], $settings['password']);
    $second->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $second->exec('SET SESSION innodb_lock_wait_timeout = 1');
    $blocked = [];

    DB::listen(function ($query) use ($second, $booking, $customer, &$blocked) {
        foreach (['operation_statuses' => 1, 'bookings' => $booking->id, 'users' => $customer->id] as $table => $id) {
            if (! in_array($table, $blocked, true) && str_contains($query->sql, '`'.$table.'`') && str_contains($query->sql, 'for update')) {
                $second->beginTransaction();

                try {
                    $second->query('SELECT id FROM `'.$table.'` WHERE id = '.(int) $id.' FOR UPDATE');
                    throw new RuntimeException('The second connection bypassed the '.$table.' lock.');
                } catch (PDOException $exception) {
                    expect($exception->errorInfo[1])->toBe(1205);
                    $blocked[] = $table;
                } finally {
                    $second->rollBack();
                }
            }
        }
    });

    app(BookingReviewService::class)->submit($booking, $customer, ['rating' => 3]);

    expect($blocked)->toBe(['operation_statuses', 'bookings', 'users']);
    expect($customer->refresh()->loyalty_points)->toBe(3);
});

test('review loyalty events and queue passes wait for transaction commit', function () {
    Event::fake([LoyaltyPointsUpdated::class]);
    Queue::fake([AssignQueuedBookings::class]);
    $customer = User::factory()->customer()->create(['loyalty_points' => 12]);
    loyaltyWaiter(['customer_id' => $customer->id]);
    $booking = loyaltyWaiter(['customer_id' => $customer->id, 'status' => BookingStatus::COMPLETED, 'payment_status' => 'paid']);

    DB::transaction(function () use ($customer, $booking) {
        app(BookingReviewService::class)->submit($booking, $customer, ['rating' => 5]);
        Event::assertNotDispatched(LoyaltyPointsUpdated::class);
        Queue::assertNotPushed(AssignQueuedBookings::class);
    });

    Event::assertDispatchedTimes(LoyaltyPointsUpdated::class, 1);
    Queue::assertPushed(AssignQueuedBookings::class);
});

test('review listings require authentication', function () {
    $this->getJson('/api/v1/customer/reviews')->assertUnauthorized();
});

test('admin review index returns inertia with paginated reviews and filters', function () {
    Event::fake([LoyaltyPointsUpdated::class]);
    $customer = User::factory()->customer()->create();
    $booking = loyaltyWaiter(['customer_id' => $customer->id, 'status' => BookingStatus::COMPLETED, 'payment_status' => 'paid']);
    app(BookingReviewService::class)->submit($booking, $customer, ['rating' => 2]);
    $admin = User::factory()->admin()->create();

    $this->actingAs($admin)->get(route('reviews.index', ['rating' => 2]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('reviews/index')
            ->has('reviews.data', 1)
            ->where('reviews.data.0.rating', 2)
            ->where('reviews.data.0.points_awarded', 3)
            ->where('filters.rating', '2')
        );
});

test('non-admins cannot access the admin review page', function (string $role) {
    $actor = User::factory()->{$role}()->create();
    $this->actingAs($actor)->get(route('reviews.index'))->assertForbidden();
})->with(['customer', 'staff']);

test('review list routes enforce their audience', function () {
    $customer = User::factory()->customer()->create();
    $this->actingAs($customer)->getJson('/api/v1/staff/reviews')->assertForbidden();
    $staff = User::factory()->staff()->create();
    $this->actingAs($staff)->getJson('/api/v1/customer/reviews')->assertForbidden();
});

test('staff review listings require authentication', function () {
    $this->getJson('/api/v1/staff/reviews')->assertUnauthorized();
});

test('higher loyalty balances precede earlier intake for both machine types', function (BookingServiceType $service, MachineType $type) {
    $this->freezeTime();
    Queue::fake([AssignQueuedBookings::class]);
    $lower = User::factory()->customer()->create(['loyalty_points' => 35]);
    $higher = User::factory()->customer()->create(['loyalty_points' => 40]);
    $first = loyaltyWaiter(['customer_id' => $lower->id, 'queue_priority' => BookingQueuePriority::LOYALTY, 'service_type' => $service, 'intake_confirmed_at' => now()->subHour()]);
    $second = loyaltyWaiter(['customer_id' => $higher->id, 'queue_priority' => BookingQueuePriority::LOYALTY, 'service_type' => $service]);
    $machine = $type === MachineType::WASHER ? Machine::factory()->washer(1)->create() : Machine::factory()->dryer(1)->create();
    $repo = app(BookingRepositoryInterface::class);

    expect($repo->getQueuedBookings()->modelKeys())->toBe([$second->id, $first->id]);
    expect($repo->hasEarlierMachineWaiter($type, $first->id))->toBeTrue();
    expect($repo->hasEarlierMachineWaiter($type, $second->id))->toBeFalse();
    app()->call([new AssignQueuedBookings, 'handle']);

    expect($machine->refresh()->current_order_reference)->toBe($second->booking_code);
    expect($first->refresh()->assigned_machine_id)->toBeNull();
})->with([
    [BookingServiceType::WASH, MachineType::WASHER],
    [BookingServiceType::DRY, MachineType::DRYER],
]);

test('equal balances use intake time and booking id while admin and regular groups keep FIFO', function () {
    $this->freezeTime();
    $customer = User::factory()->customer()->create(['loyalty_points' => 40]);
    $tieFirst = loyaltyWaiter(['customer_id' => $customer->id, 'queue_priority' => BookingQueuePriority::LOYALTY]);
    $tieSecond = loyaltyWaiter(['customer_id' => $customer->id, 'queue_priority' => BookingQueuePriority::LOYALTY]);
    $early = loyaltyWaiter(['customer_id' => $customer->id, 'queue_priority' => BookingQueuePriority::LOYALTY, 'intake_confirmed_at' => now()->subHour()]);
    $admin = loyaltyWaiter(['queue_priority' => BookingQueuePriority::ADMIN]);
    $regular = loyaltyWaiter(['intake_confirmed_at' => now()->subHours(3)]);
    $regularHigh = loyaltyWaiter(['customer_id' => $customer->id]);

    $ids = app(BookingRepositoryInterface::class)->getQueuedBookings()->modelKeys();

    expect($ids)->toBe([$admin->id, $early->id, $tieFirst->id, $tieSecond->id, $regular->id, $regularHigh->id]);
});

test('queue cursors continue through descending balances across batches', function () {
    $this->freezeTime();
    Queue::fake([AssignQueuedBookings::class]);
    $expected = [];
    foreach (range(30, 42) as $points) {
        $customer = User::factory()->customer()->create(['loyalty_points' => $points]);
        $expected[] = loyaltyWaiter(['customer_id' => $customer->id, 'queue_priority' => BookingQueuePriority::LOYALTY])->id;
    }
    $repo = app(BookingRepositoryInterface::class);

    app()->call([new AssignQueuedBookings, 'handle']);

    Queue::assertPushed(AssignQueuedBookings::class, function ($job) use ($repo, $expected) {
        expect($job->cursor['points'])->toBe(33);
        expect($repo->getQueuedBookings(cursor: $job->cursor)->modelKeys())->toBe(array_slice(array_reverse($expected), 10));

        return true;
    });
});

test('points earned after eligibility reorder existing loyalty waiters and trigger a fresh pass', function (bool $open) {
    $this->freezeTime();
    Queue::fake([AssignQueuedBookings::class]);
    Event::fake([LoyaltyPointsUpdated::class]);
    $customer = User::factory()->customer()->create(['loyalty_points' => 35]);
    $other = User::factory()->customer()->create(['loyalty_points' => 37]);
    $waiting = loyaltyWaiter(['customer_id' => $customer->id, 'queue_priority' => BookingQueuePriority::LOYALTY]);
    $ahead = loyaltyWaiter(['customer_id' => $other->id, 'queue_priority' => BookingQueuePriority::LOYALTY]);
    $completed = loyaltyWaiter(['customer_id' => $customer->id, 'status' => BookingStatus::COMPLETED, 'payment_status' => 'paid']);
    if (! $open) {
        app(OperationService::class)->close(User::factory()->staff()->create()->id);
        Queue::fake([AssignQueuedBookings::class]);
    }

    app(BookingReviewService::class)->submit($completed, $customer, ['rating' => 5]);

    expect($customer->refresh()->loyalty_points)->toBe(38);
    expect(app(BookingRepositoryInterface::class)->getQueuedBookings()->modelKeys())->toBe([$waiting->id, $ahead->id]);
    Event::assertDispatched(LoyaltyPointsUpdated::class, fn ($event) => $event->payload['affected_booking_ids'] === [$waiting->id]);
    if ($open) {
        Queue::assertPushed(AssignQueuedBookings::class);
    } else {
        Queue::assertNotPushed(AssignQueuedBookings::class);
    }
})->with([true, false]);

test('manual reservations cannot bypass a higher loyalty balance or replace an existing reservation', function () {
    Queue::fake([AssignQueuedBookings::class]);
    $lower = User::factory()->customer()->create(['loyalty_points' => 35]);
    $higher = User::factory()->customer()->create(['loyalty_points' => 40]);
    $first = loyaltyWaiter(['customer_id' => $lower->id, 'queue_priority' => BookingQueuePriority::LOYALTY]);
    $second = loyaltyWaiter(['customer_id' => $higher->id, 'queue_priority' => BookingQueuePriority::LOYALTY]);
    $washer = Machine::factory()->washer(1)->create(['total_cycles_count' => 0]);
    $cycles = app(MachineCycleManager::class);

    expect(fn () => $cycles->reserve($washer->id, $first))->toThrow(HttpException::class);
    expect($washer->refresh()->status)->toBe(MachineStatus::AVAILABLE);
    $cycles->reserve($washer->id, $second);
    expect(fn () => $cycles->reserve($washer->id, $first))->toThrow(HttpException::class);

    expect($washer->refresh()->current_order_reference)->toBe($second->booking_code);
    expect($washer->total_cycles_count)->toBe(0);
});

test('old queue cursors restart the pass instead of skipping customers with points', function () {
    $customer = User::factory()->customer()->create(['loyalty_points' => 40]);
    $waiting = loyaltyWaiter(['customer_id' => $customer->id, 'queue_priority' => BookingQueuePriority::LOYALTY]);

    $bookings = app(BookingRepositoryInterface::class)->getQueuedBookings(cursor: [
        'priority' => BookingQueuePriority::LOYALTY->value,
        'intake_at' => $waiting->intake_confirmed_at->toDateTimeString(),
        'id' => $waiting->id,
    ]);

    expect($bookings->modelKeys())->toBe([$waiting->id]);
});
