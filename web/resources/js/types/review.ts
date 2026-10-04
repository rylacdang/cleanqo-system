export interface BookingReviewItem {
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
