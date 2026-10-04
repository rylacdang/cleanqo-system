<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/**
 * @property bool $is_open
 * @property int $version
 * @property Carbon|null $closed_at
 */
#[Fillable(['is_open', 'version', 'closed_at', 'changed_by_user_id'])]
class OperationStatus extends Model
{
    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'is_open' => 'boolean',
            'version' => 'integer',
            'closed_at' => 'datetime',
        ];
    }
}
