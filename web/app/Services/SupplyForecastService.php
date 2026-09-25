<?php

namespace App\Services;

use App\Ai\Agents\SupplyForecastAgent;
use App\Repositories\Supply\SupplyRepositoryInterface;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;

class SupplyForecastService
{
    public function __construct(
        private readonly SupplyRepositoryInterface $supplyRepo,
    ) {}

    /**
     * Generate AI-powered restock forecast with caching, cost optimization, and quality validation.
     */
    public function generateForecast(?int $supplyId = null, int $historyDays = 90): array
    {
        $cacheKey = 'supply_forecast:'.($supplyId ?? 'all');

        return Cache::remember($cacheKey, now()->addHours(6), function () use ($supplyId, $historyDays) {
            $supplies = $this->supplyRepo->getSuppliesForForecasting($supplyId);
            $consumption = $this->supplyRepo->getConsumptionHistory($historyDays, $supplyId);
            $consumptionBySupply = $consumption->groupBy('supply_id');

            [$atRisk, $safe] = $this->partitionSupplies($supplies, $consumptionBySupply);

            $safeForecasts = $safe->map(
                fn ($s) => $this->buildPhpBaselineForecast($s, $consumptionBySupply)
            )->values();

            if ($atRisk->isEmpty()) {
                $results = $supplyId !== null
                    ? $safeForecasts->all()
                    : $safeForecasts->filter(fn ($item) => ($item['urgency'] ?? 'no_data') !== 'no_data')->values()->all();

                return [
                    'forecasts' => $results,
                    'summary' => 'All supplies are at healthy stock levels. No restocking action needed at this time.',
                ];
            }

            try {
                $prompt = $this->buildHybridPrompt($atRisk, $consumptionBySupply, $historyDays);
                $response = (new SupplyForecastAgent)->prompt($prompt);

                $rawForecasts = is_array($response['forecasts'] ?? null) ? $response['forecasts'] : [];
                $aiForecasts = $this->validateAndRepair(
                    $rawForecasts,
                    $atRisk,
                    $consumptionBySupply
                );

                $summary = (string) ($response['summary'] ?? 'Restock forecast generated successfully.');
            } catch (\Throwable $e) {
                Log::warning('Supply forecast AI call failed, using PHP baseline.', [
                    'error' => $e->getMessage(),
                ]);

                $aiForecasts = $atRisk->map(
                    fn ($s) => $this->buildPhpBaselineForecast($s, $consumptionBySupply)
                )->values()->all();

                $summary = 'Forecast generated using historical averages (AI temporarily unavailable).';
            }

            $allForecasts = array_merge($aiForecasts, $safeForecasts->all());

            // Only return items with actual forecast results (exclude no_data when querying all)
            $actionableForecasts = $supplyId !== null
                ? $allForecasts
                : array_values(array_filter(
                    $allForecasts,
                    fn ($item) => ($item['urgency'] ?? 'no_data') !== 'no_data'
                ));

            return [
                'forecasts' => $actionableForecasts,
                'summary' => $summary,
            ];
        });
    }

    /**
     * Clear cached forecast to force a fresh AI call on next request.
     */
    public function clearForecastCache(?int $supplyId = null): void
    {
        Cache::forget('supply_forecast:'.($supplyId ?? 'all'));
    }

    /**
     * Partition supplies into at-risk (needs AI) and safe (static PHP forecast).
     *
     * @return array{0: Collection, 1: Collection}
     */
    private function partitionSupplies(Collection $supplies, \Illuminate\Support\Collection $consumptionBySupply): array
    {
        $atRisk = new Collection();
        $safe = new Collection();

        foreach ($supplies as $supply) {
            if ($supply->stock <= $supply->min_stock_alert) {
                $atRisk->push($supply);
                continue;
            }

            $history = $consumptionBySupply->get($supply->id, collect());
            $activeDays = $history->count();
            $avgDaily = $activeDays > 0
                ? $history->sum('total_quantity') / $activeDays
                : 0;

            if ($avgDaily > 0 && ($supply->stock / $avgDaily) <= 30) {
                $atRisk->push($supply);
            } else {
                $safe->push($supply);
            }
        }

        return [$atRisk, $safe];
    }

    /**
     * Build hybrid prompt: 90-day aggregates + last 14 days of actual daily values.
     */
    private function buildHybridPrompt(Collection $atRiskSupplies, \Illuminate\Support\Collection $consumptionBySupply, int $historyDays): string
    {
        $today = Carbon::now()->toDateString();
        $fourteenDaysAgo = Carbon::now()->subDays(14);

        $compressed = $atRiskSupplies->map(function ($supply) use ($consumptionBySupply, $historyDays, $fourteenDaysAgo) {
            $history = $consumptionBySupply->get($supply->id, collect());
            $activeDays = $history->count();
            $totalConsumed = (int) $history->sum('total_quantity');
            $avgDaily = $activeDays > 0 ? round($totalConsumed / $activeDays, 2) : 0;

            $recent7d = $history->filter(fn ($h) => Carbon::parse($h->consumption_date)->gte(now()->subDays(7)));
            $prior7d = $history->filter(fn ($h) =>
                Carbon::parse($h->consumption_date)->gte(now()->subDays(14)) &&
                Carbon::parse($h->consumption_date)->lt(now()->subDays(7))
            );

            $recent7dAvg = $recent7d->count() > 0 ? round($recent7d->sum('total_quantity') / $recent7d->count(), 2) : 0;
            $prior7dAvg = $prior7d->count() > 0 ? round($prior7d->sum('total_quantity') / $prior7d->count(), 2) : 0;

            $trend = 'stable';
            if ($prior7dAvg > 0) {
                if ($recent7dAvg > $prior7dAvg * 1.15) {
                    $trend = 'increasing';
                } elseif ($recent7dAvg < $prior7dAvg * 0.85) {
                    $trend = 'decreasing';
                }
            }

            $last14Days = $history
                ->filter(fn ($h) => Carbon::parse($h->consumption_date)->gte($fourteenDaysAgo))
                ->map(fn ($h) => ['date' => $h->consumption_date, 'qty' => (int) $h->total_quantity])
                ->values()
                ->all();

            return [
                'id' => $supply->id,
                'name' => $supply->name,
                'category' => $supply->category->value,
                'current_stock' => $supply->stock,
                'unit' => $supply->unit,
                'min_stock_alert' => $supply->min_stock_alert,
                'avg_daily_usage_90d' => $avgDaily,
                'total_consumed_90d' => $totalConsumed,
                'active_days_90d' => $activeDays,
                'trend' => $trend,
                'recent_7d_avg' => $recent7dAvg,
                'prior_7d_avg' => $prior7dAvg,
                'last_14_days' => $last14Days,
            ];
        });

        return sprintf(
            "Today's date: %s\nAnalysis period: Last %d days\nAt-risk supplies requiring forecast (%d of total inventory):\n%s",
            $today,
            $historyDays,
            $compressed->count(),
            json_encode($compressed->values()->all(), JSON_PRETTY_PRINT)
        );
    }

    /**
     * Validate AI response and repair inaccuracies using PHP math as ground truth.
     *
     * @return array<int, array<string, mixed>>
     */
    private function validateAndRepair(array $aiForecasts, Collection $atRiskSupplies, \Illuminate\Support\Collection $consumptionBySupply): array
    {
        $validated = [];

        foreach ($atRiskSupplies as $supply) {
            $aiForecast = collect($aiForecasts)->firstWhere('supply_id', $supply->id);

            if (! $aiForecast) {
                $validated[] = $this->buildPhpBaselineForecast($supply, $consumptionBySupply);
                continue;
            }

            $history = $consumptionBySupply->get($supply->id, collect());
            $activeDays = $history->count();
            $avgDaily = $activeDays > 0
                ? $history->sum('total_quantity') / $activeDays
                : 0;
            $phpDays = $avgDaily > 0 ? round($supply->stock / $avgDaily, 1) : null;

            $aiDays = isset($aiForecast['estimated_days_until_stockout']) && is_numeric($aiForecast['estimated_days_until_stockout'])
                ? (float) $aiForecast['estimated_days_until_stockout']
                : null;

            if ($phpDays !== null && $aiDays !== null && $phpDays > 0) {
                $deviation = abs($aiDays - $phpDays) / $phpDays;
                if ($deviation > 0.30) {
                    $aiForecast['estimated_days_until_stockout'] = $phpDays;
                }
            }

            $aiForecast['urgency'] = $this->computeUrgency(
                $aiForecast['estimated_days_until_stockout'] ?? null
            );

            $validated[] = $aiForecast;
        }

        return $validated;
    }

    /**
     * Build a PHP-computed baseline forecast (no AI needed).
     */
    private function buildPhpBaselineForecast(mixed $supply, \Illuminate\Support\Collection $consumptionBySupply): array
    {
        $history = $consumptionBySupply->get($supply->id, collect());
        $activeDays = $history->count();
        $avgDaily = $activeDays > 0
            ? round($history->sum('total_quantity') / $activeDays, 2)
            : 0.0;

        $daysUntilStockout = $avgDaily > 0 ? round($supply->stock / $avgDaily, 1) : null;
        $urgency = $this->computeUrgency($daysUntilStockout);

        $restockDate = null;
        $restockQty = null;
        if ($avgDaily > 0 && $daysUntilStockout !== null) {
            $daysToAlert = ($supply->stock - $supply->min_stock_alert) / $avgDaily;
            $restockDate = Carbon::now()->addDays(max((int) $daysToAlert - 3, 0))->toDateString();
            $restockQty = (int) ceil($avgDaily * 30);
        }

        $recommendation = match (true) {
            $activeDays === 0 => 'No consumption history available for this supply.',
            $urgency === 'critical' => 'Immediate restocking required — stock will run out within 3 days.',
            $urgency === 'urgent' => 'Restocking needed soon — stock is running low.',
            $urgency === 'normal' => 'Schedule restocking within the next two weeks.',
            default => 'Stock levels are healthy. No restocking action needed.',
        };

        return [
            'supply_id' => $supply->id,
            'supply_name' => $supply->name,
            'category' => $supply->category->value,
            'current_stock' => (int) $supply->stock,
            'unit' => $supply->unit,
            'min_stock_alert' => (int) $supply->min_stock_alert,
            'avg_daily_usage' => $avgDaily,
            'estimated_days_until_stockout' => $daysUntilStockout,
            'recommended_restock_date' => $restockDate,
            'suggested_restock_quantity' => $restockQty,
            'urgency' => $urgency,
            'recommendation' => $recommendation,
        ];
    }

    /**
     * Compute deterministic urgency level from days until stockout.
     */
    private function computeUrgency(?float $days): string
    {
        if ($days === null) {
            return 'no_data';
        }

        return match (true) {
            $days < 3 => 'critical',
            $days <= 7 => 'urgent',
            $days <= 14 => 'normal',
            default => 'safe',
        };
    }
}
