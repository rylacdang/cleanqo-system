import { apiClient } from '@/api/client';
import { ApiResponse } from '@/types/auth';
import {
  Booking,
  CustomerBookingCreatePayload,
  PaginatedBookings,
  StaffBookingCreatePayload,
  StaffBookingIntakePayload,
  StaffBookingStatusPayload,
} from '@/types/booking';

export const bookingsApi = {
  /**
   * Retrieve unassigned drop-offs and the current staff member's bookings.
   */
  async listStaff(perPage = 15, page = 1): Promise<PaginatedBookings> {
    const response = await apiClient.get<ApiResponse<PaginatedBookings>>('staff/bookings', {
      params: { per_page: perPage, page },
    });

    return response.data.data;
  },

  /**
   * Retrieve a booking visible to the current staff member.
   */
  async getStaff(id: number): Promise<Booking> {
    const response = await apiClient.get<ApiResponse<Booking>>(`staff/bookings/${id}`);

    return response.data.data;
  },

  /**
   * Retrieve a staff-visible booking by its ticket code.
   */
  async getStaffByCode(code: string): Promise<Booking> {
    const response = await apiClient.get<ApiResponse<Booking>>(
      `staff/bookings/code/${encodeURIComponent(code)}`,
    );

    return response.data.data;
  },

  /**
   * Create a walk-in booking for the authenticated staff member.
   */
  async createStaff(payload: StaffBookingCreatePayload): Promise<Booking> {
    const response = await apiClient.post<ApiResponse<Booking>>('staff/bookings', payload);

    return response.data.data;
  },

  /**
   * Claim an unassigned drop-off booking for staff.
   */
  async confirmIntake(id: number, payload: StaffBookingIntakePayload): Promise<Booking> {
    const response = await apiClient.patch<ApiResponse<Booking>>(
      `staff/bookings/${id}/intake`,
      payload,
    );

    return response.data.data;
  },

  async claimStaff(id: number): Promise<Booking> {
    const response = await apiClient.post<ApiResponse<Booking>>(`staff/bookings/${id}/claim`);

    return response.data.data;
  },

  /**
   * Move an assigned booking through an allowed operational transition by staff.
   */
  async updateStaffStatus(id: number, payload: StaffBookingStatusPayload): Promise<Booking> {
    const response = await apiClient.patch<ApiResponse<Booking>>(
      `staff/bookings/${id}/status`,
      payload,
    );

    return response.data.data;
  },

  /**
   * Retrieve the current customer's bookings with optional status filter.
   */
  async listCustomer(perPage = 15, page = 1, status?: string): Promise<PaginatedBookings> {
    const response = await apiClient.get<ApiResponse<PaginatedBookings>>('customer/bookings', {
      params: { per_page: perPage, page, status },
    });

    return response.data.data;
  },

  /**
   * Retrieve one booking belonging to the customer.
   */
  async getCustomer(id: number): Promise<Booking> {
    const response = await apiClient.get<ApiResponse<Booking>>(`customer/bookings/${id}`);

    return response.data.data;
  },

  /**
   * Create a booking for the authenticated customer.
   */
  async createCustomer(payload: CustomerBookingCreatePayload): Promise<Booking> {
    const response = await apiClient.post<ApiResponse<Booking>>('customer/bookings', payload);

    return response.data.data;
  },

  /**
   * Cancel an unassigned/pending customer booking.
   */
  async cancelCustomer(id: number): Promise<Booking> {
    const response = await apiClient.post<ApiResponse<Booking>>(`customer/bookings/${id}/cancel`);

    return response.data.data;
  },

  /**
   * Update self-service booking status by customer.
   */
  async updateCustomerStatus(
    id: number,
    payload: { status: string; notes?: string },
  ): Promise<Booking> {
    const response = await apiClient.patch<ApiResponse<Booking>>(
      `customer/bookings/${id}/status`,
      payload,
    );

    return response.data.data;
  },
};
