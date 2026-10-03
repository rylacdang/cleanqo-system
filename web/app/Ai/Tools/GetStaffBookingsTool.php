<?php

namespace App\Ai\Tools;

use App\Http\Resources\BookingAssistantResource;
use App\Models\User;
use App\Repositories\Booking\BookingRepositoryInterface;
use Illuminate\Contracts\JsonSchema\JsonSchema;
use Laravel\Ai\Contracts\Tool;
use Laravel\Ai\Tools\Request;
use Stringable;

class GetStaffBookingsTool implements Tool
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
        return 'Staff only: list all ongoing laundry bookings across all staff, including awaiting weighing, queued, assigned, washing, drying, folding and ready for pickup. Returns stage totals and paginated live bookings. Use for ongoing work or shop-wide process questions; no booking code or customer name is required.';
    }

    /**
     * Execute the tool.
     */
    public function handle(Request $request): Stringable|string
    {
        if (! $this->user->isStaff() && ! $this->user->isAdmin()) {
            return (string) json_encode(['error' => 'Only staff can view ongoing customer bookings.']);
        }
        $page = filter_var($request['page'] ?? 1, FILTER_VALIDATE_INT);
        if ($page === false || $page < 1 || $page > 10000) {
            return (string) json_encode(['error' => 'Page must be an integer between 1 and 10000.']);
        }
        $bookings = $this->bookings->paginateForAssistant(page: $page);

        return (string) json_encode([
            'total' => $bookings->total(),
            'stages' => $this->bookings->getAssistantStatusCounts(),
            'page' => $bookings->currentPage(),
            'next_page' => $bookings->hasMorePages() ? $bookings->currentPage() + 1 : null,
            'bookings' => BookingAssistantResource::collection($bookings->items())->resolve(),
            'message' => $bookings->total() === 0 ? 'No ongoing bookings.'
                : 'These are live unfinished orders across all staff. Fetch next_page when needed; do not describe this page alone as the full list.',
        ]);
    }

    /**
     * Get the tool's schema definition.
     */
    public function schema(JsonSchema $schema): array
    {
        return [
            'page' => $schema->integer()->min(1)->max(10000)->description('Page of ongoing bookings, starting at 1.'),
        ];
    }
}
