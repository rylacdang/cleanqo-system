import { bookingsApi } from '@/api/bookings';
import {
  Booking,
  BookingMachine,
  BookingSupplyOption,
  CustomerBookingCreatePayload,
  PaginatedBookings,
  StaffBookingCreatePayload,
  StaffBookingStatusPayload,
} from '@/types/booking';

export const bookingService = {
  /**
   * Load the staff queue from the backend.
   */
  async getStaffQueue(perPage = 15, page = 1): Promise<PaginatedBookings> {
    return bookingsApi.list(perPage, page);
  },

  /**
   * Load one staff-visible booking.
   */
  async getBooking(id: number): Promise<Booking> {
    return bookingsApi.get(id);
  },

  /**
   * Create a walk-in booking through the staff intake endpoint.
   */
  async createWalkIn(payload: StaffBookingCreatePayload): Promise<Booking> {
    return bookingsApi.create(payload);
  },

  /**
   * Claim an available drop-off booking.
   */
  async claimBooking(id: number): Promise<Booking> {
    return bookingsApi.claim(id);
  },

  /**
   * Update a booking's operational status.
   */
  async updateBookingStatus(id: number, payload: StaffBookingStatusPayload): Promise<Booking> {
    return bookingsApi.updateStatus(id, payload);
  },

  /**
   * Load machines for intake bay assignment.
   */
  async getMachines(): Promise<BookingMachine[]> {
    return bookingsApi.machines();
  },

  /**
   * Load retail inventory supplies for intake add-on selection.
   */
  async getSupplies(): Promise<BookingSupplyOption[]> {
    return bookingsApi.supplies();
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
   * Load available retail supplies for customer add-on selection.
   */
  async getCustomerSupplies(): Promise<BookingSupplyOption[]> {
    return bookingsApi.customerSupplies();
  },
};
