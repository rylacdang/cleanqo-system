<?php

namespace App\Http\Requests\BookingReview;

use Closure;
use Illuminate\Foundation\Http\FormRequest;

class StoreBookingReviewRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'rating' => ['required', 'integer', 'between:1,5'],
            'comment' => ['bail', 'nullable', 'string', 'max:1000', function (string $attribute, mixed $value, Closure $fail): void {
                if ($value !== strip_tags($value)) {
                    $fail('The comment must contain plain text only.');
                }
            }],
            'customer_id' => ['prohibited'],
            'booking_id' => ['prohibited'],
            'points' => ['prohibited'],
            'loyalty_points' => ['prohibited'],
            'type' => ['prohibited'],
            'reward_type' => ['prohibited'],
            'actor_user_id' => ['prohibited'],
        ];
    }
}
