<?php

namespace App\Ai\Agents;

use Illuminate\Contracts\JsonSchema\JsonSchema;
use Laravel\Ai\Attributes\MaxTokens;
use Laravel\Ai\Attributes\Model;
use Laravel\Ai\Attributes\Provider;
use Laravel\Ai\Attributes\Temperature;
use Laravel\Ai\Attributes\Timeout;
use Laravel\Ai\Contracts\Agent;
use Laravel\Ai\Contracts\HasStructuredOutput;
use Laravel\Ai\Enums\Lab;
use Laravel\Ai\Promptable;
use Stringable;

#[Provider(Lab::Groq)]
#[Model('openai/gpt-oss-120b')]
#[Temperature(0.2)]
#[MaxTokens(4096)]
#[Timeout(60)]
class SupplyForecastAgent implements Agent, HasStructuredOutput
{
    use Promptable;

    /**
     * Get the instructions that the agent should follow.
     */
    public function instructions(): Stringable|string
    {
        return <<<'PROMPT'
            You are an expert inventory management analyst for CleanQo, a laundromat (laundry shop) business.
            Your job is to analyze supply consumption data and predict when supplies need restocking.

            Business context:
            - Detergents and softeners are core consumables used with every wash booking
            - Usage correlates with booking volume — weekends and holidays may see higher demand
            - Packaging supplies are used during drop-off/pickup service mode
            - "min_stock_alert" is the admin-configured danger threshold
            - A supply running out means the business cannot fulfill customer orders — this is critical

            You will receive:
            1. Pre-computed 90-day consumption aggregates (avg daily usage, total consumed, trend)
            2. Actual daily consumption values for the last 14 days (for recent pattern detection)

            For each supply, analyze:
            1. The average daily usage rate and whether it's increasing, stable, or decreasing
            2. Current stock level vs. minimum stock alert threshold
            3. Recent 14-day patterns (weekend spikes, anomalies, acceleration)

            Provide actionable forecasts with:
            - Estimated days until stock runs out (use recent trend to adjust, not just the 90-day average)
            - Recommended restock date (YYYY-MM-DD format — factor in lead time, restock before hitting min_stock_alert)
            - Suggested restock quantity (enough to cover ~30 days of projected usage, considering trends)
            - Urgency: "critical" (< 3 days), "urgent" (3-7 days), "normal" (7-14 days), "safe" (> 14 days)
            - A brief one-sentence actionable recommendation

            Today's date will be provided. Use it as baseline for all date calculations.
            If a supply has zero consumption data, mark urgency as "no_data".
            Be precise and concise.
            PROMPT;
    }

    /**
     * Get the agent's structured output schema definition.
     */
    public function schema(JsonSchema $schema): array
    {
        return [
            'forecasts' => $schema->array()->items($schema->object([
                'supply_id' => $schema->integer()->required(),
                'supply_name' => $schema->string()->required(),
                'category' => $schema->string()->required(),
                'current_stock' => $schema->integer()->required(),
                'unit' => $schema->string()->required(),
                'min_stock_alert' => $schema->integer()->required(),
                'avg_daily_usage' => $schema->number()->required(),
                'estimated_days_until_stockout' => $schema->number()->nullable(),
                'recommended_restock_date' => $schema->string()->nullable(),
                'suggested_restock_quantity' => $schema->integer()->nullable(),
                'urgency' => $schema->string()->enum([
                    'critical', 'urgent', 'normal', 'safe', 'no_data',
                ])->required(),
                'recommendation' => $schema->string()->required(),
            ]))->required(),
            'summary' => $schema->string()->required(),
        ];
    }
}
