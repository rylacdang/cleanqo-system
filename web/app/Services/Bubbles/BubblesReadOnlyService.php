<?php

namespace App\Services\Bubbles;

use App\Ai\Tools\GetCustomerBookingsTool;
use App\Ai\Tools\GetMachineStatusTool;
use App\Ai\Tools\GetSupplyLevelsTool;
use App\Ai\Tools\LookupBookingTool;
use App\Models\User;
use App\Repositories\Booking\BookingRepositoryInterface;
use App\Services\Booking\BookingQueueService;
use Laravel\Ai\Tools\Request;

class BubblesReadOnlyService
{
    /**
     * Fetch a fresh snapshot only for unambiguous read-only questions.
     *
     * @return array{topic: string, data: array<string, mixed>}|null
     */
    public function snapshot(User $user, string $message): ?array
    {
        $events = $this->snapshotEvents($user, $message);
        iterator_to_array($events);

        return $events->getReturn();
    }

    /**
     * Yield public activity around the actual lookup, returning the same authorized snapshot.
     *
     * @return \Generator<int, array{id: string, task: string, status: string}, mixed, array{topic: string, data: array<string, mixed>}|null>
     */
    public function snapshotEvents(User $user, string $message): \Generator
    {
        $text = mb_strtolower(trim($message));

        // Speech often includes a greeting or a slightly misheard assistant name.
        // Normalize only the read-question prefix; action checks retain the full text.
        $readText = preg_replace('/\A(?:hi|hello|hey|kumusta)(?:\s+[\p{L} -]{1,24})?[,!:]\s*/u', '', $text) ?? $text;
        $readText = preg_replace('/\A(?:hi|hello|hey|kumusta)\s+(?:bubbles|babbos)\s+/u', '', $readText) ?? $readText;

        // Only explicit lookups with one reference qualify; commands and mixed requests stay with the agent.
        if ((preg_match('/\A(?:please\s+)?(?:lookup|look up|show|check|find|what is|what\'s|status of|tingnan|pakita)\b/u', $readText)
            || preg_match('/\ABKG-\d{8}-[a-z0-9]+\z/i', $readText))
            && ! preg_match('/\b(?:create|change|update|cancel|confirm|approve|assign|reserve|start|stop|pause|reopen|close|pay|set|mark|delete|remove|add|complete|finish|and|also|then|palitan|ikansela|simulan|itigil|dagdag|at)\b/u', $text)
            && preg_match_all('/\bBKG-\d{8}-[a-z0-9]+\b/i', $message, $references) === 1) {
            $code = strtoupper($references[0][0]);
            $tool = $user->isCustomer()
                ? new GetCustomerBookingsTool($user, app(BookingQueueService::class))
                : new LookupBookingTool($user, app(BookingRepositoryInterface::class));

            yield ['id' => 'lookup', 'task' => 'bookings', 'status' => 'running'];
            $data = json_decode((string) $tool->handle(new Request(['booking_code' => $code])), true, flags: JSON_THROW_ON_ERROR);
            yield ['id' => 'lookup', 'task' => 'bookings', 'status' => isset($data['error']) || ($data['success'] ?? true) === false ? 'failed' : 'completed'];

            return ['topic' => 'booking', 'data' => $data];
        }

        $read = preg_match('/^(?:please\s+)?(?:can you|could you|would you|show|list|check|tell|what|which|how many|are|is|do|does|any|may|meron|ilan|ano|alin|pakita|ipakita|tingnan|available|running low|low stock)\b/u', $readText);
        $action = preg_match('/\b(?:book|booking|intake|create|change|set|start|stop|pause|resume|reopen|close|cancel|confirm|approve|assign|reserve|prices?|cost|services?|pickup|payment|forecast|orders?|customers?|update|delete|add|remove|buy|restock|reorder|magbook|magpa|palitan|itigil|simulan|ipaayos|ikansela|idagdag|bawasan|dagdagan)\b/u', $text);

        if (! $read || $action) {
            return null;
        }

        $machine = preg_match('/\b(?:machines?|washers?|dryers?|bays?|makina)\b/u', $text)
            && preg_match('/\b(?:status|available|availability|running|reserved|completed|unloading|maintenance|out of order|free|current|bakante|tumatakbo|gumagana|lahat)\b/u', $text);
        $stock = preg_match('/\b(?:stock|inventory|running low|low on|remaining|natitira|kulang|ubos)\b/u', $text)
            && preg_match('/\b(?:items?|supplies|detergents?|softeners?|bleach|panlaba|fabcon|stock|inventory)\b/u', $text);

        if ($machine === $stock || ($stock && ! ($user->isStaff() || $user->isAdmin()))) {
            return null;
        }

        $tool = $machine ? new GetMachineStatusTool : new GetSupplyLevelsTool;
        yield ['id' => 'lookup', 'task' => $machine ? 'machines' : 'supplies', 'status' => 'running'];
        $data = json_decode((string) $tool->handle(new Request), true, flags: JSON_THROW_ON_ERROR);
        yield ['id' => 'lookup', 'task' => $machine ? 'machines' : 'supplies', 'status' => isset($data['error']) || ($data['success'] ?? true) === false ? 'failed' : 'completed'];

        return ['topic' => $machine ? 'machines' : 'stock', 'data' => $data];
    }
}
