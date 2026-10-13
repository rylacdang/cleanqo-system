import { apiClient } from '@/api/client';
import { Platform } from 'react-native';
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
    const { images = [], remove_image_ids = [], ...review } = payload;

    if (images.length > 0) {
      const form = new FormData();
      form.append('rating', String(review.rating));
      form.append('comment', review.comment ?? '');
      if (editing) {
        form.append('_method', 'PATCH');
        remove_image_ids.forEach((imageId, index) => {
          form.append(`remove_image_ids[${index}]`, imageId);
        });
      }
      images.forEach((photo, index) => {
        const file =
          photo.file ??
          ({ uri: photo.uri, name: photo.name, type: photo.mimeType } as unknown as Blob);
        form.append(`images[${index}]`, file);
      });
      const response = await apiClient.post<
        ApiResponse<BookingReview | { review: BookingReview; loyalty_points: number }>
      >(url, form, {
        headers: { 'Content-Type': Platform.OS === 'web' ? undefined : 'multipart/form-data' },
        timeout: 60000,
      });
      const result = response.data.data;
      return 'review' in result
        ? { ...result, created: response.status === 201 }
        : { review: result, created: false };
    }

    if (editing) {
      const response = await apiClient.patch<ApiResponse<BookingReview>>(url, {
        ...review,
        remove_image_ids,
      });

      return { review: response.data.data, created: false };
    }

    const response = await apiClient.post<
      ApiResponse<{ review: BookingReview; loyalty_points: number }>
    >(url, review);

    return { ...response.data.data, created: response.status === 201 };
  },
};
