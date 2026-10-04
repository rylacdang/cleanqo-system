<?php

namespace App\Http\Resources;

use App\Models\OperationStatus;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin OperationStatus
 */
class OperationStatusResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'is_open' => $this->is_open,
            'closed_at' => $this->closed_at?->toISOString(),
            'version' => $this->version,
        ];
    }
}
