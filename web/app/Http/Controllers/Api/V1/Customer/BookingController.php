<?php

namespace App\Http\Controllers\Api\V1\Customer;

use App\Enums\BookingStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Booking\CustomerStoreBookingRequest;
use App\Http\Requests\Booking\CustomerUpdateBookingStatusRequest;
use App\Http\Resources\BookingResource;
use App\Models\Booking;
use App\Repositories\Booking\BookingRepositoryInterface;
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
    ) {}

    /**
     * Return the authenticated customer's paginated bookings.
     */
    public function index(Request $request): JsonResponse
    {
        Gate::authorize('viewAny', Booking::class);

        $bookings = $this->bookingRepo->paginateCustomerBookings((int) $request->user()->id, (int) $request->input('per_page', 15), $request->input('status'));

        return $this->successResponse([
            'data' => BookingResource::collection($bookings),
            'current_page' => $bookings->currentPage(),
            'last_page' => $bookings->lastPage(),
            'per_page' => $bookings->perPage(),
            'total' => $bookings->total(),
        ], 'Customer bookings retrieved.');
    }

    /**
     * Create a new booking for the authenticated customer.
     */
    public function store(CustomerStoreBookingRequest $request): JsonResponse
    {
        Gate::authorize('create', Booking::class);

        $data = $request->validated();
        $user = $request->user();

        $data['customer_id'] = (int) $user->id;
        $data['customer_name'] = ! empty($data['customer_name']) ? $data['customer_name'] : $user->name;
        $data['customer_phone'] = ! empty($data['customer_phone']) ? $data['customer_phone'] : $user->profile->phone;
        $data['payment_status'] = 'unpaid';
        $data['assigned_staff_id'] = null;

        $booking = $this->intakeService->createRequest($data, (int) $user->id);
        $booking = $this->bookingRepo->findForCustomer($booking->id, (int) $user->id) ?? abort(404, 'Booking not found.');

        return $this->successResponse(new BookingResource($booking), 'Booking created successfully.', 201);
    }

    /**
     * Return a specific booking belonging to the customer.
     */
    public function show(Request $request, Booking $booking): JsonResponse
    {
        Gate::authorize('view', $booking);

        $loadedBooking = $this->bookingRepo->findForCustomer($booking->id, (int) $request->user()->id) ?? abort(404, 'Booking not found.');

        return $this->successResponse(new BookingResource($loadedBooking), 'Booking retrieved.');
    }

    /**
     * Cancel a pending booking requested by the customer.
     */
    public function cancel(Request $request, Booking $booking): JsonResponse
    {
        Gate::authorize('cancel', $booking);

        $cancelled = $this->bookingService->cancelBooking($booking, 'Cancelled by customer.', (int) $request->user()->id);
        $cancelled = $this->bookingRepo->findForCustomer($cancelled->id, (int) $request->user()->id) ?? abort(404, 'Booking not found.');

        return $this->successResponse(new BookingResource($cancelled), 'Booking cancelled successfully.');
    }

    /**
     * Advance the status of a self-service booking owned by the customer.
     */
    public function updateStatus(CustomerUpdateBookingStatusRequest $request, Booking $booking): JsonResponse
    {
        Gate::authorize('operateSelfService', $booking);

        $newStatus = BookingStatus::from($request->string('status')->toString());

        $updated = $this->bookingService->updateSelfServiceStatus($booking, $newStatus, $request->input('notes'), (int) $request->user()->id);
        $updated = $this->bookingRepo->findForCustomer($updated->id, (int) $request->user()->id) ?? abort(404, 'Booking not found.');

        return $this->successResponse(new BookingResource($updated), 'Self-service booking status updated.');
    }
}
