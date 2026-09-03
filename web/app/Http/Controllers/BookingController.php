<?php

namespace App\Http\Controllers;

use App\Enums\BookingServiceType;
use App\Enums\BookingStatus;
use App\Http\Requests\Booking\AssignBookingRequest;
use App\Http\Requests\Booking\StoreBookingRequest;
use App\Http\Requests\Booking\UpdateBookingStatusRequest;
use App\Http\Resources\BookingResource;
use App\Http\Resources\MachineResource;
use App\Models\Booking;
use App\Repositories\Booking\BookingRepositoryInterface;
use App\Repositories\Machine\MachineRepositoryInterface;
use App\Services\BookingService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class BookingController extends Controller
{
    public function __construct(
        private readonly BookingRepositoryInterface $bookingRepo,
        private readonly MachineRepositoryInterface $machineRepo,
        private readonly BookingService $bookingService
    ) {}

    public function index(Request $request): Response
    {
        $status = $request->string('status')->toString() ?: null;
        $serviceType = $request->string('service_type')->toString() ?: null;
        $employeeId = $request->filled('employee_id') ? (int) $request->input('employee_id') : null;
        $search = $request->string('search')->toString() ?: null;
        $perPage = (int) $request->input('per_page', 10);

        $bookings = $this->bookingRepo->paginateBookings(
            $perPage,
            $status,
            $serviceType,
            $employeeId,
            $search
        );

        $metrics = $this->bookingRepo->getMetrics();
        $employees = $this->bookingRepo->getStaffOptions();
        $customers = $this->bookingRepo->getCustomerOptions();
        $machines = $this->machineRepo->getAllForMonitoring();

        return Inertia::render('bookings/index', [
            'bookings' => BookingResource::collection($bookings),
            'metrics' => $metrics,
            'employees' => $employees,
            'customers' => $customers,
            'machines' => MachineResource::collection($machines),
            'filters' => [
                'status' => $status,
                'service_type' => $serviceType,
                'employee_id' => $employeeId,
                'search' => $search,
            ],
            'statuses' => array_map(fn (BookingStatus $s) => [
                'value' => $s->value,
                'label' => $s->label(),
                'badge' => $s->badgeClass(),
            ], BookingStatus::cases()),
            'service_types' => array_map(fn (BookingServiceType $st) => [
                'value' => $st->value,
                'label' => $st->label(),
                'price_per_load' => $st->pricePerLoad(),
                'badge' => $st->badgeClass(),
            ], BookingServiceType::cases()),
        ]);
    }

    public function store(StoreBookingRequest $request): RedirectResponse
    {
        $userId = $request->user()?->id ? (int) $request->user()->id : null;

        $this->bookingService->createBooking($request->validated(), $userId);

        Inertia::flash('toast', [
            'type' => 'success',
            'title' => __('Booking Created'),
            'description' => __('Laundry intake and booking recorded successfully.'),
        ]);

        return to_route('bookings.index');
    }

    public function assign(Booking $booking, AssignBookingRequest $request): RedirectResponse
    {
        $userId = $request->user()?->id ? (int) $request->user()->id : null;

        $this->bookingService->assignEmployeeAndMachine(
            $booking,
            $request->input('assigned_employee_id'),
            $request->input('assigned_machine_id'),
            $userId
        );

        Inertia::flash('toast', [
            'type' => 'success',
            'title' => __('Assignment Updated'),
            'description' => __('Booking staff and machine bay assignments have been saved.'),
        ]);

        return to_route('bookings.index');
    }

    public function updateStatus(Booking $booking, UpdateBookingStatusRequest $request): RedirectResponse
    {
        $userId = $request->user()?->id ? (int) $request->user()->id : null;

        $this->bookingService->updateStatus(
            $booking,
            BookingStatus::from($request->input('status')),
            $request->input('notes'),
            $userId
        );

        Inertia::flash('toast', [
            'type' => 'success',
            'title' => __('Status Updated'),
            'description' => __('Booking status has been updated successfully.'),
        ]);

        return to_route('bookings.index');
    }

    public function destroy(Booking $booking): RedirectResponse
    {
        $userId = request()->user()?->id ? (int) request()->user()->id : null;

        $this->bookingService->updateStatus(
            $booking,
            BookingStatus::CANCELLED,
            'Cancelled by administrator.',
            $userId
        );

        Inertia::flash('toast', [
            'type' => 'success',
            'title' => __('Booking Cancelled'),
            'description' => __('The booking has been marked as cancelled.'),
        ]);

        return to_route('bookings.index');
    }
}
