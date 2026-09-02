<?php

use App\Enums\Role;
use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Inertia\Testing\AssertableInertia as Assert;

test('guests are redirected from employee endpoints', function () {
    $response = $this->get(route('employees.index'));
    $response->assertRedirect(route('login'));
});

test('non-admin users cannot access employee management', function () {
    $customer = User::factory()->customer()->create();
    $this->actingAs($customer);

    $response = $this->get(route('employees.index'));
    $response->assertForbidden();
});

test('admin can view employee list via inertia', function () {
    $admin = User::factory()->admin()->create();
    User::factory()->employee()->count(3)->create();

    $this->actingAs($admin);

    $response = $this->get(route('employees.index'));
    $response->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('employees/index')
            ->has('employees.data')
        );
});

test('admin can search employees by name or email', function () {
    $admin = User::factory()->admin()->create();
    User::factory()->employee()->create([
        'name' => 'Maria Santos',
        'email' => 'maria@cleanqo.ph',
    ]);
    User::factory()->employee()->create([
        'name' => 'Aris Cruz',
        'email' => 'aris@cleanqo.ph',
    ]);

    $this->actingAs($admin);

    $response = $this->get(route('employees.index', ['search' => 'Maria']));
    $response->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('employees/index')
            ->has('employees.data', 1)
            ->where('employees.data.0.name', 'Maria Santos')
        );
});

test('admin can create a new employee and sets employee role by default', function () {
    $admin = User::factory()->admin()->create();
    $this->actingAs($admin);

    $payload = [
        'name' => 'John Doe',
        'email' => 'john.doe@cleanqo.ph',
        'password' => 'SecurePass123!',
    ];

    $response = $this->post(route('employees.store'), $payload);

    $response->assertSessionHasNoErrors()
        ->assertRedirect(route('employees.index'));

    $this->assertDatabaseHas('users', [
        'email' => 'john.doe@cleanqo.ph',
        'role' => Role::EMPLOYEE->value,
    ]);

    $createdUser = User::where('email', 'john.doe@cleanqo.ph')->first();
    expect(Hash::check('SecurePass123!', $createdUser->password))->toBeTrue();
});

test('employee creation validates unique email and password requirements', function () {
    $admin = User::factory()->admin()->create();
    User::factory()->create(['email' => 'existing@cleanqo.ph']);

    $this->actingAs($admin);

    $response = $this->post(route('employees.store'), [
        'name' => '',
        'email' => 'existing@cleanqo.ph',
        'password' => 'short',
    ]);

    $response->assertSessionHasErrors(['name', 'email', 'password']);
});

test('admin can update employee account details', function () {
    $admin = User::factory()->admin()->create();
    $employee = User::factory()->employee()->create([
        'name' => 'Aris Cruz',
        'email' => 'aris.old@cleanqo.ph',
    ]);

    $this->actingAs($admin);

    $payload = [
        'name' => 'Aris Cruz Updated',
        'email' => 'aris.new@cleanqo.ph',
        'password' => 'NewPassword123!',
    ];

    $response = $this->put(route('employees.update', $employee->id), $payload);

    $response->assertSessionHasNoErrors()
        ->assertRedirect(route('employees.index'));

    $this->assertDatabaseHas('users', [
        'id' => $employee->id,
        'name' => 'Aris Cruz Updated',
        'email' => 'aris.new@cleanqo.ph',
    ]);

    $updated = $employee->fresh();
    expect(Hash::check('NewPassword123!', $updated->password))->toBeTrue();
});

test('admin can delete an employee', function () {
    $admin = User::factory()->admin()->create();
    $employee = User::factory()->employee()->create();

    $this->actingAs($admin);

    $response = $this->delete(route('employees.destroy', $employee->id));

    $response->assertSessionHasNoErrors()
        ->assertRedirect(route('employees.index'));

    $this->assertDatabaseMissing('users', ['id' => $employee->id]);
});

test('admin cannot delete their own active account', function () {
    $admin = User::factory()->admin()->create();
    $this->actingAs($admin);

    $response = $this->delete(route('employees.destroy', $admin->id));

    $response->assertSessionHasErrors(['employee']);
    $this->assertDatabaseHas('users', ['id' => $admin->id]);
});
