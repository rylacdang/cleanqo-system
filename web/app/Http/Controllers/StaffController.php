<?php

namespace App\Http\Controllers;

use App\Http\Requests\Staff\StoreStaffRequest;
use App\Http\Requests\Staff\UpdateStaffRequest;
use App\Http\Resources\StaffResource;
use App\Repositories\User\UserRepositoryInterface;
use App\Services\StaffService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class StaffController extends Controller
{
    public function __construct(
        private readonly UserRepositoryInterface $userRepo,
        private readonly StaffService $staffService
    ) {}

    public function index(Request $request): Response
    {
        $search = $request->string('search')->toString() ?: null;
        $perPage = (int) $request->input('per_page', 10);

        $staff = $this->userRepo->paginateStaff($perPage, $search);

        return Inertia::render('staff/index', [
            'staff' => StaffResource::collection($staff),
            'filters' => [
                'search' => $search,
            ],
        ]);
    }

    public function store(StoreStaffRequest $request): RedirectResponse
    {
        $this->staffService->createStaff($request->validated());

        Inertia::flash('toast', [
            'type' => 'success',
            'title' => __('Staff Created'),
            'description' => __('Staff account has been created successfully.'),
        ]);

        return to_route('staff.index');
    }

    public function update(UpdateStaffRequest $request, int $id): RedirectResponse
    {
        $this->staffService->updateStaff($id, $request->validated());

        Inertia::flash('toast', [
            'type' => 'success',
            'title' => __('Staff Updated'),
            'description' => __('Staff account details have been updated.'),
        ]);

        return to_route('staff.index');
    }

    public function destroy(Request $request, int $id): RedirectResponse
    {
        /** @var int $currentUserId */
        $currentUserId = (int) $request->user()?->id;

        $this->staffService->deleteStaff($id, $currentUserId);

        Inertia::flash('toast', [
            'type' => 'success',
            'title' => __('Staff Deleted'),
            'description' => __('Staff account has been removed.'),
        ]);

        return to_route('staff.index');
    }
}
