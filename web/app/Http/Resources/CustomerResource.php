<?php

namespace App\Http\Resources;

use App\Models\User;
use App\Services\LoyaltyService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin User
 */
class CustomerResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'role' => $this->role->value,
            'role_label' => $this->role->label(),
            'initials' => $this->getInitials(),
            'loyalty_points' => $this->loyalty_points,
            'loyalty_priority_eligible' => $this->isCustomer() && $this->loyalty_points >= LoyaltyService::PRIORITY_THRESHOLD,
            'loyalty_priority_threshold' => LoyaltyService::PRIORITY_THRESHOLD,
            'created_at' => $this->created_at?->toIso8601String(),
            'created_at_formatted' => $this->created_at?->format('M d, Y h:i A'),
        ];
    }

    /**
     * Generate 2-letter uppercase initials from name.
     */
    protected function getInitials(): string
    {
        $words = explode(' ', trim($this->name));
        $initials = '';

        foreach (array_slice($words, 0, 2) as $w) {
            $initials .= mb_strtoupper(mb_substr($w, 0, 1));
        }

        return $initials ?: 'CU';
    }
}
