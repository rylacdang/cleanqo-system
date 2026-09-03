<?php

namespace App\Models;

use App\Enums\MachineCycleMode;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $machine_id
 * @property string $action
 * @property MachineCycleMode|null $cycle_mode
 * @property int|null $duration_minutes
 * @property string|null $previous_status
 * @property string|null $new_status
 * @property int|null $triggered_by_user_id
 * @property string|null $customer_name
 * @property string|null $order_reference
 * @property string|null $notes
 * @property Carbon|null $started_at
 * @property Carbon|null $completed_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable([
    'machine_id',
    'action',
    'cycle_mode',
    'duration_minutes',
    'previous_status',
    'new_status',
    'triggered_by_user_id',
    'customer_name',
    'order_reference',
    'notes',
    'started_at',
    'completed_at',
])]
class MachineLog extends Model
{
    use HasFactory;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'cycle_mode' => MachineCycleMode::class,
            'duration_minutes' => 'integer',
            'started_at' => 'datetime',
            'completed_at' => 'datetime',
        ];
    }

    /**
     * Get the machine that owns the log.
     *
     * @return BelongsTo<Machine, $this>
     */
    public function machine(): BelongsTo
    {
        return $this->belongsTo(Machine::class);
    }

    /**
     * Get the user who triggered the log action.
     *
     * @return BelongsTo<User, $this>
     */
    public function triggeredBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'triggered_by_user_id');
    }
}
