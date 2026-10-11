<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class BubblesStatusResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return collect($this->resource)->only([
            'success', 'kind', 'code', 'previous_status', 'status', 'allowed_actions', 'effects',
        ])->all();
    }
}
