<?php

use App\Models\Booking;
use App\Models\User;
use App\Models\UserProfile;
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
    User::factory()->staff()->count(3)->create();
    User::factory()->customer()->count(2)->create();

    $this->actingAs($admin);

    $response = $this->get(route('customers.index'));
    $response->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('customers/index')
            ->has('customers.data', 2)
        );
});

test('customer directory shows saved contact details and actual booking counts', function () {
    $admin = User::factory()->admin()->create();
    $customer = User::factory()->customer()->create(['loyalty_points' => 30]);
    UserProfile::factory()->create([
        'user_id' => $customer->id,
        'phone' => '09171234567',
        'address_line_1' => '42 Sample Street',
        'address_line_2' => null,
        'city' => 'Quezon City',
        'province' => 'Metro Manila',
        'postal_code' => '1127',
    ]);
    Booking::factory()->count(2)->create(['customer_id' => $customer->id]);
    Booking::factory()->create();

    $this->actingAs($admin)->get(route('customers.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('customers.data.0.id', $customer->id)
            ->where('customers.data.0.phone', '09171234567')
            ->where('customers.data.0.address', '42 Sample Street, Quezon City, Metro Manila, 1127')
            ->where('customers.data.0.bookings_count', 2)
            ->where('customers.data.0.loyalty_points', 30)
            ->where('customers.data.0.loyalty_priority_eligible', true)
            ->where('customers.data.0.loyalty_priority_threshold', 15)
        );
});

test('customer directory does not invent missing contact details', function () {
    $admin = User::factory()->admin()->create();
    User::factory()->customer()->create();

    $this->actingAs($admin)->get(route('customers.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('customers.data.0.phone', null)
            ->where('customers.data.0.address', null)
            ->where('customers.data.0.bookings_count', 0)
        );
});

test('admin can open and reuse a conversation with the selected customer', function () {
    $admin = User::factory()->admin()->create();
    $customer = User::factory()->customer()->create();

    $conversation = $this->actingAs($admin)->postJson(route('chat.store'), [
        'user_id' => $customer->id,
    ])->assertCreated()->assertJsonPath('data.other_user.id', $customer->id)->json('data.id');

    $this->postJson(route('chat.store'), ['user_id' => $customer->id])
        ->assertCreated()
        ->assertJsonPath('data.id', $conversation)
        ->assertJsonPath('data.other_user.id', $customer->id);

    $this->assertDatabaseCount('conversations', 1);
    $this->get(route('chat.show', $conversation))->assertOk();
});
