<?php

namespace App\Models;

use App\Enums\MachineCycleMode;
use App\Enums\MachineStatus;
use App\Policies\MachinePolicy;
use Database\Factories\MachineFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\UsePolicy;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $name
 * @property string $code
 * @property MachineStatus $status
 * @property string|float $capacity_kg
 * @property string|null $model_number
 * @property string|null $serial_number
 * @property int $wash_duration_minutes
 * @property int $dry_duration_minutes
 * @property MachineCycleMode|null $current_cycle_mode
 * @property Carbon|null $current_cycle_started_at
 * @property Carbon|null $current_cycle_ends_at
 * @property int|null $current_cycle_duration_minutes
 * @property string|null $current_customer_name
 * @property string|null $current_order_reference
 * @property string|null $current_cycle_notes
 * @property int $total_cycles_count
 * @property Carbon|null $last_maintenance_at
 * @property string|null $notes
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable([
    'name',
    'code',
    'status',
    'capacity_kg',
    'model_number',
    'serial_number',
    'wash_duration_minutes',
    'dry_duration_minutes',
    'current_cycle_mode',
    'current_cycle_started_at',
    'current_cycle_ends_at',
    'current_cycle_duration_minutes',
    'current_customer_name',
    'current_order_reference',
    'current_cycle_notes',
    'total_cycles_count',
    'last_maintenance_at',
    'notes',
])]
#[UsePolicy(MachinePolicy::class)]
class Machine extends Model
{
    /** @use HasFactory<MachineFactory> */
    use HasFactory;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'status' => MachineStatus::class,
            'current_cycle_mode' => MachineCycleMode::class,
            'capacity_kg' => 'decimal:2',
            'wash_duration_minutes' => 'integer',
            'dry_duration_minutes' => 'integer',
            'current_cycle_duration_minutes' => 'integer',
            'total_cycles_count' => 'integer',
            'current_cycle_started_at' => 'datetime',
            'current_cycle_ends_at' => 'datetime',
            'last_maintenance_at' => 'datetime',
        ];
    }

    /**
     * Get the operational logs associated with the machine.
     *
     * @return HasMany<MachineLog, $this>
     */
    public function logs(): HasMany
    {
        return $this->hasMany(MachineLog::class)->latest('id');
    }

    /**
     * Get the latest operational log.
     *
     * @return HasOne<MachineLog, $this>
     */
    public function latestLog(): HasOne
    {
        return $this->hasOne(MachineLog::class)->latestOfMany();
    }

    /**
     * Check if machine is available.
     */
    protected function isAvailable(): Attribute
    {
        return Attribute::get(fn () => $this->status === MachineStatus::AVAILABLE);
    }

    /**
     * Check if machine is reserved for a scheduled booking.
     */
    protected function isReserved(): Attribute
    {
        return Attribute::get(fn () => $this->status === MachineStatus::RESERVED);
    }

    /**
     * Check if machine is currently running a cycle.
     */
    protected function isRunning(): Attribute
    {
        return Attribute::get(fn () => $this->status === MachineStatus::RUNNING);
    }

    /**
     * Check if machine cycle has completed and needs unloading.
     */
    protected function isCompleted(): Attribute
    {
        return Attribute::get(fn () => $this->status === MachineStatus::COMPLETED);
    }

    /**
     * Check if machine is under maintenance.
     */
    protected function isMaintenance(): Attribute
    {
        return Attribute::get(fn () => $this->status === MachineStatus::MAINTENANCE);
    }

    /**
     * Check if machine is out of order.
     */
    protected function isOutOfOrder(): Attribute
    {
        return Attribute::get(fn () => $this->status === MachineStatus::OUT_OF_ORDER);
    }

    /**
     * Compute remaining seconds for active cycle.
     */
    protected function remainingSeconds(): Attribute
    {
        return Attribute::get(function () {
            if ($this->status !== MachineStatus::RUNNING || ! $this->current_cycle_ends_at) {
                return 0;
            }

            $diff = (int) now()->diffInSeconds($this->current_cycle_ends_at, false);

            return max(0, $diff);
        });
    }

    /**
     * Compute remaining minutes for active cycle.
     */
    protected function remainingMinutes(): Attribute
    {
        return Attribute::get(function () {
            if ($this->status !== MachineStatus::RUNNING || ! $this->current_cycle_ends_at) {
                return 0;
            }

            return (int) ceil($this->remaining_seconds / 60);
        });
    }

    /**
     * Get formatted human-readable remaining time.
     */
    protected function remainingFormatted(): Attribute
    {
        return Attribute::get(function () {
            if ($this->status === MachineStatus::COMPLETED) {
                return 'Finished';
            }

            if ($this->status !== MachineStatus::RUNNING || ! $this->current_cycle_ends_at) {
                return 'Idle';
            }

            $seconds = $this->remaining_seconds;
            if ($seconds <= 0) {
                return 'Finished';
            }

            $minutes = (int) floor($seconds / 60);
            $remainingSecs = $seconds % 60;

            if ($minutes > 0) {
                return sprintf('%dm %02ds', $minutes, $remainingSecs);
            }

            return sprintf('%ds', $remainingSecs);
        });
    }

    /**
     * Get cycle progress percentage from 0 to 100.
     */
    protected function progressPercentage(): Attribute
    {
        return Attribute::get(function () {
            if ($this->status === MachineStatus::COMPLETED) {
                return 100;
            }

            if ($this->status !== MachineStatus::RUNNING || ! $this->current_cycle_started_at || ! $this->current_cycle_ends_at) {
                return 0;
            }

            $totalSeconds = $this->current_cycle_started_at->diffInSeconds($this->current_cycle_ends_at);
            if ($totalSeconds <= 0) {
                return 100;
            }

            $elapsedSeconds = $this->current_cycle_started_at->diffInSeconds(now());
            $percentage = ($elapsedSeconds / $totalSeconds) * 100;

            return (int) min(100, max(0, round($percentage)));
        });
    }
}
