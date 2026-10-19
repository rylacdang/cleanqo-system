<?php

use App\Ai\Agents\BubblesAssistantAgent;
use App\Ai\Tools\ChangeBookingStatusTool;
use App\Ai\Tools\ChangeOperationStatusTool;
use App\Ai\Tools\CreateBookingTool;
use App\Ai\Tools\GetCustomerBookingsTool;
use App\Ai\Tools\GetMachineStatusTool;
use App\Ai\Tools\GetServiceInfoTool;
use App\Ai\Tools\GetStaffBookingsTool;
use App\Ai\Tools\GetSupplyLevelsTool;
use App\Ai\Tools\LookupBookingTool;
use App\Enums\BookingIntakeStatus;
use App\Enums\BookingServiceMode;
use App\Enums\BookingServiceType;
use App\Enums\BookingStatus;
use App\Enums\MachineStatus;
use App\Enums\SupplyCategory;
use App\Events\CustomerBookingStatusUpdated;
use App\Jobs\AssignQueuedBookings;
use App\Models\Booking;
use App\Models\Machine;
use App\Models\Supply;
use App\Models\User;
use App\Models\UserProfile;
use App\Models\UserSetting;
use App\Repositories\Booking\BookingRepositoryInterface;
use App\Services\Bubbles\BubblesConfirmationService;
use App\Services\Bubbles\BubblesReadOnlyService;
use App\Services\Bubbles\BubblesStatusService;
use App\Services\OperationService;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Queue;
use Laravel\Ai\Models\ConversationMessage;
use Laravel\Ai\Responses\Data\ToolCall;
use Laravel\Ai\Tools\Request as ToolRequest;
use Symfony\Component\HttpKernel\Exception\HttpException;

test('general shop questions stay with the existing agent and preserve conversation history', function (string $message, string $fact) {
    $user = User::factory()->staff()->create();
    config(['ai.providers.openai.key' => 'test-key']);
    Http::preventStrayRequests();
    Http::fake(['https://api.openai.com/v1/responses' => Http::response(bubblesStatusProviderReply())]);
    $prior = 'Help me prepare a wash booking for a walk-in guest.';
    $first = $this->actingAs($user)->postJson('/api/v1/bubbles', ['message' => $prior])->assertOk();
    $conversationId = $first->json('data.conversation_id');

    $this->postJson('/api/v1/bubbles', ['message' => $message, 'conversation_id' => $conversationId])
        ->assertOk()->assertJsonPath('data.conversation_id', $conversationId);

    Http::assertSent(function ($request) use ($prior, $message, $fact) {
        $messages = collect($request['input']);
        $instructions = $messages->firstWhere('role', 'system')['content'];

        return $messages->where('role', 'user')->pluck('content.0.text')->all() === [$prior, $message]
            && ! empty($request['tools'])
            && str_contains($instructions, $fact)
            && str_contains($instructions, 'Answer general shop questions directly from SHOP FACTS')
            && str_contains($instructions, 'STAFF/ADMIN WORKFLOW:');
    });
    expect(ConversationMessage::where('conversation_id', $conversationId)->where('role', 'user')->count())->toBe(2);
    Http::assertSentCount(2);
    $this->assertDatabaseCount('bookings', 0);
})->with([
    ['Saan located ang shop?', '56 Sampaguita Ave'],
    ['Anong oras nag o open yung shop?', '8:00 AM-10:00 PM'],
    ['What time do you close?', '8:00 AM-10:00 PM'],
    ['Magkano ang wash and dry?', 'Wash & Dry P160'],
    ['What services do you offer?', 'Wash & Dry P160'],
    ['Do you accept GCash?', 'GCash'],
    ['Ilang kilo bawat load?', 'Capacity 8 kg'],
    ['Tell me about the shop.', '56 Sampaguita Ave'],
]);

test('live operation questions can still invoke the service tool through the agent', function () {
    $user = User::factory()->staff()->create();
    BubblesAssistantAgent::fake([
        new ToolCall('live-operation', 'GetServiceInfoTool', []),
        'The shop operation status has been checked.',
    ])->preventStrayPrompts();

    $response = $this->actingAs($user)->postJson('/api/v1/bubbles', ['message' => 'Open ba ngayon?'])
        ->assertOk()->assertJsonPath('data.response', 'The shop operation status has been checked.');

    $stored = ConversationMessage::where('conversation_id', $response->json('data.conversation_id'))->where('role', 'assistant')->sole();
    expect($stored->tool_results[0]['name'])->toBe('GetServiceInfoTool');
    BubblesAssistantAgent::assertPrompted('Open ba ngayon?');
    $this->assertDatabaseCount('bookings', 0);
});

test('bubbles uses the selected language without changing the user message or saved preference', function (string $role, ?string $saved, ?string $selected, string $expected) {
    $user = User::factory()->create(['role' => $role]);
    if ($saved !== null) {
        UserSetting::factory()->for($user)->create(['preferred_language' => $saved]);
    }
    BubblesAssistantAgent::fake(['Test reply'])->preventStrayPrompts();
    $message = 'Magkano ang laba at patuyo?';

    $this->actingAs($user)->postJson('/api/v1/bubbles', [
        'message' => $message, 'language' => $selected,
    ])->assertOk()->assertJsonPath('data.response', 'Test reply');

    BubblesAssistantAgent::assertPrompted(fn ($prompt) => $prompt->prompt === $message
        && str_contains((string) $prompt->agent->instructions(), "selected response language for this turn is {$expected}"));
    if ($saved !== null) {
        $this->assertDatabaseHas('user_settings', ['user_id' => $user->id, 'preferred_language' => $saved]);
    }
})->with([
    'default English' => ['customer', null, null, 'English (en)'],
    'saved Tagalog customer' => ['customer', 'tl', null, 'Tagalog (tl)'],
    'saved Tagalog staff' => ['staff', 'tl', null, 'Tagalog (tl)'],
    'local Tagalog overrides saved English' => ['customer', 'en', 'tl', 'Tagalog (tl)'],
    'local English overrides saved Tagalog' => ['customer', 'tl', 'en', 'English (en)'],
    'staff selects Tagalog' => ['staff', 'en', 'tl', 'Tagalog (tl)'],
]);

test('bubbles rejects unsupported response languages with 422', function () {
    $user = User::factory()->customer()->create();
    BubblesAssistantAgent::fake()->preventStrayPrompts();

    $this->actingAs($user)->postJson('/api/v1/bubbles', ['message' => 'Hello', 'language' => 'fr'])
        ->assertUnprocessable()->assertJsonValidationErrors('language');

    BubblesAssistantAgent::assertNeverPrompted();
});

test('bubbles switches language in an existing conversation', function () {
    $user = User::factory()->customer()->create();
    BubblesAssistantAgent::fake(fn (string $prompt) => $prompt === 'Magkano?' ? 'Tagalog reply' : 'English reply')->preventStrayPrompts();
    $first = $this->actingAs($user)->postJson('/api/v1/bubbles', ['message' => 'Hello', 'language' => 'en']);
    $first->assertOk();
    expect($first->json('data.conversation_id'))->not->toBeNull();

    $this->postJson('/api/v1/bubbles', [
        'message' => 'Magkano?', 'language' => 'tl', 'conversation_id' => $first->json('data.conversation_id'),
    ])->assertOk()->assertJsonPath('data.response', 'Tagalog reply')
        ->assertJsonPath('data.conversation_id', $first->json('data.conversation_id'));

    BubblesAssistantAgent::assertPrompted(fn ($prompt) => $prompt->prompt === 'Magkano?'
        && str_contains((string) $prompt->agent->instructions(), 'Tagalog (tl)'));
});

test('bubbles returns a translated retry response when the AI provider fails', function (string $language, string $expected) {
    $user = User::factory()->customer()->create();
    BubblesAssistantAgent::fake(function () {
        throw new RuntimeException('Test provider failure');
    });

    $this->actingAs($user)->postJson('/api/v1/bubbles', ['message' => 'Hello', 'language' => $language])
        ->assertOk()->assertJsonPath('data.response', $expected);
})->with([
    'Tagalog' => ['tl', 'May kaunting problema ngayon. Subukan ulit maya-maya, o mag-message sa staff gamit ang chat.'],
    'English' => ['en', "I'm having a little trouble right now. Please try again in a moment, or reach out to our staff directly through the chat feature."],
]);

test('unauthenticated users cannot access bubbles chat endpoint', function () {
    $response = $this->postJson('/api/v1/bubbles', [
        'message' => 'Hello Bubbles',
    ]);

    $response->assertUnauthorized();
});

test('bubbles chat endpoint validates message input', function () {
    $customer = User::factory()->customer()->create();
    $this->actingAs($customer);

    // Missing message
    $response = $this->postJson('/api/v1/bubbles', []);
    $response->assertUnprocessable();
    $response->assertJsonValidationErrors(['message']);

    // Message too long (> 1000 characters)
    $response = $this->postJson('/api/v1/bubbles', [
        'message' => str_repeat('a', 1001),
    ]);
    $response->assertUnprocessable();
    $response->assertJsonValidationErrors(['message']);
});

test('customer can send message and receive response from bubbles', function () {
    $customer = User::factory()->customer()->create();
    $this->actingAs($customer);

    BubblesAssistantAgent::fake([
        'We offer Wash Only, Dry Only, Wash & Dry, and Wash, Dry & Fold at CleanQo.',
    ]);

    $response = $this->postJson('/api/v1/bubbles', [
        'message' => 'What services do you offer?',
    ]);

    $response->assertOk()
        ->assertJson([
            'success' => true,
            'message' => 'Bubbles responded successfully.',
            'data' => [
                'response' => 'We offer Wash Only, Dry Only, Wash & Dry, and Wash, Dry & Fold at CleanQo.',
            ],
        ]);

    BubblesAssistantAgent::assertPrompted(fn ($prompt) => $prompt->contains('What services do you offer?'));
});

test('staff can send message and receive response from bubbles', function () {
    $staff = User::factory()->staff()->create();
    $this->actingAs($staff);

    BubblesAssistantAgent::fake([
        'There are currently 2 pending bookings in the queue.',
    ]);

    $response = $this->postJson('/api/v1/bubbles', [
        'message' => 'How many pending bookings are there?',
    ]);

    $response->assertOk()
        ->assertJson([
            'success' => true,
            'message' => 'Bubbles responded successfully.',
            'data' => [
                'response' => 'There are currently 2 pending bookings in the queue.',
            ],
        ]);
});

test('get service info tool returns accurate pricing and services', function () {
    $tool = app(GetServiceInfoTool::class);
    $result = json_decode((string) $tool->handle(new ToolRequest([])), true);

    expect($result)->toHaveKeys(['services', 'service_modes', 'payment_methods'])
        ->and($result['payment_methods'])->toBe(['Cash (counter)', 'GCash'])
        ->and($result['services'])->toHaveCount(4);

    $washOnly = collect($result['services'])->firstWhere('name', 'Wash Only');
    expect($washOnly['price_per_load'])->toBe('P80.00')
        ->and($washOnly['max_weight_kg'])->toEqual(8.0);
});

test('get customer bookings tool only returns bookings for authenticated customer', function () {
    $customer1 = User::factory()->customer()->create();
    $customer2 = User::factory()->customer()->create();

    $booking1 = Booking::factory()->create([
        'customer_id' => $customer1->id,
        'status' => BookingStatus::PENDING,
        'service_type' => BookingServiceType::WASH,
        'service_mode' => BookingServiceMode::SELF_SERVICE,
        'weight_kg' => 6.0,
        'total_amount' => 80.0,
    ]);

    $booking2 = Booking::factory()->create([
        'customer_id' => $customer2->id,
        'status' => BookingStatus::PENDING,
    ]);

    $tool = app(GetCustomerBookingsTool::class, ['user' => $customer1]);
    $result = json_decode((string) $tool->handle(new ToolRequest(['filter' => 'active'])), true);

    expect($result['count'])->toBe(1)
        ->and($result['bookings'][0]['booking_code'])->toBe($booking1->booking_code);
});

test('get machine status tool separates available machines from completed ones needing unloading', function () {
    Machine::factory()->washer(1)->available()->create(['code' => 'W-01']);
    Machine::factory()->washer(5)->completed()->create(['code' => 'W-05']);
    Machine::factory()->dryer(2)->running()->create(['code' => 'D-02']);

    $tool = new GetMachineStatusTool;
    $result = json_decode((string) $tool->handle(new ToolRequest([])), true);

    expect($result)->toHaveKeys(['summary', 'available_machines', 'needs_unloading', 'in_use', 'machines'])
        ->and($result['summary']['available'])->toBe(1)
        ->and($result['summary']['needs_unloading'])->toBe(1)
        ->and(collect($result['available_machines'])->pluck('code')->all())->toBe(['W-01'])
        ->and(collect($result['needs_unloading'])->pluck('code')->all())->toBe(['W-05'])
        ->and(collect($result['available_machines'])->pluck('code')->all())->not->toContain('W-05');
});

test('get machine status tool returns summary and details', function () {
    Machine::factory()->create([
        'code' => 'W1',
        'status' => MachineStatus::AVAILABLE,
        'stack_bay' => 1,
    ]);
    Machine::factory()->create([
        'code' => 'D1',
        'status' => MachineStatus::RUNNING,
        'stack_bay' => 1,
    ]);

    $tool = new GetMachineStatusTool;
    $result = json_decode((string) $tool->handle(new ToolRequest([])), true);

    expect($result)->toHaveKeys(['summary', 'machines'])
        ->and($result['summary']['available'])->toBeGreaterThanOrEqual(1)
        ->and($result['summary']['running'])->toBeGreaterThanOrEqual(1);
});

test('get supply levels tool returns stock status', function () {
    Supply::factory()->create([
        'name' => 'Test Detergent',
        'category' => SupplyCategory::DETERGENT,
        'stock' => 2,
        'min_stock_alert' => 5,
        'unit_price' => 15.0,
    ]);

    $tool = new GetSupplyLevelsTool;
    $result = json_decode((string) $tool->handle(new ToolRequest([])), true);

    expect($result)->toHaveKeys(['total_supplies', 'low_stock_count', 'supplies'])
        ->and($result['low_stock_count'])->toBeGreaterThanOrEqual(1);

    $testSupply = collect($result['supplies'])->firstWhere('name', 'Test Detergent');
    expect($testSupply['is_low'])->toBeTrue()
        ->and($testSupply['unit_price'])->toBe('P15.00');
});

test('lookup booking tool finds booking by reference code', function () {
    $booking = Booking::factory()->create([
        'booking_code' => 'BKG-20260925-TEST',
        'status' => BookingStatus::WASHING,
        'service_type' => BookingServiceType::WASH_AND_DRY,
        'service_mode' => BookingServiceMode::DROP_OFF,
        'weight_kg' => 7.5,
        'total_amount' => 160.0,
    ]);

    $tool = app(LookupBookingTool::class, ['user' => User::factory()->staff()->create()]);
    $result = json_decode((string) $tool->handle(new ToolRequest(['booking_code' => 'BKG-20260925-TEST'])), true);

    expect($result)->toHaveKey('booking_code')
        ->and($result['booking_code'])->toBe('BKG-20260925-TEST')
        ->and($result['status'])->toBe(BookingStatus::WASHING->label());
});

test('lookup booking tool uses profile phone and retains the historical contact fallback', function (bool $hasProfile, string $expectedPhone) {
    $customer = User::factory()->create();

    if ($hasProfile) {
        UserProfile::factory()->for($customer)->create(['phone' => '09123456789']);
    }

    $booking = Booking::factory()->for($customer, 'customer')->create(['customer_phone' => '09987654321']);
    $tool = app(LookupBookingTool::class, ['user' => User::factory()->staff()->create()]);

    $result = json_decode((string) $tool->handle(new ToolRequest(['booking_code' => $booking->booking_code])), true);

    expect($result['customer']['phone'])->toBe($expectedPhone);
})->with([
    'saved profile' => [true, '09123456789'],
    'historical contact' => [false, '09987654321'],
]);

test('lookup booking tool returns error when booking is not found', function () {
    $tool = app(LookupBookingTool::class, ['user' => User::factory()->staff()->create()]);
    $result = json_decode((string) $tool->handle(new ToolRequest(['booking_code' => 'NON-EXISTENT'])), true);

    expect($result)->toHaveKey('error');
});

test('rate limiting triggers 429 when burst limit of 5 requests per 10 seconds is exceeded', function () {
    $customer = User::factory()->customer()->create();
    $this->actingAs($customer);

    BubblesAssistantAgent::fake([
        'Response 1', 'Response 2', 'Response 3', 'Response 4', 'Response 5', 'Response 6',
    ]);

    for ($i = 0; $i < 5; $i++) {
        $response = $this->postJson('/api/v1/bubbles', ['message' => "Message {$i}"]);
        $response->assertOk();
    }

    $response = $this->postJson('/api/v1/bubbles', ['message' => 'Message 6']);
    $response->assertStatus(429);
});

test('agent tools list includes create booking tool for customer and staff', function () {
    $customer = User::factory()->customer()->create();
    $customerAgent = new BubblesAssistantAgent($customer, app(BookingRepositoryInterface::class), app(GetServiceInfoTool::class), app(OperationService::class));
    $customerToolClasses = array_map(fn ($t) => get_class($t), (array) $customerAgent->tools());

    expect($customerToolClasses)->toContain(CreateBookingTool::class)
        ->and($customerToolClasses)->toContain(GetServiceInfoTool::class)
        ->and($customerToolClasses)->toContain(GetMachineStatusTool::class)
        ->and($customerToolClasses)->toContain(GetCustomerBookingsTool::class);

    $staff = User::factory()->staff()->create();
    $staffAgent = new BubblesAssistantAgent($staff, app(BookingRepositoryInterface::class), app(GetServiceInfoTool::class), app(OperationService::class));
    $staffToolClasses = array_map(fn ($t) => get_class($t), (array) $staffAgent->tools());

    expect($staffToolClasses)->toContain(CreateBookingTool::class)
        ->and($staffToolClasses)->toContain(LookupBookingTool::class)
        ->and($staffToolClasses)->toContain(GetStaffBookingsTool::class)
        ->and($staffToolClasses)->toContain(GetSupplyLevelsTool::class)
        ->and($staffToolClasses)->toContain(ChangeOperationStatusTool::class);
    expect($customerToolClasses)->not->toContain(LookupBookingTool::class, GetStaffBookingsTool::class, ChangeOperationStatusTool::class);
});

test('staff can find multiple customer bookings by full or partial name without a code', function (string $name) {
    $customer = User::factory()->customer()->create(['name' => 'John Doe']);
    $active = Booking::factory()->for($customer, 'customer')->create([
        'customer_name' => 'John Doe', 'status' => BookingStatus::WASHING,
    ]);
    $historical = Booking::factory()->for($customer, 'customer')->create([
        'customer_name' => 'John Doe', 'status' => BookingStatus::COMPLETED,
    ]);
    Booking::factory()->create(['customer_name' => 'Other Customer']);
    $tool = app(LookupBookingTool::class, ['user' => User::factory()->staff()->create()]);

    $result = json_decode((string) $tool->handle(new ToolRequest(['customer_name' => $name])), true);

    expect($result['total'])->toBe(2);
    expect(array_column($result['bookings'], 'booking_code'))->toBe([$active->booking_code, $historical->booking_code]);
})->with(['full name' => 'John Doe', 'partial case insensitive' => 'doe']);

test('staff lookup matches registered names as well as guest names', function () {
    $customer = User::factory()->customer()->create(['name' => 'John Doe']);
    $booking = Booking::factory()->for($customer, 'customer')->create(['customer_name' => 'Recipient']);
    $tool = app(LookupBookingTool::class, ['user' => User::factory()->staff()->create()]);

    $result = json_decode((string) $tool->handle(new ToolRequest(['customer_name' => 'John Doe'])), true);

    expect(array_column($result['bookings'], 'booking_code'))->toBe([$booking->booking_code]);
});

test('staff name lookup treats SQL wildcards as literal customer name characters', function () {
    $booking = Booking::factory()->create(['customer_name' => 'John_100%']);
    Booking::factory()->create(['customer_name' => 'John Doe']);
    $tool = app(LookupBookingTool::class, ['user' => User::factory()->staff()->create()]);

    $result = json_decode((string) $tool->handle(new ToolRequest(['customer_name' => 'John_100%'])), true);

    expect(array_column($result['bookings'], 'booking_code'))->toBe([$booking->booking_code]);
});

test('staff lookup returns an empty result for an unknown customer name', function () {
    $tool = app(LookupBookingTool::class, ['user' => User::factory()->staff()->create()]);

    $result = json_decode((string) $tool->handle(new ToolRequest(['customer_name' => 'No Such Customer'])), true);

    expect($result['total'])->toBe(0);
    expect($result['bookings'])->toBe([]);
});

test('staff lookup rejects missing or invalid customer identifiers', function (array $arguments) {
    $tool = app(LookupBookingTool::class, ['user' => User::factory()->staff()->create()]);

    $result = json_decode((string) $tool->handle(new ToolRequest($arguments)), true);

    expect($result)->toHaveKey('error')->not->toHaveKey('bookings');
})->with([
    'no identifier' => [[]], 'short name' => [['customer_name' => 'R']],
    'long name' => [['customer_name' => str_repeat('R', 256)]],
    'long code' => [['booking_code' => str_repeat('B', 129)]],
]);

test('staff booking tools reject invalid pages', function (string $toolClass, mixed $page) {
    $tool = app($toolClass, ['user' => User::factory()->staff()->create()]);

    $result = json_decode((string) $tool->handle(new ToolRequest(['customer_name' => 'John', 'page' => $page])), true);

    expect($result)->toHaveKey('error')->not->toHaveKey('bookings');
})->with([LookupBookingTool::class, GetStaffBookingsTool::class])->with([0, 1.5, 10001]);

test('staff overview returns an empty list when only finished orders exist', function () {
    Booking::factory()->create(['status' => BookingStatus::COMPLETED]);
    Booking::factory()->create(['status' => BookingStatus::CANCELLED]);
    $tool = app(GetStaffBookingsTool::class, ['user' => User::factory()->staff()->create()]);

    $result = json_decode((string) $tool->handle(new ToolRequest([])), true);

    expect($result)->toMatchArray(['total' => 0, 'bookings' => [], 'next_page' => null, 'stages' => []]);
});

test('ongoing bookings include all active stages and other staff assignments across pages', function () {
    $staff = User::factory()->staff()->create();
    $otherStaff = User::factory()->staff()->create();
    $bookings = Booking::factory()->count(12)->sequence(
        ['status' => BookingStatus::PENDING], ['status' => BookingStatus::ASSIGNED],
        ['status' => BookingStatus::IN_PROGRESS], ['status' => BookingStatus::WASHING],
        ['status' => BookingStatus::DRYING], ['status' => BookingStatus::FOLDING],
        ['status' => BookingStatus::READY_FOR_PICKUP],
    )->create(['assigned_staff_id' => $otherStaff->id]);
    Booking::factory()->create(['status' => BookingStatus::COMPLETED]);
    Booking::factory()->create(['status' => BookingStatus::CANCELLED]);
    $tool = app(GetStaffBookingsTool::class, ['user' => $staff]);

    $first = json_decode((string) $tool->handle(new ToolRequest([])), true);
    $second = json_decode((string) $tool->handle(new ToolRequest(['page' => $first['next_page']])), true);

    expect($first['total'])->toBe(12);
    expect($first['stages'])->toBe([
        'assigned' => 2, 'drying' => 2, 'folding' => 1, 'in_progress' => 2,
        'pending' => 2, 'ready_for_pickup' => 1, 'washing' => 2,
    ]);
    expect(array_column(array_merge($first['bookings'], $second['bookings']), 'booking_code'))
        ->toBe($bookings->reverse()->pluck('booking_code')->values()->all());
    expect($second['next_page'])->toBeNull();
});

test('ongoing booking tools refuse customers even when invoked directly', function (string $toolClass) {
    Booking::factory()->create(['customer_name' => 'Private Customer']);
    $tool = app($toolClass, ['user' => User::factory()->customer()->create()]);

    $result = json_decode((string) $tool->handle(new ToolRequest(['customer_name' => 'Private Customer'])), true);

    expect($result)->toHaveKey('error')->not->toHaveKey('bookings');
})->with([LookupBookingTool::class, GetStaffBookingsTool::class]);

test('ongoing booking output distinguishes weighing from running machine work', function () {
    $staff = User::factory()->staff()->create();
    $washer = Machine::factory()->washer()->running()->create([
        'code' => 'W1', 'stack_bay' => 1, 'current_order_reference' => 'OTHER-ORDER',
    ]);
    $booking = Booking::factory()->create([
        'intake_status' => BookingIntakeStatus::AWAITING_INTAKE,
        'status' => BookingStatus::PENDING, 'estimated_pickup_at' => null,
        'weight_kg' => null, 'loads_count' => null, 'total_amount' => null,
        'assigned_washer_id' => $washer->id,
    ]);
    $tool = app(LookupBookingTool::class, ['user' => $staff]);

    $result = json_decode((string) $tool->handle(new ToolRequest(['booking_code' => $booking->booking_code])), true);

    expect($result['status'])->toBe('Awaiting weighing');
    expect($result['estimated_pickup_at'])->toBeNull();
    expect($result['machines'][0])->toMatchArray(['code' => 'W1', 'bay' => 1, 'cycle_ends_at' => null]);
});

test('create booking tool creates booking for authenticated customer', function () {
    $customer = User::factory()->customer()->create([
        'name' => 'John Customer',
    ]);

    $tool = new CreateBookingTool($customer);
    $result = json_decode((string) $tool->handle(new ToolRequest([
        'service_type' => 'wash_and_dry',
        'weight_kg' => 7.5,
        'payment_method' => 'cash',
        'special_notes' => 'Handle with care',
    ])), true);

    expect($result)->toHaveKey('success', true)
        ->and($result)->toHaveKey('booking_code')
        ->and($result['customer_name'])->toBe('John Customer')
        ->and($result['service_type'])->toBe('Wash & Dry')
        ->and($result['weight_kg'])->toBeNull()
        ->and($result['loads_count'])->toBeNull()
        ->and($result['total_amount'])->toBeNull()
        ->and($result['payment_method'])->toBe('Cash')
        ->and($result['payment_status'])->toBe('Unpaid');

    $this->assertDatabaseHas('bookings', [
        'booking_code' => $result['booking_code'],
        'customer_id' => $customer->id,
        'service_type' => BookingServiceType::WASH_AND_DRY->value,
    ]);
});

test('create booking tool enforces customer identity and cannot spoof customer id', function () {
    $customer = User::factory()->customer()->create();
    $otherCustomer = User::factory()->customer()->create();

    $tool = new CreateBookingTool($customer);
    $result = json_decode((string) $tool->handle(new ToolRequest([
        'service_type' => 'wash',
        'customer_id' => $otherCustomer->id, // Attempt to spoof
        'payment_status' => 'paid',          // Attempt to mark paid
    ])), true);

    expect($result)->toHaveKey('success', true);

    $this->assertDatabaseHas('bookings', [
        'booking_code' => $result['booking_code'],
        'customer_id' => $customer->id, // Bound to authenticated customer
        'payment_status' => 'unpaid',
        'assigned_staff_id' => null,
    ]);
});

test('create booking tool creates walk in booking for staff member with assigned staff id', function () {
    $staff = User::factory()->staff()->create([
        'name' => 'Staff Member Alice',
    ]);

    $tool = new CreateBookingTool($staff);
    $result = json_decode((string) $tool->handle(new ToolRequest([
        'service_type' => 'wash_and_dry_and_fold',
        'customer_name' => 'Walk-in Maria Santos',
        'customer_phone' => '09171234567',
        'weight_kg' => 12.0,
        'payment_method' => 'cash',
        'payment_status' => 'paid',
    ])), true);

    expect($result)->toHaveKey('success', true)
        ->and($result['customer_name'])->toBe('Walk-in Maria Santos')
        ->and($result['customer_phone'])->toBe('09171234567')
        ->and($result['loads_count'])->toBe(2)
        ->and($result['total_amount'])->toBe('P550.00') // 2 * 275
        ->and($result['payment_status'])->toBe('Paid');

    $this->assertDatabaseHas('bookings', [
        'booking_code' => $result['booking_code'],
        'customer_name' => 'Walk-in Maria Santos',
        'assigned_staff_id' => $staff->id,
        'loads_count' => 2,
        'payment_status' => 'paid',
    ]);
});

test('create booking tool validates invalid service type', function () {
    $customer = User::factory()->customer()->create();
    $tool = new CreateBookingTool($customer);

    $result = json_decode((string) $tool->handle(new ToolRequest([
        'service_type' => 'invalid_service_type',
    ])), true);

    expect($result)->toHaveKey('success', false)
        ->and($result['error'])->toContain('Invalid service_type');
});

test('create booking tool records requested add-ons without consuming inventory', function () {
    $customer = User::factory()->customer()->create();

    $supply = Supply::factory()->create([
        'name' => 'Liquid Detergent Pods',
        'category' => SupplyCategory::DETERGENT,
        'stock' => 10,
        'unit_price' => 20.00,
    ]);

    $tool = new CreateBookingTool($customer);
    $result = json_decode((string) $tool->handle(new ToolRequest([
        'service_type' => 'wash',
        'weight_kg' => 8.0,
        'items' => [
            ['supply_id' => $supply->id, 'quantity' => 2],
        ],
    ])), true);

    expect($result)->toHaveKey('success', true)
        ->and($result['total_amount'])->toBeNull()
        ->and($result['items'])->toHaveCount(1)
        ->and($result['items'][0]['name'])->toBe('Liquid Detergent Pods')
        ->and($result['items'][0]['quantity'])->toBe(2);

    expect($supply->fresh()->stock)->toBe(10);
});

test('create booking tool returns validation error when stock is insufficient', function () {
    $customer = User::factory()->staff()->create();

    $supply = Supply::factory()->create([
        'name' => 'Limited Bleach',
        'category' => SupplyCategory::BLEACH,
        'stock' => 1,
        'unit_price' => 25.00,
    ]);

    $tool = new CreateBookingTool($customer);
    $result = json_decode((string) $tool->handle(new ToolRequest([
        'service_type' => 'wash',
        'weight_kg' => 8,
        'items' => [
            ['supply_id' => $supply->id, 'quantity' => 5],
        ],
    ])), true);

    expect($result)->toHaveKey('success', false)
        ->and($result['error'])->toContain('Insufficient stock');
});

test('staff booking tool auto-assigns available washer and dryer when not provided', function () {
    $washer = Machine::factory()->washer()->available()->create([
        'code' => 'W1',
        'stack_bay' => 1,
    ]);
    $dryer = Machine::factory()->dryer()->available()->create([
        'code' => 'D1',
        'stack_bay' => 1,
    ]);

    $customer = User::factory()->staff()->create();
    $tool = new CreateBookingTool($customer);

    $result = json_decode((string) $tool->handle(new ToolRequest([
        'service_type' => 'wash_and_dry',
        'weight_kg' => 8.0,
    ])), true);

    expect($result)->toHaveKey('success', true)
        ->and($result['washer'])->toBe('W1')
        ->and($result['dryer'])->toBe('D1')
        ->and($result['bay'])->toBe('Bay 1');

    $this->assertDatabaseHas('bookings', [
        'booking_code' => $result['booking_code'],
        'assigned_washer_id' => $washer->id,
        'assigned_dryer_id' => $dryer->id,
    ]);

    expect($washer->fresh()->status)->toBe(MachineStatus::RESERVED)
        ->and($dryer->fresh()->status)->toBe(MachineStatus::RESERVED)
        ->and($result['service_mode'])->toBe('Drop-off (Full Service)');
});

test('staff intake booking is immediately assigned without needing to claim', function () {
    $staff = User::factory()->staff()->create([
        'name' => 'Intake Staffer Bob',
    ]);

    $washer = Machine::factory()->washer()->available()->create([
        'code' => 'W2',
        'stack_bay' => 2,
    ]);

    $tool = new CreateBookingTool($staff);
    $result = json_decode((string) $tool->handle(new ToolRequest([
        'service_type' => 'wash',
        'customer_name' => 'Walk-in Customer Jane',
        'customer_phone' => '09181234567',
        'weight_kg' => 8.0,
    ])), true);

    expect($result)->toHaveKey('success', true)
        ->and($result['status_value'])->toBe(BookingStatus::ASSIGNED->value)
        ->and($result['assigned_staff'])->toBe('Intake Staffer Bob');

    $booking = Booking::where('booking_code', $result['booking_code'])->firstOrFail();

    expect($booking->status)->toBe(BookingStatus::ASSIGNED)
        ->and($booking->assigned_staff_id)->toBe($staff->id)
        ->and($booking->accepted_at)->not->toBeNull();
});

test('create booking tool saves customer phone and name properly when provided', function () {
    $customer = User::factory()->customer()->create([
        'name' => 'Default Account Name',
    ]);

    $tool = new CreateBookingTool($customer);
    $result = json_decode((string) $tool->handle(new ToolRequest([
        'service_type' => 'wash_and_dry',
        'customer_name' => 'John Doe',
        'customer_phone' => '09123456789',
        'weight_kg' => 8.0,
    ])), true);

    expect($result)->toHaveKey('success', true)
        ->and($result['customer_name'])->toBe('John Doe')
        ->and($result['customer_phone'])->toBe('09123456789');

    $this->assertDatabaseHas('bookings', [
        'booking_code' => $result['booking_code'],
        'customer_name' => 'John Doe',
        'customer_phone' => '09123456789',
    ]);
});

test('create booking tool supports phone aliases like phone or phone_number', function () {
    $staff = User::factory()->staff()->create();
    $tool = new CreateBookingTool($staff);

    $result = json_decode((string) $tool->handle(new ToolRequest([
        'service_type' => 'wash_and_dry_and_fold',
        'name' => 'John Doe',
        'phone' => '09123456789',
        'weight_kg' => 8.0,
    ])), true);

    expect($result)->toHaveKey('success', true)
        ->and($result['customer_name'])->toBe('John Doe')
        ->and($result['customer_phone'])->toBe('09123456789');

    $this->assertDatabaseHas('bookings', [
        'booking_code' => $result['booking_code'],
        'customer_name' => 'John Doe',
        'customer_phone' => '09123456789',
    ]);
});

test('bubbles streams reply chunks and saves a resumable conversation', function (string $role, string $language, string $reply) {
    $user = User::factory()->{$role}()->create();
    BubblesAssistantAgent::fake(fn () => $reply)->preventStrayPrompts();

    $response = $this->actingAs($user)->postJson('/api/v1/bubbles', [
        'message' => 'Hello', 'language' => $language,
    ], ['Accept' => 'text/event-stream']);
    $response->assertOk()->assertStreamed()->assertHeader('Content-Type', 'text/event-stream; charset=utf-8');
    $events = collect(explode("\n\n", trim($response->streamedContent())))
        ->map(fn ($frame) => json_decode(substr($frame, 6), true, flags: JSON_THROW_ON_ERROR));
    expect($events->where('type', 'delta')->pluck('delta')->implode(''))->toBe($reply);
    expect($events->pluck('type')->unique()->values()->all())->toBe(['start', 'delta', 'complete']);
    $complete = $events->last();
    expect($complete['response'])->toBe($reply);
    expect($complete['conversation_id'])->toBeUuid();
    $this->assertDatabaseHas('agent_conversations', ['id' => $complete['conversation_id'], 'participant_id' => $user->id, 'participant_type' => $user->getMorphClass()]);

    $followup = $this->postJson('/api/v1/bubbles', [
        'message' => 'More', 'conversation_id' => $complete['conversation_id'], 'language' => $language,
    ], ['Accept' => 'text/event-stream']);
    $followup->assertStreamed();
    $followupEvents = collect(explode("\n\n", trim($followup->streamedContent())))
        ->map(fn ($frame) => json_decode(substr($frame, 6), true, flags: JSON_THROW_ON_ERROR));
    expect($followupEvents->last()['conversation_id'])->toBe($complete['conversation_id']);
    BubblesAssistantAgent::assertPrompted(fn ($prompt) => str_contains((string) $prompt->agent->instructions(), $language === 'tl' ? 'Tagalog (tl)' : 'English (en)'));
})->with([
    'customer English' => ['customer', 'en', 'Hello there.'],
    'staff Tagalog' => ['staff', 'tl', 'Kumusta! Handa akong tumulong.'],
]);

test('bubbles streams a translated error without exposing provider details or claiming completion', function () {
    $user = User::factory()->customer()->create();
    BubblesAssistantAgent::fake(function () {
        throw new RuntimeException('Private provider detail');
    });
    $response = $this->actingAs($user)->postJson('/api/v1/bubbles', [
        'message' => 'Hello', 'language' => 'tl',
    ], ['Accept' => 'text/event-stream']);
    $response->assertStreamed();
    $events = collect(explode("\n\n", trim($response->streamedContent())))
        ->map(fn ($frame) => json_decode(substr($frame, 6), true, flags: JSON_THROW_ON_ERROR));
    expect($events->pluck('type')->all())->toBe(['start', 'error']);
    expect($events->last()['message'])->toBe('May kaunting problema ngayon. Subukan ulit maya-maya, o mag-message sa staff gamit ang chat.');
    BubblesAssistantAgent::assertPrompted('Hello');
});

test('bubbles streams rate limit timing without exposing provider details or retrying', function () {
    $user = User::factory()->staff()->create();
    config(['ai.providers.openai.key' => 'test-key']);
    Http::preventStrayRequests();
    Http::fake([
        'https://api.openai.com/v1/responses' => Http::response([
            'error' => ['message' => 'Private quota details', 'code' => 'rate_limit_exceeded'],
        ], 429, ['retry-after' => '12']),
    ]);

    $response = $this->actingAs($user)->postJson('/api/v1/bubbles', [
        'message' => 'Create a drop-off wash, dry and fold booking with no add-ons.',
    ], ['Accept' => 'text/event-stream']);

    $response->assertStreamed();
    $events = collect(explode("\n\n", trim($response->streamedContent())))
        ->map(fn ($frame) => json_decode(substr($frame, 6), true, flags: JSON_THROW_ON_ERROR));
    expect($events->pluck('type')->all())->toBe(['start', 'error']);
    expect($events->last()['message'])->toBe('Bubbles is busy right now. Please wait 12 seconds before trying again. If you requested a booking, check your bookings before resending it.');
    Http::assertSentCount(1);
    $this->assertDatabaseCount('bookings', 0);
});

test('bubbles stream requests keep authentication and input validation', function () {
    $this->postJson('/api/v1/bubbles', ['message' => 'Hello'], ['Accept' => 'text/event-stream'])->assertUnauthorized();
    $user = User::factory()->customer()->create();
    $this->actingAs($user)->postJson('/api/v1/bubbles', ['language' => 'fr'], ['Accept' => 'text/event-stream'])
        ->assertUnprocessable()->assertJsonValidationErrors(['message', 'language']);
});

test('bubbles sends only the current role workflow and preserves booking details across turns', function (string $role, string $included, string $excluded) {
    $user = User::factory()->{$role}()->create();
    config([
        'ai.providers.openai.key' => 'test-key',
        'ai.providers.openai.store' => false,
    ]);
    Http::preventStrayRequests();
    Http::fake([
        'https://api.openai.com/v1/responses' => Http::response([
            'id' => 'resp_weight',
            'model' => 'gpt-4.1-mini',
            'status' => 'completed',
            'output' => [['type' => 'message', 'role' => 'assistant', 'content' => [['type' => 'output_text', 'text' => 'What is the measured weight?']]]],
        ]),
    ]);
    $message = 'Create a booking for Zanjoe Manuel. His phone number is 09453719583. The service type is drop-off, with wash, dry, and fold, and no add-ons.';

    $first = $this->actingAs($user)->postJson('/api/v1/bubbles', ['message' => $message]);
    $first->assertOk();
    $this->postJson('/api/v1/bubbles', [
        'message' => '8 kg', 'conversation_id' => $first->json('data.conversation_id'),
    ])->assertOk();

    Http::assertSent(function ($request) use ($message, $included, $excluded, $role) {
        $messages = collect($request['input']);
        $instructions = $messages->firstWhere('role', 'system')['content'];

        return str_contains($instructions, $included)
            && $request['model'] === 'gpt-4.1-mini'
            && $request['store'] === false
            && ! str_contains($instructions, $excluded)
            && str_contains($instructions, '"No add-ons"')
            && ($role === 'customer'
                ? ! str_contains($instructions, 'before asking for customer name or phone')
                : str_contains($instructions, 'before asking for customer name or phone')
                    && str_contains($instructions, 'After the add-on selection or decline')
                    && str_contains($instructions, 'End the reply there and wait for the selection or decline')
                    && str_contains($instructions, 'Do not append a name/phone request')
                    && str_contains($instructions, 'never ask about add-ons again while collecting identity details')
                    && str_contains($instructions, 'no supplies are available'))
            && $messages->where('role', 'user')->pluck('content.0.text')->all() === [$message, '8 kg'];
    });
    Http::assertSentCount(2);
    $this->assertDatabaseCount('bookings', 0);
})->with([
    'staff' => ['staff', 'STAFF/ADMIN WORKFLOW:', 'CUSTOMER WORKFLOW:'],
    'admin' => ['admin', 'STAFF/ADMIN WORKFLOW:', 'CUSTOMER WORKFLOW:'],
    'customer' => ['customer', 'CUSTOMER WORKFLOW:', 'STAFF/ADMIN WORKFLOW:'],
]);

test('bubbles explains rate limit timing in the selected language without automatically retrying', function (string $language, ?string $retryAfter, string $expected) {
    $user = User::factory()->staff()->create();
    config(['ai.providers.openai.key' => 'test-key']);
    Http::preventStrayRequests();
    Http::fake([
        'https://api.openai.com/v1/responses' => Http::response([
            'error' => ['message' => 'Private quota details', 'code' => 'rate_limit_exceeded'],
        ], 429, $retryAfter === null ? [] : ['retry-after' => $retryAfter]),
    ]);

    $this->actingAs($user)->postJson('/api/v1/bubbles', ['message' => 'Hello', 'language' => $language])
        ->assertOk()->assertJsonPath('data.response', $expected);

    Http::assertSentCount(1);
    $this->assertDatabaseCount('bookings', 0);
})->with([
    'English with timing' => ['en', '30', 'Bubbles is busy right now. Please wait 30 seconds before trying again. If you requested a booking, check your bookings before resending it.'],
    'Tagalog with timing' => ['tl', '29.1', 'Busy si Bubbles ngayon. Maghintay ng 30 segundo bago subukan ulit. Kung booking ang ginawa mo, tingnan muna ang bookings mo bago ulitin.'],
    'English without timing' => ['en', null, 'Bubbles is busy right now. Please try again shortly. If you requested a booking, check your bookings before resending it.'],
    'Tagalog invalid timing' => ['tl', 'invalid', 'Busy si Bubbles ngayon. Subukan ulit maya-maya. Kung booking ang ginawa mo, tingnan muna ang bookings mo bago ulitin.'],
]);

test('successful booking confirmations use one provider request and persist the complete tool turn', function (bool $streaming, string $language, string $role) {
    $user = User::factory()->create(['role' => $role]);
    config(['ai.providers.openai.key' => 'test-key']);
    Http::preventStrayRequests();
    $arguments = ['service_type' => 'wash', 'payment_method' => 'cash'];
    if ($role === 'staff') {
        $arguments += ['weight_kg' => 8, 'loads_count' => 1, 'customer_name' => 'Jamie Test', 'customer_phone' => '09123456789', 'payment_status' => 'paid'];
    }
    $payload = bubblesStatusProviderReply($arguments, 'CreateBookingTool');
    Http::fake(['*' => $streaming
        ? Http::response(bubblesStatusProviderStream($payload), 200, ['Content-Type' => 'text/event-stream'])
        : Http::response($payload)]);
    $response = $this->actingAs($user)->postJson('/api/v1/bubbles', ['message' => 'Book wash only.', 'language' => $language], $streaming ? ['Accept' => 'text/event-stream'] : []);
    $response->assertOk();
    $data = $streaming
        ? collect(explode("\n\n", trim($response->streamedContent())))->map(fn ($frame) => json_decode(substr($frame, 6), true))->last()
        : $response->json('data');
    $booking = Booking::sole();
    expect($data['response'])->toContain($booking->booking_code, $language === 'tl' ? 'Nagawa na ang booking' : 'Booking');
    if ($role === 'customer') {
        expect($booking->customer_id)->toBe($user->id);
        expect($booking->weight_kg)->toBeNull();
        expect($data['response'])->toContain($language === 'tl' ? 'kukumpirmahin ng staff' : 'Staff will confirm weight');
    } else {
        expect($booking->assigned_staff_id)->toBe($user->id);
        expect($data['response'])->toContain('Jamie Test', '09123456789', '8 kg', '**Payment:**', 'Paid', '**Estimated pickup:**');
    }
    $stored = ConversationMessage::query()->where('conversation_id', $data['conversation_id'])->where('role', 'assistant')->sole();
    expect($stored->content)->toContain($booking->booking_code);
    expect($stored->tool_results[0]['name'])->toBe('CreateBookingTool');
    Http::assertSentCount(1);
})->with([[false, 'en', 'customer'], [true, 'en', 'customer'], [true, 'tl', 'customer'], [true, 'en', 'staff']]);

test('exact reference lookups use one provider call and fresh authorized booking data', function (string $role) {
    $user = User::factory()->create(['role' => $role]);
    $booking = Booking::factory()->create(['customer_id' => $user->id, 'booking_code' => 'BKG-20261014-ABCD']);
    config(['ai.providers.openai.key' => 'test-key']);
    Http::preventStrayRequests();
    Http::fake(['*' => Http::response(bubblesStatusProviderReply())]);
    $response = $this->actingAs($user)->postJson('/api/v1/bubbles', ['message' => 'Show booking BKG-20261014-ABCD'])->assertOk();
    Http::assertSentCount(1);
    Http::assertSent(fn ($request) => str_contains(json_encode($request['input']), 'BKG-20261014-ABCD') && empty($request['tools'] ?? []));
    $booking->update(['status' => BookingStatus::CANCELLED]);
    $snapshot = app(BubblesReadOnlyService::class)->snapshot($user, 'Check booking BKG-20261014-ABCD');
    $entry = $role === 'customer' ? $snapshot['data']['bookings'][0] : $snapshot['data'];
    expect($entry['status_value'])->toBe('cancelled');
})->with(['staff', 'customer']);

test('reference prefetch hides other customer bookings and leaves commands and multiple references to the agent', function () {
    $user = User::factory()->customer()->create();
    $other = User::factory()->customer()->create();
    Booking::factory()->create(['customer_id' => $other->id, 'booking_code' => 'BKG-20261014-ABCD', 'customer_name' => 'Private Customer']);
    $service = app(BubblesReadOnlyService::class);
    $snapshot = $service->snapshot($user, 'Show booking BKG-20261014-ABCD');
    expect($snapshot['data']['bookings'])->toBe([]);
    expect($service->snapshot($user, 'Check BKG-20261014-ABCD and cancel it'))->toBeNull();
    expect($service->snapshot($user, 'Show BKG-20261014-ABCD BKG-20261014-EFGH'))->toBeNull();
});

test('failed booking tools continue through the provider without claiming success', function () {
    $user = User::factory()->customer()->create();
    config(['ai.providers.openai.key' => 'test-key']);
    Http::preventStrayRequests();
    Http::fake(['*' => Http::sequence()
        ->push(bubblesStatusProviderReply(['service_type' => 'invalid'], 'CreateBookingTool'))
        ->push(bubblesStatusProviderReply())]);
    $this->actingAs($user)->postJson('/api/v1/bubbles', ['message' => 'Book laundry.'])->assertOk()->assertJsonPath('data.response', 'Action handled.');
    $this->assertDatabaseCount('bookings', 0);
    Http::assertSentCount(2);
});

test('streamed booking tools execute once and keep their payloads out of the reply stream', function () {
    $user = User::factory()->customer()->create();
    BubblesAssistantAgent::fake([
        new ToolCall('intake-request', 'CreateBookingTool', [
            'service_type' => 'wash', 'service_mode' => 'drop_off', 'payment_method' => 'cash',
        ]),
        'Your laundry request is awaiting weighing.',
    ])->preventStrayPrompts();
    $response = $this->actingAs($user)->postJson('/api/v1/bubbles', [
        'message' => 'Book wash and pay cash.',
    ], ['Accept' => 'text/event-stream']);
    $response->assertStreamed();
    $events = collect(explode("\n\n", trim($response->streamedContent())))
        ->map(fn ($frame) => json_decode(substr($frame, 6), true, flags: JSON_THROW_ON_ERROR));
    expect($events->pluck('type')->unique()->values()->all())->toBe(['start', 'activity', 'delta', 'complete']);
    expect($events->where('type', 'activity')->values()->all())->toBe([
        ['type' => 'activity', 'id' => 'tool-1', 'task' => 'create_booking', 'status' => 'running'],
        ['type' => 'activity', 'id' => 'tool-1', 'task' => 'create_booking', 'status' => 'completed'],
    ]);
    expect($response->streamedContent())->not->toContain('intake-request', 'CreateBookingTool', 'arguments', 'tool_results');
    expect($events->last()['response'])->toContain('✅ **Booking request created**', '**Reference:**', 'Staff will confirm weight');
    $this->assertDatabaseCount('bookings', 1);
    $this->assertDatabaseHas('bookings', [
        'customer_id' => $user->id, 'intake_status' => 'awaiting_intake', 'weight_kg' => null,
        'loads_count' => null, 'total_amount' => null,
    ]);
    BubblesAssistantAgent::assertPrompted('Book wash and pay cash.');
});

function bubblesStatusProviderReply(?array $arguments = null, string $tool = 'ChangeBookingStatusTool'): array
{
    return [
        'id' => 'resp_status',
        'object' => 'response',
        'status' => 'completed',
        'model' => 'gpt-4.1-mini',
        'output' => [$arguments === null
            ? ['type' => 'message', 'role' => 'assistant', 'content' => [['type' => 'output_text', 'text' => 'Action handled.']]]
            : ['id' => 'fc_status_'.($arguments['status'] ?? 'reply'), 'call_id' => 'call_status_'.($arguments['status'] ?? 'reply'),
                'type' => 'function_call', 'name' => $tool, 'arguments' => json_encode($arguments)]],
        'usage' => ['input_tokens' => 1, 'output_tokens' => 1, 'total_tokens' => 2],
    ];
}

test('chat streams safe activity for fresh lookups before the reply', function (string $message, string $task) {
    $user = User::factory()->staff()->create();
    BubblesAssistantAgent::fake(['Here is the latest information.'])->preventStrayPrompts();

    $response = $this->actingAs($user)->postJson('/api/v1/bubbles', ['message' => $message], ['Accept' => 'text/event-stream']);
    $events = collect(explode("\n\n", trim($response->streamedContent())))
        ->map(fn ($frame) => json_decode(substr($frame, 6), true, flags: JSON_THROW_ON_ERROR));

    expect($events->where('type', 'activity')->values()->all())->toBe([
        ['type' => 'activity', 'id' => 'lookup', 'task' => $task, 'status' => 'running'],
        ['type' => 'activity', 'id' => 'lookup', 'task' => $task, 'status' => 'completed'],
    ]);
    expect($events->take(3)->pluck('type')->all())->toBe(['start', 'activity', 'activity']);
    expect($events->last()['response'])->toBe('Here is the latest information.');
    BubblesAssistantAgent::assertPrompted($message);
})->with([
    'machine snapshot' => ['Available machines', 'machines'],
    'supply snapshot' => ['What supplies are running low in stock?', 'supplies'],
]);

test('tool activity distinguishes failed requests from pending confirmations', function (string $tool, array $arguments, string $status) {
    $user = User::factory()->staff()->create();
    BubblesAssistantAgent::fake([
        new ToolCall('private-call-id', $tool, $arguments),
        'Please review your request.',
    ])->preventStrayPrompts();

    $response = $this->actingAs($user)->postJson('/api/v1/bubbles', ['message' => 'Help with this request'], ['Accept' => 'text/event-stream']);
    $events = collect(explode("\n\n", trim($response->streamedContent())))
        ->map(fn ($frame) => json_decode(substr($frame, 6), true, flags: JSON_THROW_ON_ERROR));

    expect($events->where('type', 'activity')->pluck('status')->all())->toBe(['running', $status]);
    expect($response->streamedContent())->not->toContain('private-call-id', $tool, 'arguments');
    $this->assertDatabaseCount('bookings', 0);
    BubblesAssistantAgent::assertPrompted('Help with this request');
})->with([
    'invalid booking' => ['CreateBookingTool', ['service_type' => 'invalid'], 'failed'],
    'unconfirmed operation change' => ['ChangeOperationStatusTool', ['action' => 'pause'], 'awaiting_confirmation'],
]);

function bubblesStatusProviderStream(array $response): string
{
    $events = [['type' => 'response.created', 'response' => $response]];
    $item = $response['output'][0];

    if ($item['type'] === 'function_call') {
        $events[] = ['type' => 'response.output_item.added', 'output_index' => 0, 'item' => $item];
        $events[] = ['type' => 'response.function_call_arguments.done', 'item_id' => $item['id'], 'arguments' => $item['arguments']];
        $events[] = ['type' => 'response.output_item.done', 'output_index' => 0, 'item' => $item];
    } else {
        $events[] = ['type' => 'response.output_text.delta', 'delta' => $item['content'][0]['text']];
    }

    $events[] = ['type' => 'response.completed', 'response' => $response];

    return collect($events)->map(fn ($event) => 'data: '.json_encode($event)."\n\n")->implode('');
}

test('bubbles confirms a customer cancellation once without a follow up provider request', function (bool $providerFailure) {
    $customer = User::factory()->customer()->create();
    $booking = Booking::factory()->create(['customer_id' => $customer->id, 'status' => BookingStatus::PENDING]);
    config(['ai.providers.openai.key' => 'test-key']);
    Http::preventStrayRequests();
    $sequence = Http::sequence()->push(bubblesStatusProviderReply(['code' => $booking->booking_code, 'status' => 'cancelled']));

    if ($providerFailure) {
        $sequence->push(['error' => ['message' => 'Private provider failure']], 500);
    } else {
        $sequence->push(bubblesStatusProviderReply());
    }

    Http::fake(['*' => $sequence]);

    $first = $this->actingAs($customer)->postJson('/api/v1/bubbles', ['message' => 'Cancel '.$booking->booking_code]);
    $first->assertOk();
    expect($first->json('data.response'))->toContain('Confirm?', $booking->booking_code);
    expect($booking->fresh()->status)->toBe(BookingStatus::PENDING);

    $conversation = $first->json('data.conversation_id');
    $this->postJson('/api/v1/bubbles', ['message' => 'Yes, confirm', 'conversation_id' => $conversation])
        ->assertOk()->assertJsonPath('data.response', 'Updated '.$booking->booking_code.' to cancelled.');

    expect($booking->fresh()->status)->toBe(BookingStatus::CANCELLED);
    $this->postJson('/api/v1/bubbles', ['message' => 'Yes, confirm', 'conversation_id' => $conversation])->assertOk();
    $this->assertDatabaseCount('booking_status_histories', 1);
    Http::assertSentCount(1);
})->with([false, true]);

test('staff advancement returns one backend confirmation and waits for yes or no before changing status', function (bool $approve) {
    $staff = User::factory()->staff()->create();
    $booking = Booking::factory()->create([
        'assigned_staff_id' => $staff->id,
        'status' => BookingStatus::READY_FOR_PICKUP,
        'intake_status' => BookingIntakeStatus::CONFIRMED,
        'payment_status' => 'paid',
    ]);
    config(['ai.providers.openai.key' => 'test-key']);
    Http::preventStrayRequests();
    Http::fake(['*' => Http::sequence()
        ->push(bubblesStatusProviderReply(['code' => $booking->booking_code, 'status' => 'completed']))
        ->push(bubblesStatusProviderReply())]);

    $first = $this->actingAs($staff)->postJson('/api/v1/bubbles', ['message' => 'Advance the status of '.$booking->booking_code])->assertOk();
    expect($first->json('data.response'))->toContain($booking->booking_code, "Confirm? Say 'Yes, confirm' or 'No'.");
    expect($booking->fresh()->status)->toBe(BookingStatus::READY_FOR_PICKUP);
    $this->assertDatabaseCount('booking_status_histories', 0);
    Http::assertSentCount(1);

    $this->postJson('/api/v1/bubbles', [
        'message' => $approve ? 'Yes, confirm' : 'No',
        'conversation_id' => $first->json('data.conversation_id'),
    ])->assertOk();
    expect($booking->fresh()->status)->toBe($approve ? BookingStatus::COMPLETED : BookingStatus::READY_FOR_PICKUP);
    $this->assertDatabaseCount('booking_status_histories', $approve ? 1 : 0);
})->with([true, false]);

test('bubbles does not execute rejected expired or changed approvals', function (string $scenario) {
    $customer = User::factory()->customer()->create();
    $booking = Booking::factory()->create(['customer_id' => $customer->id, 'status' => BookingStatus::PENDING]);
    config(['ai.providers.openai.key' => 'test-key']);
    Http::fake(['*' => Http::sequence()
        ->push(bubblesStatusProviderReply(['code' => $booking->booking_code, 'status' => 'cancelled']))
        ->push(bubblesStatusProviderReply())]);

    $first = $this->actingAs($customer)->postJson('/api/v1/bubbles', ['message' => 'Cancel '.$booking->booking_code])->assertOk();
    $conversation = $first->json('data.conversation_id');

    if ($scenario === 'expired') {
        $this->travel(6)->minutes();
    } elseif ($scenario === 'changed') {
        $booking->update(['special_notes' => 'Changed after preview']);
    }

    $this->postJson('/api/v1/bubbles', ['message' => $scenario === 'rejected' ? 'No' : 'Yes', 'conversation_id' => $conversation])->assertOk();
    expect($booking->fresh()->status)->toBe(BookingStatus::PENDING);
    $this->assertDatabaseCount('booking_status_histories', 0);
})->with(['rejected', 'expired', 'changed']);

test('bubbles repeats confirmation for an ambiguous reply and isolates conversations', function () {
    $customer = User::factory()->customer()->create();
    $other = User::factory()->customer()->create();
    $booking = Booking::factory()->create(['customer_id' => $customer->id, 'status' => BookingStatus::PENDING]);
    config(['ai.providers.openai.key' => 'test-key']);
    Http::fake(['*' => Http::sequence()->push(bubblesStatusProviderReply(['code' => $booking->booking_code, 'status' => 'cancelled']))]);

    $first = $this->actingAs($customer)->postJson('/api/v1/bubbles', ['message' => 'Cancel '.$booking->booking_code])->assertOk();
    $conversation = $first->json('data.conversation_id');
    $this->postJson('/api/v1/bubbles', ['message' => 'Maybe, is it ready?', 'conversation_id' => $conversation])
        ->assertOk()->assertJsonPath('data.response', $first->json('data.response'));

    $this->actingAs($other)->postJson('/api/v1/bubbles', ['message' => 'Yes', 'conversation_id' => $conversation])->assertNotFound();
    expect($booking->fresh()->status)->toBe(BookingStatus::PENDING);
    Http::assertSentCount(1);
});

test('status preview protects customers from unowned bookings and drop off processing', function (string $scenario) {
    $customer = User::factory()->customer()->create();
    $booking = Booking::factory()->create([
        'customer_id' => $scenario === 'unowned' ? User::factory()->customer()->create()->id : $customer->id,
        'service_mode' => BookingServiceMode::DROP_OFF,
        'status' => BookingStatus::ASSIGNED,
    ]);

    expect(fn () => app(BubblesStatusService::class)->preview($customer, 'booking', ['code' => $booking->booking_code, 'status' => 'washing']))
        ->toThrow($scenario === 'unowned' ? HttpException::class : AuthorizationException::class);
})->with(['unowned', 'drop off']);

test('machine status commands refuse cycle controls and occupied machines', function (string $scenario) {
    $staff = User::factory()->staff()->create();
    $machine = Machine::factory()->washer(1)->available()->create();

    if ($scenario === 'assigned') {
        Booking::factory()->create(['assigned_washer_id' => $machine->id, 'status' => BookingStatus::PENDING]);
    } elseif ($scenario !== 'cycle command') {
        $machine->update(['status' => $scenario]);
    }

    expect(fn () => app(BubblesStatusService::class)->preview($staff, 'machine', [
        'code' => $machine->code, 'status' => $scenario === 'cycle command' ? 'running' : 'maintenance',
    ]))->toThrow(HttpException::class);
})->with(['assigned', 'reserved', 'running', 'paused', 'completed', 'cycle command']);

test('status tools cannot execute a model supplied confirmation', function () {
    $customer = User::factory()->customer()->create();
    $booking = Booking::factory()->create(['customer_id' => $customer->id, 'status' => BookingStatus::PENDING]);
    $tool = app(ChangeBookingStatusTool::class, ['user' => $customer]);

    expect(fn () => $tool->handle(new ToolRequest(['code' => $booking->booking_code, 'status' => 'cancelled', 'confirmed' => true])))
        ->toThrow(HttpException::class);
    expect($booking->fresh()->status)->toBe(BookingStatus::PENDING);
});

test('staff machine maintenance confirms before writing and restoring dispatches the existing queue', function () {
    Queue::fake();
    $staff = User::factory()->staff()->create();
    $machine = Machine::factory()->washer(1)->available()->create();
    config(['ai.providers.openai.key' => 'test-key']);
    Http::fake(['*' => Http::sequence()
        ->push(bubblesStatusProviderReply(['code' => $machine->code, 'status' => 'maintenance'], 'ChangeMachineStatusTool'))
        ->push(bubblesStatusProviderReply(['code' => $machine->code, 'status' => 'available'], 'ChangeMachineStatusTool'))]);

    $first = $this->actingAs($staff)->postJson('/api/v1/bubbles', ['message' => 'Mark '.$machine->code.' under maintenance'])->assertOk();
    expect($machine->fresh()->status)->toBe(MachineStatus::AVAILABLE);
    $conversation = $first->json('data.conversation_id');
    $this->postJson('/api/v1/bubbles', ['message' => 'Yes', 'conversation_id' => $conversation])->assertOk();
    expect($machine->fresh()->status)->toBe(MachineStatus::MAINTENANCE);

    $this->postJson('/api/v1/bubbles', ['message' => 'Restore '.$machine->code, 'conversation_id' => $conversation])->assertOk();
    expect($machine->fresh()->status)->toBe(MachineStatus::MAINTENANCE);
    $this->postJson('/api/v1/bubbles', ['message' => 'Yes', 'conversation_id' => $conversation])->assertOk();
    expect($machine->fresh()->status)->toBe(MachineStatus::AVAILABLE);
    Queue::assertPushed(AssignQueuedBookings::class);
    $this->assertDatabaseCount('machine_logs', 2);
    Http::assertSentCount(2);
});

test('booking previews enforce intake machines ordered customer stages and staff ownership', function (string $scenario) {
    $customer = User::factory()->customer()->create();
    $staff = User::factory()->staff()->create();
    $booking = Booking::factory()->create([
        'customer_id' => $customer->id,
        'assigned_staff_id' => $scenario === 'other staff' ? User::factory()->staff()->create()->id : $staff->id,
        'service_mode' => BookingServiceMode::SELF_SERVICE,
        'service_type' => BookingServiceType::WASH_AND_DRY,
        'status' => BookingStatus::ASSIGNED,
        'intake_status' => $scenario === 'intake' ? BookingIntakeStatus::AWAITING_INTAKE : BookingIntakeStatus::CONFIRMED,
    ]);
    $target = $scenario === 'skip' ? 'completed' : 'washing';
    $actor = $scenario === 'other staff' ? $staff : $customer;

    expect(fn () => app(BubblesStatusService::class)->preview($actor, 'booking', ['code' => $booking->booking_code, 'status' => $target]))
        ->toThrow($scenario === 'other staff' ? AuthorizationException::class : HttpException::class);
})->with(['intake', 'machine', 'skip', 'other staff']);

test('operation closure blocks confirmed status execution', function () {
    $customer = User::factory()->customer()->create();
    $staff = User::factory()->staff()->create();
    $booking = Booking::factory()->create(['customer_id' => $customer->id, 'status' => BookingStatus::PENDING]);
    config(['ai.providers.openai.key' => 'test-key']);
    Http::fake(['*' => Http::sequence()->push(bubblesStatusProviderReply(['code' => $booking->booking_code, 'status' => 'cancelled']))]);

    $first = $this->actingAs($customer)->postJson('/api/v1/bubbles', ['message' => 'Cancel '.$booking->booking_code])->assertOk();
    app(OperationService::class)->close($staff->id);

    $this->postJson('/api/v1/bubbles', ['message' => 'Yes', 'conversation_id' => $first->json('data.conversation_id')])->assertOk();
    expect($booking->fresh()->status)->toBe(BookingStatus::PENDING);
    $this->assertDatabaseCount('booking_status_histories', 0);
});

test('staff status endpoint checks booking operation permission', function () {
    $staff = User::factory()->staff()->create();
    $booking = Booking::factory()->create(['assigned_staff_id' => User::factory()->staff()->create()->id, 'status' => BookingStatus::ASSIGNED]);

    $this->actingAs($staff)->patchJson('/api/v1/staff/bookings/'.$booking->id.'/status', ['status' => 'cancelled'])->assertForbidden();
    expect($booking->fresh()->status)->toBe(BookingStatus::ASSIGNED);
});

test('streamed status confirmation keeps tool payloads private and executes once', function () {
    $customer = User::factory()->customer()->create();
    $booking = Booking::factory()->create(['customer_id' => $customer->id, 'status' => BookingStatus::PENDING]);
    config(['ai.providers.openai.key' => 'test-key']);
    $chunk = bubblesStatusProviderReply(['code' => $booking->booking_code, 'status' => 'cancelled']);
    $reply = bubblesStatusProviderReply();
    Http::fake(['*' => Http::sequence()
        ->push(bubblesStatusProviderStream($chunk), 200, ['Content-Type' => 'text/event-stream'])
        ->push(bubblesStatusProviderStream($reply), 200, ['Content-Type' => 'text/event-stream'])]);

    $first = $this->actingAs($customer)->postJson('/api/v1/bubbles', ['message' => 'Cancel '.$booking->booking_code], ['Accept' => 'text/event-stream']);
    $frames = collect(explode("\n\n", trim($first->streamedContent())))
        ->map(fn ($frame) => json_decode(substr($frame, 6), true));
    expect($frames->last()['response'])->toContain('Confirm?');
    expect($frames->where('type', 'activity')->pluck('status')->all())->toBe(['running', 'awaiting_confirmation']);
    expect($first->streamedContent())->not->toContain('snapshot', 'call_status', 'tool_approval_request');
    expect($booking->fresh()->status)->toBe(BookingStatus::PENDING);

    $last = $this->postJson('/api/v1/bubbles', ['message' => 'Yes', 'conversation_id' => $frames->last()['conversation_id']], ['Accept' => 'text/event-stream']);
    $activity = collect(explode("\n\n", trim($last->streamedContent())))
        ->map(fn ($frame) => json_decode(substr($frame, 6), true))->where('type', 'activity');
    expect($activity->pluck('status')->all())->toBe(['running', 'completed']);
    expect($last->streamedContent())->toContain('Updated '.$booking->booking_code.' to cancelled.');
    expect($booking->fresh()->status)->toBe(BookingStatus::CANCELLED);
});

test('simultaneous confirmation requests wait without consuming or executing the action', function () {
    $customer = User::factory()->customer()->create();
    $booking = Booking::factory()->create(['customer_id' => $customer->id, 'status' => BookingStatus::PENDING]);
    config(['ai.providers.openai.key' => 'test-key']);
    Http::fake(['*' => Http::sequence()
        ->push(bubblesStatusProviderReply(['code' => $booking->booking_code, 'status' => 'cancelled']))
        ->push(bubblesStatusProviderReply())]);

    $first = $this->actingAs($customer)->postJson('/api/v1/bubbles', ['message' => 'Cancel '.$booking->booking_code])->assertOk();
    $conversation = $first->json('data.conversation_id');
    $key = app(BubblesConfirmationService::class)->key($customer, $conversation);
    $lock = Cache::lock($key.':lock', 120);
    expect($lock->get())->toBeTrue();

    try {
        $blocked = $this->postJson('/api/v1/bubbles', ['message' => 'Yes', 'conversation_id' => $conversation])->assertOk();
        expect($blocked->json('data.response'))->toContain('Another request');
        expect($booking->fresh()->status)->toBe(BookingStatus::PENDING);
        Http::assertSentCount(1);
    } finally {
        $lock->release();
    }

    $this->postJson('/api/v1/bubbles', ['message' => 'Yes', 'conversation_id' => $conversation])->assertOk();
    expect($booking->fresh()->status)->toBe(BookingStatus::CANCELLED);
    $this->assertDatabaseCount('booking_status_histories', 1);
});

test('confirmed staff completion keeps payment loyalty and customer notification effects', function () {
    Queue::fake();
    Event::fake([CustomerBookingStatusUpdated::class]);
    $staff = User::factory()->staff()->create();
    $customer = User::factory()->customer()->create();
    $booking = Booking::factory()->create([
        'customer_id' => $customer->id, 'assigned_staff_id' => $staff->id,
        'service_mode' => BookingServiceMode::DROP_OFF, 'status' => BookingStatus::READY_FOR_PICKUP,
        'payment_status' => 'unpaid',
    ]);
    config(['ai.providers.openai.key' => 'test-key']);
    Http::fake(['*' => Http::sequence()
        ->push(bubblesStatusProviderReply(['code' => $booking->booking_code, 'status' => 'completed']))
        ->push(bubblesStatusProviderReply())]);

    $first = $this->actingAs($staff)->postJson('/api/v1/bubbles', ['message' => 'Complete '.$booking->booking_code])->assertOk();
    expect($first->json('data.response'))->toContain('Records payment as paid.', 'Releases its machines.');
    $this->postJson('/api/v1/bubbles', ['message' => 'Yes', 'conversation_id' => $first->json('data.conversation_id')])->assertOk();

    expect($booking->fresh()->status)->toBe(BookingStatus::COMPLETED);
    expect($booking->fresh()->payment_status)->toBe('paid');
    Event::assertDispatched(CustomerBookingStatusUpdated::class,
        fn ($event) => $event->payload['customer_id'] === $customer->id && $event->payload['status'] === 'completed');
    $this->assertDatabaseCount('booking_status_histories', 1);
    expect($customer->fresh()->loyalty_points)->toBeGreaterThan(0);
});

test('customer AI starts only the assigned self service cycle after confirmation', function () {
    Queue::fake();
    $customer = User::factory()->customer()->create();
    $machine = Machine::factory()->washer(1)->available()->create();
    $booking = Booking::factory()->create([
        'customer_id' => $customer->id, 'status' => BookingStatus::ASSIGNED,
        'service_mode' => BookingServiceMode::SELF_SERVICE, 'service_type' => BookingServiceType::WASH,
        'assigned_machine_id' => $machine->id, 'assigned_washer_id' => $machine->id,
    ]);
    $machine->update(['status' => MachineStatus::RESERVED, 'current_order_reference' => $booking->booking_code]);
    config(['ai.providers.openai.key' => 'test-key']);
    Http::fake(['*' => Http::sequence()
        ->push(bubblesStatusProviderReply(['code' => $booking->booking_code, 'status' => 'washing']))
        ->push(bubblesStatusProviderReply())]);

    $first = $this->actingAs($customer)->postJson('/api/v1/bubbles', ['message' => 'Start washing '.$booking->booking_code])->assertOk();
    expect($machine->fresh()->status)->toBe(MachineStatus::RESERVED);
    $this->postJson('/api/v1/bubbles', ['message' => 'Yes', 'conversation_id' => $first->json('data.conversation_id')])->assertOk();

    expect($booking->fresh()->status)->toBe(BookingStatus::WASHING);
    expect($machine->fresh()->status)->toBe(MachineStatus::RUNNING);
    expect($machine->fresh()->current_cycle_ends_at)->not->toBeNull();
    $this->assertDatabaseCount('booking_status_histories', 1);
});

test('customers cannot change machine maintenance status directly', function () {
    $customer = User::factory()->customer()->create();
    $machine = Machine::factory()->washer(1)->available()->create();

    expect(fn () => app(BubblesStatusService::class)->preview($customer, 'machine', ['code' => $machine->code, 'status' => 'maintenance']))
        ->toThrow(AuthorizationException::class);
    expect($machine->fresh()->status)->toBe(MachineStatus::AVAILABLE);
});
