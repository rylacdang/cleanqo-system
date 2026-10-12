<?php

use App\Enums\BookingServiceType;
use App\Enums\BookingSlotStatus;
use App\Enums\BookingStatus;
use App\Enums\MachineStatus;
use App\Enums\Role;
use App\Jobs\AssignQueuedBookings;
use App\Models\Booking;
use App\Models\Machine;
use App\Models\Supply;
use App\Models\User;
use App\Services\Booking\BookingService;
use App\Services\MachineService;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Queue;
use Symfony\Component\HttpKernel\Exception\HttpException;

beforeEach(function () {
    $this->admin = User::factory()->create(['role' => Role::ADMIN]);
    $this->staff = User::factory()->create(['role' => Role::STAFF, 'name' => 'Maria Santos']);
    $this->customer = User::factory()->create(['role' => Role::CUSTOMER, 'name' => 'Sarah Jenkins']);

    $this->machine1 = Machine::factory()->washer(1)->create([
        'code' => 'W-01',
        'name' => 'Bay 1 - Washer',
        'status' => MachineStatus::AVAILABLE,
        'capacity_kg' => 8.00,
    ]);

    $this->machine2 = Machine::factory()->dryer(1)->create([
        'code' => 'D-01',
        'name' => 'Bay 1 - Dryer',
        'status' => MachineStatus::AVAILABLE,
        'capacity_kg' => 8.00,
    ]);
});

test('admin can render bookings dashboard with live machine slots and metrics', function () {
    $this->actingAs($this->admin)
        ->get(route('bookings.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('bookings/index')
            ->has('bookings.data')
            ->has('metrics')
            ->has('staff')
            ->has('machines')
            ->has('available_supplies')
        );
});

test('creates dropoff booking with available slot and morning same day pickup', function () {
    Carbon::setTestNow(Carbon::create(2026, 9, 3, 9, 30, 0)); // 9:30 AM Morning

    $response = $this->actingAs($this->admin)
        ->post(route('bookings.store'), [
            'customer_name' => 'Juan Dela Cruz',
            'customer_phone' => '+63 917 123 4567',
            'service_type' => BookingServiceType::WASH_AND_DRY_AND_FOLD->value,
            'weight_kg' => 8.00,
            'assigned_machine_id' => $this->machine1->id,
            'has_available_slot' => true,
        ]);

    $response->assertRedirect();

    $booking = Booking::latest('id')->first();
    expect($booking)->not->toBeNull()
        ->and($booking->customer_name)->toBe('Juan Dela Cruz')
        ->and((float) $booking->total_amount)->toBe(275.00)
        ->and($booking->slot_status)->toBe(BookingSlotStatus::SLOT_SECURED)
        ->and($booking->estimated_pickup_at->hour)->toBe(16) // 4:30 PM same day
        ->and($booking->estimated_pickup_at->minute)->toBe(30)
        ->and($booking->estimated_pickup_at->isSameDay(Carbon::now()))->toBeTrue();
});

test('creates dropoff booking with available slot and afternoon next day pickup', function () {
    Carbon::setTestNow(Carbon::create(2026, 9, 3, 14, 0, 0)); // 2:00 PM Afternoon

    $response = $this->actingAs($this->admin)
        ->post(route('bookings.store'), [
            'customer_name' => 'Elena Gomez',
            'service_type' => BookingServiceType::WASH_AND_DRY_AND_FOLD->value,
            'weight_kg' => 16.00, // 2 loads
            'has_available_slot' => true,
        ]);

    $response->assertRedirect();

    $booking = Booking::latest('id')->first();
    expect($booking)->not->toBeNull()
        ->and((float) $booking->total_amount)->toBe(550.00) // 2 loads * 275
        ->and($booking->loads_count)->toBe(2)
        ->and($booking->estimated_pickup_at->isTomorrow())->toBeTrue()
        ->and($booking->estimated_pickup_at->hour)->toBe(8) // 8:00 AM next day
        ->and($booking->estimated_pickup_at->minute)->toBe(0);
});

test('creates self service booking with immediate machine grab', function () {
    Carbon::setTestNow(Carbon::create(2026, 9, 3, 10, 0, 0));

    $response = $this->actingAs($this->admin)
        ->post(route('bookings.store'), [
            'customer_name' => 'Michael Reyes',
            'service_type' => BookingServiceType::WASH_AND_DRY->value,
            'weight_kg' => 7.50,
            'assigned_machine_id' => $this->machine1->id,
        ]);

    $response->assertRedirect();

    $booking = Booking::latest('id')->first();
    expect($booking)->not->toBeNull()
        ->and($booking->service_type)->toBe(BookingServiceType::WASH_AND_DRY)
        ->and((float) $booking->total_amount)->toBe(160.00)
        ->and($booking->status)->toBe(BookingStatus::IN_PROGRESS);

    // Verify machine was started for self-service
    $this->machine1->refresh();
    expect($this->machine1->status)->toBe(MachineStatus::RUNNING)
        ->and($this->machine1->current_customer_name)->toBe('Michael Reyes');
});

test('creates dropoff booking with wash and dry package and reserves machine without starting cycle immediately', function () {
    Carbon::setTestNow(Carbon::create(2026, 9, 3, 10, 0, 0));

    $response = $this->actingAs($this->admin)
        ->post(route('bookings.store'), [
            'customer_name' => 'Dropoff Wash & Dry Customer',
            'service_mode' => 'drop_off',
            'service_type' => BookingServiceType::WASH_AND_DRY->value,
            'weight_kg' => 8.00,
            'assigned_machine_id' => $this->machine1->id,
            'assigned_staff_id' => $this->staff->id,
            'has_available_slot' => true,
        ]);

    $response->assertRedirect();

    $booking = Booking::latest('id')->first();
    expect($booking)->not->toBeNull()
        ->and($booking->service_mode->value)->toBe('drop_off')
        ->and($booking->service_type)->toBe(BookingServiceType::WASH_AND_DRY)
        ->and((float) $booking->total_amount)->toBe(160.00)
        ->and($booking->status)->toBe(BookingStatus::ASSIGNED); // Assigned, NOT In Progress!

    // Verify machine is RESERVED, NOT RUNNING!
    $this->machine1->refresh();
    expect($this->machine1->status)->toBe(MachineStatus::RESERVED)
        ->and($this->machine1->current_customer_name)->toBe('Dropoff Wash & Dry Customer');
});

test('creates wash only and dry only bookings accurately', function () {
    $responseWash = $this->actingAs($this->admin)
        ->post(route('bookings.store'), [
            'customer_name' => 'Wash Customer',
            'service_type' => BookingServiceType::WASH->value,
            'weight_kg' => 8.00,
        ]);
    $responseWash->assertRedirect();

    $bookingWash = Booking::latest('id')->first();
    expect($bookingWash->service_type)->toBe(BookingServiceType::WASH)
        ->and((float) $bookingWash->total_amount)->toBe(80.00);

    $responseDry = $this->actingAs($this->admin)
        ->post(route('bookings.store'), [
            'customer_name' => 'Dry Customer',
            'service_type' => BookingServiceType::DRY->value,
            'weight_kg' => 8.00,
        ]);
    $responseDry->assertRedirect();

    $bookingDry = Booking::latest('id')->first();
    expect($bookingDry->service_type)->toBe(BookingServiceType::DRY)
        ->and((float) $bookingDry->total_amount)->toBe(80.00);
});

test('admin can assign staff and machine to pending booking', function () {
    $booking = Booking::factory()->create([
        'status' => BookingStatus::PENDING,
        'service_type' => BookingServiceType::WASH_AND_DRY_AND_FOLD,
        'assigned_staff_id' => null,
        'assigned_machine_id' => null,
    ]);

    $response = $this->actingAs($this->admin)
        ->put(route('bookings.assign', $booking), [
            'assigned_staff_id' => $this->staff->id,
            'assigned_machine_id' => $this->machine1->id,
        ]);

    $response->assertRedirect();

    $booking->refresh();
    expect($booking->assigned_staff_id)->toBe($this->staff->id)
        ->and($booking->assigned_machine_id)->toBe($this->machine1->id)
        ->and($booking->status)->toBe(BookingStatus::ASSIGNED);
});

test('admin cannot manually update booking status', function () {
    $booking = Booking::factory()->create([
        'status' => BookingStatus::IN_PROGRESS,
    ]);

    $response = $this->actingAs($this->admin)
        ->put(route('bookings.update-status', $booking), [
            'status' => BookingStatus::READY_FOR_PICKUP->value,
            'notes' => 'Folded in bag 5',
        ]);

    $response->assertForbidden();
});

test('assigned staff can progress booking lifecycle to completed via staff API', function () {
    $booking = Booking::factory()->create([
        'status' => BookingStatus::IN_PROGRESS,
        'assigned_staff_id' => $this->staff->id,
    ]);

    $response = $this->actingAs($this->staff)
        ->patchJson("/api/v1/staff/bookings/{$booking->id}/status", [
            'status' => BookingStatus::READY_FOR_PICKUP->value,
            'notes' => 'Folded in bag 5',
        ]);

    $response->assertOk();
    $booking->refresh();
    expect($booking->status)->toBe(BookingStatus::READY_FOR_PICKUP);

    $this->actingAs($this->staff)
        ->patchJson("/api/v1/staff/bookings/{$booking->id}/status", [
            'status' => BookingStatus::COMPLETED->value,
        ]);

    $booking->refresh();
    expect($booking->status)->toBe(BookingStatus::COMPLETED)
        ->and($booking->claimed_at)->not->toBeNull()
        ->and($booking->payment_status)->toBe('paid');
});

test('admin cannot cancel booking once assigned or in progress', function (BookingStatus $status) {
    $booking = Booking::factory()->create([
        'status' => $status,
        'assigned_staff_id' => $this->staff->id,
        'assigned_machine_id' => $this->machine1->id,
    ]);

    $response = $this->actingAs($this->admin)
        ->delete(route('bookings.destroy', $booking));

    $response->assertForbidden();

    $booking->refresh();
    expect($booking->status)->toBe($status);
})->with([
    BookingStatus::ASSIGNED,
    BookingStatus::IN_PROGRESS,
    BookingStatus::READY_FOR_PICKUP,
]);

test('can filter bookings by status and search query', function () {
    Booking::factory()->create([
        'booking_code' => 'BKG-20260903-SEARCHTEST',
        'customer_name' => 'UniqueCustomerName123',
        'status' => BookingStatus::PENDING,
    ]);

    $this->actingAs($this->admin)
        ->get(route('bookings.index', ['search' => 'UniqueCustomerName123']))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('bookings/index')
            ->has('bookings.data', 1)
            ->where('bookings.data.0.customer_name', 'UniqueCustomerName123')
        );
});

test('creates dropoff booking with add-on supplies and decrements stock', function () {
    $detergent = Supply::factory()->create([
        'name' => 'Ariel Liquid Scoop',
        'stock' => 20,
        'unit_price' => 25.00,
    ]);

    $softener = Supply::factory()->create([
        'name' => 'Downy Fabcon Cup',
        'stock' => 15,
        'unit_price' => 20.00,
    ]);

    $response = $this->actingAs($this->admin)
        ->post(route('bookings.store'), [
            'customer_name' => 'Addon Customer',
            'service_type' => BookingServiceType::WASH_AND_DRY_AND_FOLD->value,
            'weight_kg' => 8.00,
            'assigned_machine_id' => $this->machine1->id,
            'has_available_slot' => true,
            'items' => [
                ['supply_id' => $detergent->id, 'quantity' => 2],
                ['supply_id' => $softener->id, 'quantity' => 1],
            ],
        ]);

    $response->assertRedirect();

    $booking = Booking::with('items')->latest('id')->first();
    expect($booking)->not->toBeNull()
        ->and((float) $booking->total_amount)->toBe(345.00)
        ->and($booking->items)->toHaveCount(2);

    $detergentItem = $booking->items->firstWhere('supply_id', $detergent->id);
    expect($detergentItem)->not->toBeNull()
        ->and($detergentItem->supply_name)->toBe('Ariel Liquid Scoop')
        ->and($detergentItem->quantity)->toBe(2)
        ->and((float) $detergentItem->unit_price)->toBe(25.00)
        ->and((float) $detergentItem->subtotal)->toBe(50.00);

    $detergent->refresh();
    $softener->refresh();
    expect($detergent->stock)->toBe(18)
        ->and($softener->stock)->toBe(14);
});

test('fails to create booking when requested supply quantity exceeds available stock', function () {
    $lowSupply = Supply::factory()->create([
        'name' => 'Scarce Detergent',
        'stock' => 2,
        'unit_price' => 30.00,
    ]);

    $response = $this->actingAs($this->admin)
        ->post(route('bookings.store'), [
            'customer_name' => 'Greedy Customer',
            'service_type' => BookingServiceType::WASH->value,
            'weight_kg' => 8.00,
            'items' => [
                ['supply_id' => $lowSupply->id, 'quantity' => 5],
            ],
        ]);

    $response->assertSessionHasErrors('items');

    $lowSupply->refresh();
    expect($lowSupply->stock)->toBe(2);
});

test('cancelling a booking restores stock for all add-on items', function () {
    $this->machine1->update(['status' => MachineStatus::MAINTENANCE]);

    $detergent = Supply::factory()->create([
        'name' => 'Surf Powder Scoop',
        'stock' => 10,
        'unit_price' => 15.00,
    ]);

    $this->actingAs($this->admin)
        ->post(route('bookings.store'), [
            'customer_name' => 'Cancellation Test Customer',
            'service_type' => BookingServiceType::WASH->value,
            'weight_kg' => 8.00,
            'items' => [
                ['supply_id' => $detergent->id, 'quantity' => 3],
            ],
        ]);

    $detergent->refresh();
    expect($detergent->stock)->toBe(7);

    $booking = Booking::latest('id')->first();

    $response = $this->actingAs($this->admin)
        ->delete(route('bookings.destroy', $booking));

    $response->assertRedirect();

    $booking->refresh();
    expect($booking->status)->toBe(BookingStatus::CANCELLED);

    $detergent->refresh();
    expect($detergent->stock)->toBe(10);
});

test('wash dry fold booking releases washer when advancing to drying and requires dryer assignment', function () {
    // Machine 2 (D-01) is reserved for someone else
    $this->machine2->update(['status' => MachineStatus::RESERVED, 'current_order_reference' => 'BK-OTHER']);

    // Create booking for wash dry and fold assigned to W-01
    $booking = app(BookingService::class)->createBooking([
        'customer_name' => 'Multi Stage Customer',
        'service_type' => BookingServiceType::WASH_AND_DRY_AND_FOLD,
        'assigned_machine_id' => $this->machine1->id,
        'assigned_staff_id' => $this->staff->id,
    ]);

    expect($booking->assigned_washer_id)->toBe($this->machine1->id)
        ->and($booking->assigned_dryer_id)->toBeNull();

    // 1. Staff starts washer
    app(BookingService::class)->updateStatus($booking, BookingStatus::WASHING);
    $this->machine1->refresh();
    expect($this->machine1->status)->toBe(MachineStatus::RUNNING);

    // 2. Staff tries to start dryer when no dryer is available and none passed -> should abort 422
    expect(fn () => app(BookingService::class)->updateStatus($booking, BookingStatus::DRYING))
        ->toThrow(HttpException::class);

    // 3. Now create an available dryer (e.g. D-02)
    $dryer2 = Machine::factory()->dryer(2)->create([
        'code' => 'D-02',
        'name' => 'Bay 2 - Dryer',
        'status' => MachineStatus::AVAILABLE,
        'capacity_kg' => 8.00,
    ]);

    // Advance to DRYING with D-02 specified
    app(BookingService::class)->updateStatus($booking, BookingStatus::DRYING, machineId: $dryer2->id);

    $booking->refresh();
    $this->machine1->refresh();
    $dryer2->refresh();

    // W-01 must be released (available) and NOT running!
    expect($this->machine1->status)->toBe(MachineStatus::AVAILABLE)
        ->and($booking->status)->toBe(BookingStatus::DRYING)
        ->and($booking->assigned_dryer_id)->toBe($dryer2->id)
        ->and($booking->slot_status)->toBe(BookingSlotStatus::SLOT_SECURED)
        ->and($dryer2->status)->toBe(MachineStatus::RUNNING);

    // 4. Advance to FOLDING -> D-02 must be released!
    app(BookingService::class)->updateStatus($booking, BookingStatus::FOLDING);
    $dryer2->refresh();
    expect($dryer2->status)->toBe(MachineStatus::AVAILABLE);
});

test('automatically assigns service-specific machine types without an explicit machine', function () {
    $washBooking = app(BookingService::class)->createBooking([
        'customer_name' => 'Automatic Wash Customer',
        'service_type' => BookingServiceType::WASH,
        'weight_kg' => 8.00,
    ]);

    expect($washBooking->assigned_washer_id)->toBe($this->machine1->id)
        ->and($washBooking->assigned_dryer_id)->toBeNull()
        ->and($washBooking->slot_status)->toBe(BookingSlotStatus::SLOT_SECURED);

    $this->machine1->update(['status' => MachineStatus::AVAILABLE, 'current_order_reference' => null]);

    $dryBooking = app(BookingService::class)->createBooking([
        'customer_name' => 'Automatic Dry Customer',
        'service_type' => BookingServiceType::DRY,
        'weight_kg' => 8.00,
    ]);

    expect($dryBooking->assigned_washer_id)->toBeNull()
        ->and($dryBooking->assigned_dryer_id)->toBe($this->machine2->id)
        ->and($dryBooking->slot_status)->toBe(BookingSlotStatus::SLOT_SECURED);
});

test('queued wash and dry booking receives available machine types independently', function () {
    $this->machine1->update(['status' => MachineStatus::RESERVED, 'current_order_reference' => 'OTHER-WASH']);
    $this->machine2->update(['status' => MachineStatus::RESERVED, 'current_order_reference' => 'OTHER-DRY']);

    $booking = app(BookingService::class)->createBooking([
        'customer_name' => 'Queued Pair Customer',
        'service_type' => BookingServiceType::WASH_AND_DRY,
        'weight_kg' => 8.00,
    ]);

    expect($booking->assigned_washer_id)->toBeNull()
        ->and($booking->assigned_dryer_id)->toBeNull()
        ->and($booking->slot_status)->toBe(BookingSlotStatus::QUEUED_WAITING)
        ->and($booking->status)->toBe(BookingStatus::PENDING);

    $this->machine1->update(['status' => MachineStatus::AVAILABLE, 'current_order_reference' => null]);
    $booking = app(BookingService::class)->assignQueuedMachines($booking);

    expect($booking?->assigned_washer_id)->toBe($this->machine1->id)
        ->and($booking?->assigned_dryer_id)->toBeNull()
        ->and($booking?->slot_status)->toBe(BookingSlotStatus::QUEUED_WAITING);

    $this->machine2->update(['status' => MachineStatus::AVAILABLE, 'current_order_reference' => null]);
    $booking = app(BookingService::class)->assignQueuedMachines($booking);

    expect($booking?->assigned_washer_id)->toBe($this->machine1->id)
        ->and($booking?->assigned_dryer_id)->toBe($this->machine2->id)
        ->and($booking?->slot_status)->toBe(BookingSlotStatus::SLOT_SECURED);
});

test('machine availability dispatches the queued booking assignment job', function () {
    Queue::fake();

    $this->machine1->update([
        'status' => MachineStatus::RESERVED,
        'current_order_reference' => 'OTHER-BOOKING',
    ]);

    app(MachineService::class)->updateStatus($this->machine1, MachineStatus::AVAILABLE);

    Queue::assertPushed(AssignQueuedBookings::class);
});
