<?php

namespace App\Http\Controllers;

use App\Http\Requests\Employee\StoreEmployeeRequest;
use App\Http\Requests\Employee\UpdateEmployeeRequest;
use App\Http\Resources\EmployeeResource;
use App\Repositories\Employee\EmployeeRepositoryInterface;
use App\Services\EmployeeService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class EmployeeController extends Controller
{
    public function __construct(
        private readonly EmployeeRepositoryInterface $employeeRepo,
        private readonly EmployeeService $employeeService
    ) {}

    public function index(Request $request): Response
    {
        $search = $request->string('search')->toString() ?: null;
        $perPage = (int) $request->input('per_page', 10);

        $employees = $this->employeeRepo->paginateEmployees($perPage, $search);

        return Inertia::render('employees/index', [
            'employees' => EmployeeResource::collection($employees),
            'filters' => [
                'search' => $search,
            ],
        ]);
    }

    public function store(StoreEmployeeRequest $request): RedirectResponse
    {
        $this->employeeService->createEmployee($request->validated());

        Inertia::flash('toast', [
            'type' => 'success',
            'title' => __('Employee Created'),
            'description' => __('Employee account has been created successfully.'),
        ]);

        return to_route('employees.index');
    }

    public function update(UpdateEmployeeRequest $request, int $id): RedirectResponse
    {
        $this->employeeService->updateEmployee($id, $request->validated());

        Inertia::flash('toast', [
            'type' => 'success',
            'title' => __('Employee Updated'),
            'description' => __('Employee account details have been updated.'),
        ]);

        return to_route('employees.index');
    }

    public function destroy(Request $request, int $id): RedirectResponse
    {
        /** @var int $currentUserId */
        $currentUserId = (int) $request->user()?->id;

        $this->employeeService->deleteEmployee($id, $currentUserId);

        Inertia::flash('toast', [
            'type' => 'success',
            'title' => __('Employee Deleted'),
            'description' => __('Employee account has been removed.'),
        ]);

        return to_route('employees.index');
    }
}
