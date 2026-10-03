<?php

namespace App\Services\Booking;

use App\Enums\BookingServiceMode;
use App\Enums\BookingServiceType;
use Illuminate\Support\Carbon;
use Illuminate\Validation\ValidationException;

class BookingCalculator
{
    /**
     * Resolve weight (kg) and number of loads from the incoming data.
     */
    public function resolveWeightAndLoads(array $data): array
    {
        $weightKg = isset($data['weight_kg']) ? (float) $data['weight_kg'] : 8.00;
        $loadsCount = isset($data['loads_count'])
            ? (int) $data['loads_count']
            : max(1, (int) ceil($weightKg / 8.00));

        if (! is_finite($weightKg) || $weightKg < 0.5 || $weightKg > 100) {
            throw ValidationException::withMessages(['weight_kg' => 'Weight must be between 0.5 and 100 kg.']);
        }
        if (abs($weightKg - round($weightKg, 2)) > 0.000001) {
            throw ValidationException::withMessages(['weight_kg' => 'Use up to two decimal places.']);
        }
        if ((isset($data['loads_count']) && filter_var($data['loads_count'], FILTER_VALIDATE_INT) === false) || $loadsCount < (int) ceil($weightKg / 8) || $loadsCount > 20) {
            throw ValidationException::withMessages(['loads_count' => 'Loads must cover the measured weight and cannot exceed 20.']);
        }

        return [$weightKg, $loadsCount];
    }

    /**
     * Calculate the estimated pickup time based on service mode and time of day.
     */
    public function calculateEstimatedPickup(BookingServiceType $serviceType, BookingServiceMode|string|null $serviceMode = null, ?Carbon $bookingTime = null): Carbon
    {
        $time = $bookingTime ? $bookingTime->copy() : Carbon::now();

        $mode = $serviceMode instanceof BookingServiceMode
            ? $serviceMode
            : (is_string($serviceMode) ? BookingServiceMode::tryFrom($serviceMode) : null);

        $isSelfService = $mode ? $mode->isSelfService() : $serviceType->isSelfService();

        if ($isSelfService) {
            return $time->addMinutes($serviceType->defaultDurationMinutes());
        }

        // Drop-off logic (Scheduled pickup: 4:30 PM same day if morning, 8:00 AM next day if afternoon)
        if ($time->hour < 12) {
            return $time->copy()->setTime(16, 30, 0);
        }

        return $time->copy()->addDay()->setTime(8, 0, 0);
    }
}
