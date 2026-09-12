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
use App\Repositories\Supply\SupplyRepositoryInterface;
use App\Services\BookingService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class BookingController extends Controller
{
    public function __construct(
        private readonly BookingRepositoryInterface $bookingRepo,
        private readonly MachineRepositoryInterface $machineRepo,
        private readonly SupplyRepositoryInterface $supplyRepo,
        private readonly BookingService $bookingService
    ) {}

    /**
     * Display a listing of bookings.
     */
    public function index(Request $request): Response
    {
        Gate::authorize('viewAny', Booking::class);

        $status = $request->string('status')->toString() ?: null;
        $serviceType = $request->string('service_type')->toString() ?: null;
        $staffId = $request->filled('staff_id') ? (int) $request->input('staff_id') : null;
        $search = $request->string('search')->toString() ?: null;
        $perPage = (int) $request->input('per_page', 10);

        $bookings = $this->bookingRepo->paginateBookings(
            $perPage,
            $status,
            $serviceType,
            $staffId,
            $search
        );

        $metrics = $this->bookingRepo->getMetrics();
        $staff = $this->bookingRepo->getStaffOptions();
        $customers = $this->bookingRepo->getCustomerOptions();
        $machines = $this->machineRepo->getAllForMonitoring();
        $availableSupplies = $this->supplyRepo->getInStockSupplies();

        return Inertia::render('bookings/index', [
            'bookings' => BookingResource::collection($bookings),
            'metrics' => $metrics,
            'staff' => $staff,
            'customers' => $customers,
            'machines' => MachineResource::collection($machines),
            'available_supplies' => $availableSupplies->map(fn ($supply) => [
                'id' => $supply->id,
                'name' => $supply->name,
                'category' => $supply->category->value,
                'category_label' => $supply->category->label(),
                'stock' => $supply->stock,
                'unit' => $supply->unit,
                'unit_price' => (float) $supply->unit_price,
            ]),
            'filters' => [
                'status' => $status,
                'service_type' => $serviceType,
                'staff_id' => $staffId,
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

    /**
     * Store a newly created booking in storage.
     */
    public function store(StoreBookingRequest $request): RedirectResponse
    {
        Gate::authorize('create', Booking::class);

        $userId = $request->user()?->id ? (int) $request->user()->id : null;

        $this->bookingService->createBooking($request->validated(), $userId);

        Inertia::flash('toast', [
            'type' => 'success',
            'title' => __('Booking Created'),
            'description' => __('Laundry intake and booking recorded successfully.'),
        ]);

        return to_route('bookings.index');
    }

    /**
     * Assign staff handler and machine bay to a booking.
     */
    public function assign(Booking $booking, AssignBookingRequest $request): RedirectResponse
    {
        Gate::authorize('assign', $booking);

        $userId = $request->user()?->id ? (int) $request->user()->id : null;

        $this->bookingService->assignStaffAndMachine(
            $booking,
            $request->input('assigned_staff_id'),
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

    /**
     * Update the booking workflow status.
     */
    public function updateStatus(Booking $booking, UpdateBookingStatusRequest $request): RedirectResponse
    {
        Gate::authorize('update', $booking);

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

    /**
     * Cancel or delete the specified booking.
     */
    public function destroy(Request $request, Booking $booking): RedirectResponse
    {
        Gate::authorize('delete', $booking);

        $userId = $request->user()?->id ? (int) $request->user()->id : null;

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
