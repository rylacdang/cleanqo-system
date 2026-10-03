<?php

namespace App\Ai\Tools;

use App\Http\Resources\BookingAssistantResource;
use App\Models\User;
use App\Repositories\Booking\BookingRepositoryInterface;
use Illuminate\Contracts\JsonSchema\JsonSchema;
use Laravel\Ai\Contracts\Tool;
use Laravel\Ai\Tools\Request;
use Stringable;

class LookupBookingTool implements Tool
{
    public function __construct(
        private readonly User $user,
        private readonly BookingRepositoryInterface $bookings
    ) {}

    /**
     * Get the description of the tool's purpose.
     */
    public function description(): Stringable|string
    {
        return 'Staff only: look up a booking by booking code OR customer name, including partial names. Use customer_name when staff asks about John Doe or any named customer; never require a booking code. Name searches return paginated matching bookings, with active orders first.';
    }

    /**
     * Execute the tool.
     */
    public function handle(Request $request): Stringable|string
    {
        if (! $this->user->isStaff() && ! $this->user->isAdmin()) {
            return (string) json_encode(['error' => 'Only staff can look up customer bookings.']);
        }

        $code = trim((string) ($request['booking_code'] ?? ''));
        $name = trim((string) ($request['customer_name'] ?? ''));
        if ($code === '' && mb_strlen($name) < 2) {
            return (string) json_encode(['error' => 'Provide a booking code or a customer name of at least two characters.']);
        }
        if (mb_strlen($code) > 128 || mb_strlen($name) > 255) {
            return (string) json_encode(['error' => 'The booking code or customer name is too long.']);
        }
        if ($code !== '') {
            $booking = $this->bookings->findForAssistantByCode($code);

            return (string) json_encode($booking
                ? (new BookingAssistantResource($booking))->resolve()
                : ['error' => "No booking found with code: {$code}"]);
        }

        $page = filter_var($request['page'] ?? 1, FILTER_VALIDATE_INT);
        if ($page === false || $page < 1 || $page > 10000) {
            return (string) json_encode(['error' => 'Page must be an integer between 1 and 10000.']);
        }
        $matches = $this->bookings->paginateForAssistant($name, false, $page);

        return (string) json_encode([
            'customer_name' => $name,
            'total' => $matches->total(),
            'page' => $matches->currentPage(),
            'next_page' => $matches->hasMorePages() ? $matches->currentPage() + 1 : null,
            'bookings' => BookingAssistantResource::collection($matches->items())->resolve(),
            'message' => $matches->total() === 0 ? 'No matching bookings found.'
                : 'Show the matching bookings. If there are multiple orders, ask which one using the customer name, service and booking date; do not require a code.',
        ]);
    }

    /**
     * Get the tool's schema definition.
     */
    public function schema(JsonSchema $schema): array
    {
        return [
            'booking_code' => $schema->string()
                ->description('Optional booking reference code. Omit when searching by customer name.'),
            'customer_name' => $schema->string()
                ->description('Customer full or partial name, e.g. John Doe. Provide this OR booking_code.'),
            'page' => $schema->integer()->min(1)->max(10000)->description('Result page, starting at 1.'),
        ];
    }
}
