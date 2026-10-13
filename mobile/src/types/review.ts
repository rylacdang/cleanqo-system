export interface BookingReviewImage {
  id: string;
  url: string;
  mime_type: string;
  size: number;
}

export interface ReviewPhotoUpload {
  uri: string;
  name: string;
  mimeType: string;
  size: number;
  file?: Blob;
}

export interface BookingReview {
  id: number;
  booking_id: number;
  booking_code: string;
  customer_id: number;
  customer_name: string;
  rating: number;
  comment: string | null;
  images: BookingReviewImage[];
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
  images?: ReviewPhotoUpload[];
  remove_image_ids?: string[];
}

export interface BookingReviewResult {
  review: BookingReview;
  loyalty_points?: number;
  created: boolean;
}
