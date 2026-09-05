import { create } from 'zustand';
import { bookingService } from '@/services/booking';
import {
  Booking,
  PaginatedBookings,
  StaffBookingCreatePayload,
  StaffBookingStatusPayload,
} from '@/types/booking';

interface StaffBookingState {
  queue: Booking[];
  pagination: Omit<PaginatedBookings, 'data'> | null;
  selectedBooking: Booking | null;
  isLoading: boolean;
  isMutating: boolean;
  error: string | null;

  loadQueue: (perPage?: number) => Promise<void>;
  loadBooking: (id: number) => Promise<Booking>;
  createWalkIn: (payload: StaffBookingCreatePayload) => Promise<Booking>;
  claimBooking: (id: number) => Promise<Booking>;
  updateStatus: (id: number, payload: StaffBookingStatusPayload) => Promise<Booking>;
  clearError: () => void;
}

const replaceBooking = (bookings: Booking[] = [], updated: Booking): Booking[] => {
  const list = bookings ?? [];
  const index = list.findIndex((booking) => booking.id === updated.id);
  if (index === -1) {
    return [updated, ...list];
  }

  const next = [...list];
  next[index] = updated;
  return next;
};

const getErrorMessage = (error: unknown): string => {
  if (error && typeof error === 'object' && 'message' in error) {
    return String(error.message);
  }

  return 'Unable to complete the booking operation.';
};

export const useStaffBookingStore = create<StaffBookingState>((set) => ({
  queue: [],
  pagination: null,
  selectedBooking: null,
  isLoading: false,
  isMutating: false,
  error: null,

  /**
   * Load and replace the staff queue.
   */
  loadQueue: async (perPage = 15) => {
    set({ isLoading: true, error: null });
    try {
      const result = await bookingService.getStaffQueue(perPage);
      const queueData = Array.isArray(result)
        ? result
        : Array.isArray(result?.data)
          ? result.data
          : [];
      const pagination = Array.isArray(result)
        ? null
        : {
            current_page: result?.current_page ?? 1,
            last_page: result?.last_page ?? 1,
            per_page: result?.per_page ?? perPage,
            total: result?.total ?? queueData.length,
          };
      set({ queue: queueData, pagination, isLoading: false });
    } catch (error) {
      set({ isLoading: false, error: getErrorMessage(error) });
      throw error;
    }
  },

  /**
   * Load and select one booking.
   */
  loadBooking: async (id) => {
    set({ isLoading: true, error: null });
    try {
      const booking = await bookingService.getBooking(id);
      set((state) => ({
        selectedBooking: booking,
        queue: replaceBooking(state.queue, booking),
        isLoading: false,
      }));
      return booking;
    } catch (error) {
      set({ isLoading: false, error: getErrorMessage(error) });
      throw error;
    }
  },

  /**
   * Create a walk-in booking and add it to the local queue.
   */
  createWalkIn: async (payload) => {
    set({ isMutating: true, error: null });
    try {
      const booking = await bookingService.createWalkIn(payload);
      set((state) => ({
        queue: replaceBooking(state.queue, booking),
        selectedBooking: booking,
        isMutating: false,
      }));
      return booking;
    } catch (error) {
      set({ isMutating: false, error: getErrorMessage(error) });
      throw error;
    }
  },

  /**
   * Claim a booking and update local state with the server response.
   */
  claimBooking: async (id) => {
    set({ isMutating: true, error: null });
    try {
      const booking = await bookingService.claimBooking(id);
      set((state) => ({
        queue: replaceBooking(state.queue, booking),
        selectedBooking: booking,
        isMutating: false,
      }));
      return booking;
    } catch (error) {
      set({ isMutating: false, error: getErrorMessage(error) });
      throw error;
    }
  },

  /**
   * Update status and preserve the server's authoritative booking state.
   */
  updateStatus: async (id, payload) => {
    set({ isMutating: true, error: null });
    try {
      const booking = await bookingService.updateBookingStatus(id, payload);
      set((state) => ({
        queue: replaceBooking(state.queue, booking),
        selectedBooking: booking,
        isMutating: false,
      }));
      return booking;
    } catch (error) {
      set({ isMutating: false, error: getErrorMessage(error) });
      throw error;
    }
  },

  clearError: () => set({ error: null }),
}));
