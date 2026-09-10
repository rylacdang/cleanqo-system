import { apiClient } from '@/api/client';
import { ApiResponse } from '@/types/auth';
import {
  Booking,
  BookingMachine,
  BookingSupplyOption,
  PaginatedBookings,
  StaffBookingCreatePayload,
  StaffBookingStatusPayload,
} from '@/types/booking';

export const bookingsApi = {
  /**
   * Retrieve unassigned drop-offs and the current staff member's bookings.
   */
  async list(perPage = 15, page = 1): Promise<PaginatedBookings> {
    const response = await apiClient.get<ApiResponse<PaginatedBookings>>('staff/bookings', {
      params: { per_page: perPage, page },
    });
    return response.data.data;
  },

  /**
   * Retrieve a booking visible to the current staff member.
   */
  async get(id: number): Promise<Booking> {
    const response = await apiClient.get<ApiResponse<Booking>>(`staff/bookings/${id}`);
    return response.data.data;
  },

  /**
   * Create a walk-in booking for the authenticated staff member.
   */
  async create(payload: StaffBookingCreatePayload): Promise<Booking> {
    const response = await apiClient.post<ApiResponse<Booking>>('staff/bookings', payload);
    return response.data.data;
  },

  /**
   * Claim an unassigned drop-off booking.
   */
  async claim(id: number): Promise<Booking> {
    const response = await apiClient.post<ApiResponse<Booking>>(`staff/bookings/${id}/claim`);
    return response.data.data;
  },

  /**
   * Move an assigned booking through an allowed operational transition.
   */
  async updateStatus(id: number, payload: StaffBookingStatusPayload): Promise<Booking> {
    const response = await apiClient.patch<ApiResponse<Booking>>(
      `staff/bookings/${id}/status`,
      payload,
    );
    return response.data.data;
  },

  /**
   * Retrieve available machines for bay assignment.
   */
  async machines(): Promise<BookingMachine[]> {
    const response =
      await apiClient.get<ApiResponse<BookingMachine[] | { machines: BookingMachine[] }>>(
        'staff/machines',
      );
    const payload = response.data.data;
    return Array.isArray(payload) ? payload : (payload?.machines ?? []);
  },

  /**
   * Retrieve available inventory supplies/detergents for walk-in intake.
   */
  async supplies(): Promise<BookingSupplyOption[]> {
    const response = await apiClient.get<ApiResponse<BookingSupplyOption[]>>('staff/supplies');
    return response.data.data;
  },
};
