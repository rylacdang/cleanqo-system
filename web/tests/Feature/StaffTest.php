<?php

use App\Enums\Role;
use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Inertia\Testing\AssertableInertia as Assert;

test('guests are redirected from staff endpoints', function () {
    $response = $this->get(route('staff.index'));
    $response->assertRedirect(route('login'));
});

test('non-admin users cannot access staff management', function () {
    $customer = User::factory()->customer()->create();
    $this->actingAs($customer);

    $response = $this->get(route('staff.index'));
    $response->assertForbidden();
});

test('admin can view staff list via inertia', function () {
    $admin = User::factory()->admin()->create();
    User::factory()->staff()->count(3)->create();

    $this->actingAs($admin);

    $response = $this->get(route('staff.index'));
    $response->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('staff/index')
            ->has('staff.data')
        );
});

test('admin can search staff by name or email', function () {
    $admin = User::factory()->admin()->create();
    User::factory()->staff()->create([
        'name' => 'Maria Santos',
        'email' => 'maria@cleanqo.ph',
    ]);
    User::factory()->staff()->create([
        'name' => 'Aris Cruz',
        'email' => 'aris@cleanqo.ph',
    ]);

    $this->actingAs($admin);

    $response = $this->get(route('staff.index', ['search' => 'Maria']));
    $response->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('staff/index')
            ->has('staff.data', 1)
            ->where('staff.data.0.name', 'Maria Santos')
        );
});

test('admin can create a new staff and sets staff role by default', function () {
    $admin = User::factory()->admin()->create();
    $this->actingAs($admin);

    $payload = [
        'name' => 'John Doe',
        'email' => 'john.doe@cleanqo.ph',
        'password' => 'SecurePass123!',
    ];

    $response = $this->post(route('staff.store'), $payload);

    $response->assertSessionHasNoErrors()
        ->assertRedirect(route('staff.index'));

    $this->assertDatabaseHas('users', [
        'email' => 'john.doe@cleanqo.ph',
        'role' => Role::STAFF->value,
    ]);

    $createdUser = User::where('email', 'john.doe@cleanqo.ph')->first();
    expect(Hash::check('SecurePass123!', $createdUser->password))->toBeTrue();
});

test('staff creation validates unique email and password requirements', function () {
    $admin = User::factory()->admin()->create();
    User::factory()->create(['email' => 'existing@cleanqo.ph']);

    $this->actingAs($admin);

    $response = $this->post(route('staff.store'), [
        'name' => '',
        'email' => 'existing@cleanqo.ph',
        'password' => 'short',
    ]);

    $response->assertSessionHasErrors(['name', 'email', 'password']);
});

test('admin can update staff account details', function () {
    $admin = User::factory()->admin()->create();
    $staff = User::factory()->staff()->create([
        'name' => 'Aris Cruz',
        'email' => 'aris.old@cleanqo.ph',
    ]);

    $this->actingAs($admin);

    $payload = [
        'name' => 'Aris Cruz Updated',
        'email' => 'aris.new@cleanqo.ph',
        'password' => 'NewPassword123!',
    ];

    $response = $this->put(route('staff.update', $staff->id), $payload);

    $response->assertSessionHasNoErrors()
        ->assertRedirect(route('staff.index'));

    $this->assertDatabaseHas('users', [
        'id' => $staff->id,
        'name' => 'Aris Cruz Updated',
        'email' => 'aris.new@cleanqo.ph',
    ]);

    $updated = $staff->fresh();
    expect(Hash::check('NewPassword123!', $updated->password))->toBeTrue();
});

test('admin can delete a staff member', function () {
    $admin = User::factory()->admin()->create();
    $staff = User::factory()->staff()->create();

    $this->actingAs($admin);

    $response = $this->delete(route('staff.destroy', $staff->id));

    $response->assertSessionHasNoErrors()
        ->assertRedirect(route('staff.index'));

    $this->assertDatabaseMissing('users', ['id' => $staff->id]);
});

test('admin cannot delete their own active account', function () {
    $admin = User::factory()->admin()->create();
    $this->actingAs($admin);

    $response = $this->delete(route('staff.destroy', $admin->id));

    $response->assertSessionHasErrors(['staff']);
    $this->assertDatabaseHas('users', ['id' => $admin->id]);
});
