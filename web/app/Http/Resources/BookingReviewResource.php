<?php

namespace App\Http\Resources;

use App\Models\BookingReview;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin BookingReview
 */
class BookingReviewResource extends JsonResource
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
            'booking_id' => $this->booking_id,
            'booking_code' => $this->whenLoaded('booking', fn () => $this->booking?->booking_code),
            'customer_id' => $this->customer_id,
            'customer_name' => $this->whenLoaded('customer', fn () => $this->customer?->name),
            'rating' => $this->rating,
            'comment' => $this->comment,
            'images' => array_map(fn (array $image): array => [
                'id' => $image['id'],
                'url' => $request->getSchemeAndHttpHost().route(
                    $request->is('api/*') ? 'api.review-images.show' : 'review-images.show',
                    ['booking' => $this->booking_id, 'image' => $image['id']],
                    false,
                ),
                'mime_type' => $image['mime_type'],
                'size' => $image['size'],
            ], $this->images ?? []),
            'points_awarded' => $this->whenLoaded('loyaltyTransaction', fn () => $this->loyaltyTransaction->points ?? 0),
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}
