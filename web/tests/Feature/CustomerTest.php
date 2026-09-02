<?php

use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

test('guests are redirected from customer endpoints', function () {
    $response = $this->get(route('customers.index'));
    $response->assertRedirect(route('login'));
});

test('non-admin users cannot access customer management', function () {
    $customer = User::factory()->customer()->create();
    $this->actingAs($customer);

    $response = $this->get(route('customers.index'));
    $response->assertForbidden();
});

test('admin can view customer list via inertia', function () {
    $admin = User::factory()->admin()->create();
    User::factory()->customer()->count(5)->create();

    $this->actingAs($admin);

    $response = $this->get(route('customers.index'));
    $response->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('customers/index')
            ->has('customers.data', 5)
        );
});

test('admin can search customers by name or email', function () {
    $admin = User::factory()->admin()->create();
    User::factory()->customer()->create([
        'name' => 'Ryan Lacdang',
        'email' => 'ryan@cleanqo.ph',
    ]);
    User::factory()->customer()->create([
        'name' => 'Sarah Johnson',
        'email' => 'sarah@cleanqo.ph',
    ]);

    $this->actingAs($admin);

    $response = $this->get(route('customers.index', ['search' => 'Ryan']));
    $response->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('customers/index')
            ->has('customers.data', 1)
            ->where('customers.data.0.name', 'Ryan Lacdang')
        );
});

test('customer listing only includes customer role accounts', function () {
    $admin = User::factory()->admin()->create();
    User::factory()->employee()->count(3)->create();
    User::factory()->customer()->count(2)->create();

    $this->actingAs($admin);

    $response = $this->get(route('customers.index'));
    $response->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('customers/index')
            ->has('customers.data', 2)
        );
});
