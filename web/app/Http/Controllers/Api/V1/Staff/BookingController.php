<?php

namespace App\Http\Controllers\Api\V1\Staff;

use App\Enums\BookingStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Booking\ClaimBookingRequest;
use App\Http\Requests\Booking\ConfirmBookingIntakeRequest;
use App\Http\Requests\Booking\StaffStoreBookingRequest;
use App\Http\Requests\Booking\StaffUpdateBookingStatusRequest;
use App\Http\Resources\BookingResource;
use App\Http\Resources\MachineResource;
use App\Models\Booking;
use App\Models\Machine;
use App\Repositories\Booking\BookingRepositoryInterface;
use App\Repositories\Machine\MachineRepositoryInterface;
use App\Services\Booking\BookingIntakeService;
use App\Services\Booking\BookingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class BookingController extends Controller
{
    public function __construct(
        private readonly BookingRepositoryInterface $bookingRepo,
        private readonly BookingService $bookingService,
        private readonly BookingIntakeService $intakeService,
        private readonly MachineRepositoryInterface $machineRepo,
    ) {}

    /**
     * Return the staff member's queue and available unassigned drop-offs.
     */
    public function index(Request $request): JsonResponse
    {
        Gate::authorize('viewAny', Booking::class);

        $bookings = $this->bookingRepo->paginateStaffQueue((int) $request->user()->id, (int) $request->input('per_page', 15));

        return $this->successResponse([
            'data' => BookingResource::collection($bookings),
            'current_page' => $bookings->currentPage(),
            'last_page' => $bookings->lastPage(),
            'per_page' => $bookings->perPage(),
            'total' => $bookings->total(),
        ], 'Staff bookings retrieved.');
    }

    /**
     * Create a walk-in booking and assign it to the authenticated staff member.
     */
    public function store(StaffStoreBookingRequest $request): JsonResponse
    {
        Gate::authorize('create', Booking::class);

        $data = $request->validated();
        $data['assigned_staff_id'] = (int) $request->user()->id;

        $booking = $this->bookingService->createBooking($data, (int) $request->user()->id, false);
        $booking = $this->bookingRepo->findForStaff($booking->id) ?? abort(404, 'Booking not found.');

        return $this->successResponse(new BookingResource($booking), 'Walk-in booking created.', 201);
    }

    /**
     * Return a staff-authorized booking detail.
     */
    public function show(Request $request, Booking $booking): JsonResponse
    {
        Gate::authorize('view', $booking);

        $booking = $this->bookingRepo->findForStaff($booking->id) ?? abort(404, 'Booking not found.');

        return $this->successResponse(new BookingResource($booking), 'Booking retrieved.');
    }

    /**
     * Claim one unassigned drop-off booking atomically.
     */
    public function intake(ConfirmBookingIntakeRequest $request, Booking $booking): JsonResponse
    {
        $updated = $this->intakeService->confirm($booking, $request->validated(), (int) $request->user()->id);
        $updated = $this->bookingRepo->findForStaff($updated->id) ?? abort(404);

        return $this->successResponse(new BookingResource($updated), 'Laundry intake saved.');
    }

    public function claim(ClaimBookingRequest $request, Booking $booking): JsonResponse
    {
        Gate::authorize('claim', $booking);

        $claimed = $this->bookingService->claimBooking($booking, (int) $request->user()->id);
        $claimed = $this->bookingRepo->findForStaff($claimed->id) ?? abort(404, 'Booking not found.');

        return $this->successResponse(new BookingResource($claimed), 'Booking claimed successfully.');
    }

    /**
     * Advance an assigned booking through its allowed operational states.
     */
    public function updateStatus(StaffUpdateBookingStatusRequest $request, Booking $booking): JsonResponse
    {
        Gate::authorize('operate', $booking);

        $machineId = $request->filled('machine_id') ? (int) $request->input('machine_id') : null;
        $updated = $this->bookingService->updateStatus(
            $booking,
            BookingStatus::from($request->string('status')->toString()),
            $request->input('notes'),
            (int) $request->user()->id,
            $machineId,
            requireAssignedMachine: true,
        );
        $updated = $this->bookingRepo->findForStaff($updated->id) ?? abort(404, 'Booking not found.');

        return $this->successResponse(new BookingResource($updated), 'Booking status updated.');
    }

    /**
     * Return available machines for staff intake / bay assignment.
     */
    public function machines(): JsonResponse
    {
        Gate::authorize('viewAny', Machine::class);

        $machines = $this->machineRepo->getAllForMonitoring();

        return $this->successResponse(MachineResource::collection($machines), 'Machines retrieved successfully.');
    }
}
