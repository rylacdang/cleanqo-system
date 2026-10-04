<?php

namespace App\Http\Resources;

use App\Models\User;
use App\Services\LoyaltyService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin User
 */
class UserResource extends JsonResource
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
            'loyalty_points' => $this->loyalty_points,
            'loyalty_priority_eligible' => $this->isCustomer() && $this->loyalty_points >= LoyaltyService::PRIORITY_THRESHOLD,
            'loyalty_priority_threshold' => LoyaltyService::PRIORITY_THRESHOLD,
            'email' => $this->email,
            'phone' => $this->profile->phone,
            'avatar_path' => $this->profile->avatar_path,
            'birthday' => $this->profile->birthday?->format('Y-m-d'),
            'address_line_1' => $this->profile->address_line_1,
            'address_line_2' => $this->profile->address_line_2,
            'city' => $this->profile->city,
            'province' => $this->profile->province,
            'postal_code' => $this->profile->postal_code,
            'preferred_language' => $this->settings->preferred_language->value,
            'theme' => $this->settings->theme->value,
            'timezone' => $this->settings->timezone,
            'has_password' => ! empty($this->password),
            'role' => $this->role->value,
            'provider_name' => $this->provider_name,
            'email_verified_at' => $this->email_verified_at?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
