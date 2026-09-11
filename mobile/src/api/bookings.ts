import { apiClient } from '@/api/client';
import { ApiResponse } from '@/types/auth';
import {
  Booking,
  BookingMachine,
  BookingSupplyOption,
  CustomerBookingCreatePayload,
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
        'machines',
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

  /**
   * Retrieve the current customer's bookings.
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
   * Retrieve in-stock retail supplies for customer add-ons.
   */
  async customerSupplies(): Promise<BookingSupplyOption[]> {
    const response = await apiClient.get<ApiResponse<BookingSupplyOption[]>>('customer/supplies');
    return response.data.data;
  },
};
