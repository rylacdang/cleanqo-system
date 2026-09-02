<?php

use App\Enums\SupplyCategory;
use App\Models\Supply;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

test('guests are redirected from supply endpoints', function () {
    $response = $this->get(route('supplies.index'));
    $response->assertRedirect(route('login'));
});

test('non-admin users cannot access supplies inventory', function () {
    $employee = User::factory()->employee()->create();
    $this->actingAs($employee);

    $response = $this->get(route('supplies.index'));
    $response->assertForbidden();
});

test('admin can view supplies inventory list via inertia', function () {
    $admin = User::factory()->admin()->create();
    Supply::factory()->count(5)->create();

    $this->actingAs($admin);

    $response = $this->get(route('supplies.index'));
    $response->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('supplies/index')
            ->has('supplies.data', 5)
            ->has('categories')
            ->has('metrics.low_stock_count')
            ->has('metrics.out_of_stock_count')
        );
});

test('admin can search supplies by name', function () {
    $admin = User::factory()->admin()->create();
    Supply::factory()->create(['name' => 'Ariel Liquid Pro']);
    Supply::factory()->create(['name' => 'Downy Fabric Softener']);

    $this->actingAs($admin);

    $response = $this->get(route('supplies.index', ['search' => 'Ariel']));
    $response->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('supplies/index')
            ->has('supplies.data', 1)
            ->where('supplies.data.0.name', 'Ariel Liquid Pro')
        );
});

test('admin can filter supplies by category', function () {
    $admin = User::factory()->admin()->create();
    Supply::factory()->create([
        'name' => 'Ariel Liquid Pro',
        'category' => SupplyCategory::DETERGENT,
    ]);
    Supply::factory()->create([
        'name' => 'Downy Mystique',
        'category' => SupplyCategory::SOFTENER,
    ]);

    $this->actingAs($admin);

    $response = $this->get(route('supplies.index', ['category' => 'detergent']));
    $response->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('supplies/index')
            ->has('supplies.data', 1)
            ->where('supplies.data.0.name', 'Ariel Liquid Pro')
        );
});

test('admin can create a new supply item', function () {
    $admin = User::factory()->admin()->create();
    $this->actingAs($admin);

    $payload = [
        'name' => 'Zonrox Color-Safe Bleach',
        'category' => SupplyCategory::BLEACH->value,
        'stock' => 25,
        'unit' => 'bottles',
        'min_stock_alert' => 8,
        'unit_price' => 145.50,
    ];

    $response = $this->post(route('supplies.store'), $payload);
    $response->assertRedirect(route('supplies.index'));

    $this->assertDatabaseHas('supplies', [
        'name' => 'Zonrox Color-Safe Bleach',
        'category' => SupplyCategory::BLEACH->value,
        'stock' => 25,
        'unit' => 'bottles',
    ]);
});

test('admin cannot create supply with invalid data', function () {
    $admin = User::factory()->admin()->create();
    $this->actingAs($admin);

    $response = $this->post(route('supplies.store'), []);
    $response->assertSessionHasErrors(['name', 'category', 'stock', 'unit', 'min_stock_alert', 'unit_price']);
});

test('admin can update an existing supply item', function () {
    $admin = User::factory()->admin()->create();
    $supply = Supply::factory()->create([
        'name' => 'Old Supply Name',
        'stock' => 10,
    ]);

    $this->actingAs($admin);

    $payload = [
        'name' => 'Updated Supply Name',
        'category' => $supply->category->value,
        'stock' => 45,
        'unit' => $supply->unit,
        'min_stock_alert' => 12,
        'unit_price' => 299.00,
    ];

    $response = $this->put(route('supplies.update', $supply), $payload);
    $response->assertRedirect(route('supplies.index'));

    $this->assertDatabaseHas('supplies', [
        'id' => $supply->id,
        'name' => 'Updated Supply Name',
        'stock' => 45,
        'min_stock_alert' => 12,
    ]);
});

test('admin can delete a supply item', function () {
    $admin = User::factory()->admin()->create();
    $supply = Supply::factory()->create();

    $this->actingAs($admin);

    $response = $this->delete(route('supplies.destroy', $supply));
    $response->assertRedirect(route('supplies.index'));

    $this->assertDatabaseMissing('supplies', [
        'id' => $supply->id,
    ]);
});
