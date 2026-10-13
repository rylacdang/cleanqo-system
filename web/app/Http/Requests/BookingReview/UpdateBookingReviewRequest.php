<?php

namespace App\Http\Requests\BookingReview;

class UpdateBookingReviewRequest extends StoreBookingReviewRequest
{
    /**
     * Validate photo removal identifiers when editing a review.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return array_replace(parent::rules(), [
            'remove_image_ids' => ['sometimes', 'array', 'max:5'],
            'remove_image_ids.*' => ['required', 'uuid', 'distinct'],
        ]);
    }
}
