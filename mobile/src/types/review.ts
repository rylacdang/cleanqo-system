export interface BookingReview {
  id: number;
  booking_id: number;
  booking_code: string;
  customer_id: number;
  customer_name: string;
  rating: number;
  comment: string | null;
  points_awarded: number;
  created_at: string | null;
  updated_at: string | null;
}

export interface PaginatedReviews {
  data: BookingReview[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

export interface BookingReviewPayload {
  rating: number;
  comment: string | null;
}

export interface BookingReviewResult {
  review: BookingReview;
  loyalty_points?: number;
  created: boolean;
}
