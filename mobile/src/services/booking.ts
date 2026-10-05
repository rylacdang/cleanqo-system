import { bookingsApi } from '@/api/bookings';
import {
  Booking,
  CustomerBookingCreatePayload,
  PaginatedBookings,
  StaffBookingCreatePayload,
  StaffBookingIntakePayload,
  StaffBookingStatusPayload,
} from '@/types/booking';

export const bookingService = {
  /**
   * Load the staff queue from the backend.
   */
  async getStaffQueue(perPage = 15, page = 1): Promise<PaginatedBookings> {
    return bookingsApi.listStaff(perPage, page);
  },

  /**
   * Load one staff-visible booking.
   */
  async getStaffBooking(id: number): Promise<Booking> {
    return bookingsApi.getStaff(id);
  },

  /**
   * Resolve a booking ticket before opening staff details.
   */
  async getStaffBookingByCode(code: string): Promise<Booking> {
    return bookingsApi.getStaffByCode(code);
  },

  /**
   * Create a walk-in booking through the staff intake endpoint.
   */
  async createStaffBooking(payload: StaffBookingCreatePayload): Promise<Booking> {
    return bookingsApi.createStaff(payload);
  },

  /**
   * Claim an available drop-off booking for staff.
   */
  async confirmStaffIntake(id: number, payload: StaffBookingIntakePayload): Promise<Booking> {
    return bookingsApi.confirmIntake(id, payload);
  },

  async claimStaffBooking(id: number): Promise<Booking> {
    return bookingsApi.claimStaff(id);
  },

  /**
   * Update a booking's operational status by staff.
   */
  async updateStaffBookingStatus(id: number, payload: StaffBookingStatusPayload): Promise<Booking> {
    return bookingsApi.updateStaffStatus(id, payload);
  },

  /**
   * Load the customer's personal bookings.
   */
  async getCustomerBookings(perPage = 15, page = 1, status?: string): Promise<PaginatedBookings> {
    return bookingsApi.listCustomer(perPage, page, status);
  },

  /**
   * Load a customer-visible booking detail.
   */
  async getCustomerBooking(id: number): Promise<Booking> {
    return bookingsApi.getCustomer(id);
  },

  /**
   * Create a booking requested by the customer.
   */
  async createCustomerBooking(payload: CustomerBookingCreatePayload): Promise<Booking> {
    return bookingsApi.createCustomer(payload);
  },

  /**
   * Cancel a pending customer booking.
   */
  async cancelCustomerBooking(id: number): Promise<Booking> {
    return bookingsApi.cancelCustomer(id);
  },

  /**
   * Advance a self-service booking status by customer.
   */
  async updateCustomerBookingStatus(
    id: number,
    payload: { status: string; notes?: string },
  ): Promise<Booking> {
    return bookingsApi.updateCustomerStatus(id, payload);
  },
};
