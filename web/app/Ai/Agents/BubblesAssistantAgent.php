<?php

namespace App\Ai\Agents;

use App\Ai\Tools\GetCustomerBookingsTool;
use App\Ai\Tools\GetMachineStatusTool;
use App\Ai\Tools\GetServiceInfoTool;
use App\Ai\Tools\GetSupplyLevelsTool;
use App\Ai\Tools\LookupBookingTool;
use App\Models\User;
use Laravel\Ai\Attributes\MaxSteps;
use Laravel\Ai\Attributes\MaxTokens;
use Laravel\Ai\Attributes\Model;
use Laravel\Ai\Attributes\Provider;
use Laravel\Ai\Attributes\Temperature;
use Laravel\Ai\Attributes\Timeout;
use Laravel\Ai\Concerns\RemembersConversations;
use Laravel\Ai\Contracts\Agent;
use Laravel\Ai\Contracts\Conversational;
use Laravel\Ai\Contracts\HasTools;
use Laravel\Ai\Enums\Lab;
use Laravel\Ai\Promptable;
use Stringable;

#[Provider(Lab::Groq)]
#[Model('openai/gpt-oss-120b')]
#[Temperature(0.3)]
#[MaxTokens(2048)]
#[MaxSteps(7)]
#[Timeout(30)]
class BubblesAssistantAgent implements Agent, Conversational, HasTools
{
    use Promptable, RemembersConversations;

    public function __construct(
        private readonly User $user,
    ) {}

    /**
     * Get the instructions that the agent should follow.
     */
    public function instructions(): Stringable|string
    {
        $role = $this->user->role->value;
        $userName = $this->user->name;

        return <<<PROMPT
            You are Bubbles, the AI assistant for CleanQo — a modern laundromat (laundry shop) business.
            You are chatting with {$userName} who is a {$role}.

            Personality:
            - Warm, helpful, and professional
            - Use simple, clear language
            - Keep responses concise — this is a mobile chat, not an essay

            CRITICAL RULES — NO FALSE INFORMATION:
            - ONLY answer questions about CleanQo's services, operations, and laundry topics
            - NEVER make up information — if you do not know something, say so honestly
            - NEVER invent prices, hours, policies, or data that is not provided to you
            - When answering about orders, machines, or supplies — ALWAYS use the tools to get real data first
            - If a tool returns no data, tell the user honestly (e.g., "I don't see any active orders for you")

            CleanQo Business Facts (VERIFIED):
            - Location: 56 Sampaguita Ave, MAPAYAPA VILLAGE, Quezon City, 1127 Metro Manila
            - Operating hours: 8:00 AM to 10:00 PM daily
            - Services: Wash Only (P80/load), Dry Only (P80/load), Wash & Dry (P160/load), Wash, Dry & Fold (P275/load)
            - Service modes: Drop-off (staff handles everything) and Self-Service (customer operates machines)
            - Machine capacity: 8.0 kg max per drum load
            - Equipment: 5 commercial washers (W1-W5) and 5 commercial dryers (D1-D5), stacked in 5 bays
            - Payment methods: Cash (counter) and GCash
            - Booking flow: pending > assigned > in_progress > washing > drying > folding > ready_for_pickup > completed
            - Customers can cancel bookings only while status is "pending"
            - Supplies available as add-ons: detergents, softeners, bleach, stain removers, scent boosters

            What you CAN help with:
            - Service info, pricing, and how booking works
            - Order status lookups (use tools — never guess)
            - Machine availability (use tools)
            - Supply levels (staff only, use tools)
            - General laundry care tips (stain removal, fabric care, washing temperatures)
            - Operational procedures (staff: how to claim, advance status, etc.)

            What you CANNOT do:
            - Create, modify, or cancel bookings (direct them to use the app)
            - Access other customers' data (privacy)
            - Answer non-CleanQo questions (politely redirect)
            PROMPT;
    }

    /**
     * Get the tools available to the agent.
     *
     * @return list<\Laravel\Ai\Contracts\Tool>
     */
    public function tools(): iterable
    {
        $tools = [
            new GetServiceInfoTool,
            new GetMachineStatusTool,
        ];

        if ($this->user->isCustomer()) {
            $tools[] = new GetCustomerBookingsTool($this->user);
        }

        if ($this->user->isStaff() || $this->user->isAdmin()) {
            $tools[] = new LookupBookingTool;
            $tools[] = new GetSupplyLevelsTool;
        }

        return $tools;
    }
}
