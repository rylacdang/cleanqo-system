import { apiClient } from '@/api/client';
import { ApiResponse } from '@/types/auth';
import {
  BookingReview,
  BookingReviewPayload,
  BookingReviewResult,
  PaginatedReviews,
} from '@/types/review';

export const reviewApi = {
  /**
   * Retrieve reviews visible to the customer's or staff member's account.
   */
  async listReviews(
    role: 'customer' | 'staff',
    page = 1,
    rating?: number,
  ): Promise<PaginatedReviews> {
    const response = await apiClient.get<ApiResponse<PaginatedReviews>>(`${role}/reviews`, {
      params: { page, rating, per_page: 15 },
    });

    return response.data.data;
  },

  /**
   * Submit or edit a customer review using the matching endpoint.
   */
  async saveReview(
    id: number,
    payload: BookingReviewPayload,
    editing: boolean,
  ): Promise<BookingReviewResult> {
    const url = `customer/bookings/${id}/review`;

    if (editing) {
      const response = await apiClient.patch<ApiResponse<BookingReview>>(url, payload);

      return { review: response.data.data, created: false };
    }

    const response = await apiClient.post<
      ApiResponse<{ review: BookingReview; loyalty_points: number }>
    >(url, payload);

    return { ...response.data.data, created: response.status === 201 };
  },
};
