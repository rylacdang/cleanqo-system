import { reviewApi } from '@/api/review';
import { BookingReviewPayload, BookingReviewResult, PaginatedReviews } from '@/types/review';

export const reviewService = {
  /**
   * Load the reviews available to the current role.
   */
  async getReviews(
    role: 'customer' | 'staff',
    page = 1,
    rating?: number,
  ): Promise<PaginatedReviews> {
    return reviewApi.listReviews(role, page, rating);
  },

  /**
   * Save the customer's rating and optional comment.
   */
  async saveReview(
    id: number,
    payload: BookingReviewPayload,
    editing: boolean,
  ): Promise<BookingReviewResult> {
    return reviewApi.saveReview(id, payload, editing);
  },
};
