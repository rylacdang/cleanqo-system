<?php

use App\Ai\Agents\SupplyForecastAgent;
use App\Enums\SupplyCategory;
use App\Models\Booking;
use App\Models\BookingItem;
use App\Models\Supply;
use App\Models\User;
use App\Services\SupplyForecastService;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;

beforeEach(function () {
    app(SupplyForecastService::class)->clearForecastCache();
});

test('supply forecasts use the agent OpenAI mini model and structured output', function () {
    config([
        'ai.providers.openai.key' => 'test-key',
        'ai.providers.openai.store' => false,
    ]);
    Http::preventStrayRequests();
    Http::fake(['https://api.openai.com/v1/responses' => Http::response([
        'id' => 'resp_forecast', 'status' => 'completed', 'model' => 'gpt-4.1-mini',
        'output' => [['type' => 'message', 'role' => 'assistant', 'content' => [[
            'type' => 'output_text', 'text' => json_encode(['forecasts' => [], 'summary' => 'No supplies to forecast.']),
        ]]]],
    ])]);

    $response = (new SupplyForecastAgent)->prompt('No supplies to forecast.');

    expect($response['summary'])->toBe('No supplies to forecast.');
    Http::assertSent(fn ($request) => $request['model'] === 'gpt-4.1-mini'
        && $request['store'] === false
        && $request['text']['format']['type'] === 'json_schema'
        && $request['max_output_tokens'] === 4096);
});

test('guests are redirected from supply forecast endpoint', function () {
    $response = $this->getJson(route('supplies.forecast'));
    $response->assertUnauthorized();
});

test('non-admin users cannot access supply forecast endpoint', function () {
    $staff = User::factory()->staff()->create();
    $this->actingAs($staff);

    $response = $this->getJson(route('supplies.forecast'));
    $response->assertForbidden();
});

test('admin can fetch supply forecast as json with structured data', function () {
    $admin = User::factory()->admin()->create();
    $supply = Supply::factory()->create([
        'name' => 'Ariel Detergent Pro',
        'category' => SupplyCategory::DETERGENT,
        'stock' => 5,
        'min_stock_alert' => 10,
    ]);

    SupplyForecastAgent::fake([
        [
            'forecasts' => [
                [
                    'supply_id' => $supply->id,
                    'supply_name' => 'Ariel Detergent Pro',
                    'category' => 'detergent',
                    'current_stock' => 5,
                    'unit' => 'bottles',
                    'min_stock_alert' => 10,
                    'avg_daily_usage' => 2.5,
                    'estimated_days_until_stockout' => 2.0,
                    'recommended_restock_date' => Carbon::now()->addDays(2)->toDateString(),
                    'suggested_restock_quantity' => 75,
                    'urgency' => 'critical',
                    'recommendation' => 'Stock is critically low. Restock within 2 days.',
                ],
            ],
            'summary' => '1 supply requires urgent restocking.',
        ],
    ]);

    $this->actingAs($admin);

    $response = $this->getJson(route('supplies.forecast'));

    $response->assertOk()
        ->assertJsonStructure([
            'success',
            'message',
            'data' => [
                'forecasts' => [
                    '*' => [
                        'supply_id',
                        'supply_name',
                        'category',
                        'current_stock',
                        'unit',
                        'min_stock_alert',
                        'avg_daily_usage',
                        'estimated_days_until_stockout',
                        'recommended_restock_date',
                        'suggested_restock_quantity',
                        'urgency',
                        'recommendation',
                    ],
                ],
                'summary',
                'generated_at',
            ],
        ]);

    expect($response->json('success'))->toBeTrue();
});

test('forecast response returns cached result on subsequent requests', function () {
    $admin = User::factory()->admin()->create();
    $supply = Supply::factory()->create([
        'stock' => 3,
        'min_stock_alert' => 10,
    ]);

    SupplyForecastAgent::fake([
        [
            'forecasts' => [
                [
                    'supply_id' => $supply->id,
                    'supply_name' => $supply->name,
                    'category' => $supply->category->value,
                    'current_stock' => 3,
                    'unit' => $supply->unit,
                    'min_stock_alert' => 10,
                    'avg_daily_usage' => 1.0,
                    'estimated_days_until_stockout' => 3.0,
                    'recommended_restock_date' => Carbon::now()->addDays(3)->toDateString(),
                    'suggested_restock_quantity' => 30,
                    'urgency' => 'urgent',
                    'recommendation' => 'Restock soon.',
                ],
            ],
            'summary' => 'First run summary.',
        ],
    ]);

    $this->actingAs($admin);

    $response1 = $this->getJson(route('supplies.forecast'));
    $response1->assertOk();

    // Second call should come from cache without triggering another agent prompt
    $response2 = $this->getJson(route('supplies.forecast'));
    $response2->assertOk();

    expect($response2->json('data.summary'))->toBe('First run summary.');
    SupplyForecastAgent::assertPromptedTimes(1);
});

test('forecast can be filtered by single supply id', function () {
    $admin = User::factory()->admin()->create();
    $supplyA = Supply::factory()->create(['name' => 'Supply A', 'stock' => 2, 'min_stock_alert' => 5]);
    $supplyB = Supply::factory()->create(['name' => 'Supply B', 'stock' => 20, 'min_stock_alert' => 5]);

    SupplyForecastAgent::fake([
        [
            'forecasts' => [
                [
                    'supply_id' => $supplyA->id,
                    'supply_name' => 'Supply A',
                    'category' => $supplyA->category->value,
                    'current_stock' => 2,
                    'unit' => $supplyA->unit,
                    'min_stock_alert' => 5,
                    'avg_daily_usage' => 1.0,
                    'estimated_days_until_stockout' => 2.0,
                    'recommended_restock_date' => Carbon::now()->addDays(2)->toDateString(),
                    'suggested_restock_quantity' => 30,
                    'urgency' => 'critical',
                    'recommendation' => 'Immediate restock needed.',
                ],
            ],
            'summary' => 'Supply A filtered forecast.',
        ],
    ]);

    $this->actingAs($admin);

    $response = $this->getJson(route('supplies.forecast', ['supply_id' => $supplyA->id]));
    $response->assertOk();

    $forecasts = $response->json('data.forecasts');
    expect($forecasts)->toHaveCount(1)
        ->and($forecasts[0]['supply_id'])->toBe($supplyA->id);
});

test('safe supplies with high stock use PHP baseline without calling AI agent', function () {
    $admin = User::factory()->admin()->create();
    // Stock is 100, min alert is 10, 0 consumption -> completely safe
    Supply::factory()->create([
        'name' => 'Safe Bulk Detergent',
        'stock' => 100,
        'min_stock_alert' => 10,
    ]);

    SupplyForecastAgent::fake([]);

    $this->actingAs($admin);

    $response = $this->getJson(route('supplies.forecast'));
    $response->assertOk();

    SupplyForecastAgent::assertNeverPrompted();
    expect($response->json('data.forecasts'))->toBeEmpty()
        ->and($response->json('data.summary'))->toContain('healthy stock levels');
});

test('forecast gracefully falls back to PHP baseline when AI service fails', function () {
    $admin = User::factory()->admin()->create();
    $supply = Supply::factory()->create([
        'stock' => 2,
        'min_stock_alert' => 10,
    ]);

    // Create consumption history so avg_daily_usage is non-zero
    $booking = Booking::factory()->create([
        'created_at' => Carbon::now()->subDays(2),
    ]);
    BookingItem::create([
        'booking_id' => $booking->id,
        'supply_id' => $supply->id,
        'supply_name' => $supply->name,
        'quantity' => 4,
        'unit_price' => $supply->unit_price,
        'subtotal' => 4 * $supply->unit_price,
    ]);

    // Fake agent that throws an exception
    SupplyForecastAgent::fake(function () {
        throw new RuntimeException('AI API rate limit or outage simulation');
    });

    $this->actingAs($admin);

    $response = $this->getJson(route('supplies.forecast'));
    $response->assertOk();

    expect($response->json('success'))->toBeTrue()
        ->and($response->json('data.summary'))->toContain('AI temporarily unavailable')
        ->and($response->json('data.forecasts.0.supply_id'))->toBe($supply->id);
});
