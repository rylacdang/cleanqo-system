<?php

namespace App\Models;

use App\Enums\MachineCycleMode;
use App\Enums\MachineStatus;
use App\Enums\MachineType;
use App\Policies\MachinePolicy;
use Database\Factories\MachineFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\UsePolicy;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Carbon;

/**
 * @property MachineStatus $status
 * @property Carbon|null $current_cycle_started_at
 * @property Carbon|null $current_cycle_ends_at
 * @property Carbon|null $paused_at
 * @property int|null $paused_remaining_seconds
 */
#[Fillable([
    'name',
    'code',
    'type',
    'stack_position',
    'stack_bay',
    'status',
    'capacity_kg',
    'model_number',
    'serial_number',
    'duration_minutes',
    'wash_duration_minutes',
    'dry_duration_minutes',
    'current_cycle_mode',
    'paused_at',
    'paused_remaining_seconds',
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
            'type' => MachineType::class,
            'status' => MachineStatus::class,
            'current_cycle_mode' => MachineCycleMode::class,
            'paused_at' => 'datetime',
            'paused_remaining_seconds' => 'integer',
            'capacity_kg' => 'decimal:2',
            'duration_minutes' => 'integer',
            'stack_bay' => 'integer',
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
            if ($this->status === MachineStatus::PAUSED) {
                return $this->paused_remaining_seconds ?? 0;
            }
            if ($this->status !== MachineStatus::RUNNING || ! $this->current_cycle_ends_at) {
                return 0;
            }

            $diff = (int) ceil(now()->diffInSeconds($this->current_cycle_ends_at, false));

            return max(0, $diff);
        });
    }

    /**
     * Compute remaining minutes for active cycle.
     */
    protected function remainingMinutes(): Attribute
    {
        return Attribute::get(function () {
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

            if (! in_array($this->status, [MachineStatus::RUNNING, MachineStatus::PAUSED], true) || ($this->status === MachineStatus::RUNNING && ! $this->current_cycle_ends_at)) {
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

            if (! in_array($this->status, [MachineStatus::RUNNING, MachineStatus::PAUSED], true) || ! $this->current_cycle_started_at || ! $this->current_cycle_ends_at) {
                return 0;
            }

            $totalSeconds = $this->current_cycle_started_at->diffInSeconds($this->current_cycle_ends_at);
            if ($totalSeconds <= 0) {
                return 100;
            }

            $elapsedSeconds = $this->current_cycle_started_at->diffInSeconds($this->status === MachineStatus::PAUSED ? $this->paused_at : now());
            $percentage = ($elapsedSeconds / $totalSeconds) * 100;

            return (int) min(100, max(0, round($percentage)));
        });
    }

    /**
     * Check if machine is a washer.
     */
    public function isWasher(): bool
    {
        return $this->type === MachineType::WASHER;
    }

    /**
     * Check if machine is a dryer.
     */
    public function isDryer(): bool
    {
        return $this->type === MachineType::DRYER;
    }

    /**
     * Backward-compatible accessor and mutator for wash duration in minutes.
     */
    protected function washDurationMinutes(): Attribute
    {
        return Attribute::make(
            get: fn () => $this->isWasher() ? $this->duration_minutes : null,
            set: fn ($value) => $value !== null ? ['duration_minutes' => (int) $value] : [],
        );
    }

    /**
     * Backward-compatible accessor and mutator for dry duration in minutes.
     */
    protected function dryDurationMinutes(): Attribute
    {
        return Attribute::make(
            get: fn () => $this->isDryer() ? $this->duration_minutes : null,
            set: fn ($value) => $value !== null ? ['duration_minutes' => (int) $value] : [],
        );
    }

    /**
     * Scope query to only washers.
     *
     * @param  Builder<Machine>  $query
     */
    public function scopeWashers(Builder $query): void
    {
        $query->where('type', MachineType::WASHER);
    }

    /**
     * Scope query to only dryers.
     *
     * @param  Builder<Machine>  $query
     */
    public function scopeDryers(Builder $query): void
    {
        $query->where('type', MachineType::DRYER);
    }

    /**
     * Scope query to a specific stack bay (1 to 5).
     *
     * @param  Builder<Machine>  $query
     */
    public function scopeBay(Builder $query, int $bay): void
    {
        $query->where('stack_bay', $bay);
    }
}
