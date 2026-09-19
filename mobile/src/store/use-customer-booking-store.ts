import { create } from 'zustand';
import { bookingService } from '@/services/booking';
import {
  Booking,
  BookingStatus,
  CustomerBookingCreatePayload,
  PaginatedBookings,
} from '@/types/booking';

interface CustomerBookingState {
  bookings: Booking[];
  selectedBooking: Booking | null;
  activeBooking: Booking | null;
  pagination: Omit<PaginatedBookings, 'data'> | null;
  isLoading: boolean;
  isLoadingMore: boolean;
  hasMore: boolean;
  isMutating: boolean;
  error: string | null;

  loadBookings: (status?: string, perPage?: number) => Promise<void>;
  loadMoreBookings: (status?: string) => Promise<void>;
  loadBooking: (id: number) => Promise<Booking>;
  createBooking: (payload: CustomerBookingCreatePayload) => Promise<Booking>;
  cancelBooking: (id: number) => Promise<Booking>;
  advanceBookingStatus: (id: number, nextStatus: BookingStatus, notes?: string) => Promise<Booking>;
  clearError: () => void;
}

const isNonCompleted = (booking: Booking): boolean => {
  return booking.status !== 'completed' && booking.status !== 'cancelled';
};

const findActiveBooking = (bookings: Booking[] = []): Booking | null => {
  return bookings.find(isNonCompleted) ?? null;
};

const replaceOrPrepend = (bookings: Booking[] = [], updated: Booking): Booking[] => {
  const list = bookings ?? [];
  const index = list.findIndex((b) => b.id === updated.id);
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
  return 'Unable to complete the booking request.';
};

export const useCustomerBookingStore = create<CustomerBookingState>((set) => ({
  bookings: [],
  selectedBooking: null,
  activeBooking: null,
  pagination: null,
  isLoading: false,
  isLoadingMore: false,
  hasMore: true,
  isMutating: false,
  error: null,

  /**
   * Fetch the first page of customer bookings.
   */
  loadBookings: async (status?: string, perPage = 15) => {
    set({ isLoading: true, error: null });
    try {
      const result = await bookingService.getCustomerBookings(perPage, 1, status);
      const list = Array.isArray(result) ? result : Array.isArray(result?.data) ? result.data : [];

      const pagination = Array.isArray(result)
        ? null
        : {
            current_page: result?.current_page ?? 1,
            last_page: result?.last_page ?? 1,
            per_page: result?.per_page ?? perPage,
            total: result?.total ?? list.length,
          };

      const hasMore = pagination ? pagination.current_page < pagination.last_page : false;
      const activeBooking = findActiveBooking(list);

      set({
        bookings: list,
        activeBooking,
        pagination,
        hasMore,
        isLoading: false,
        isLoadingMore: false,
      });
    } catch (error) {
      set({ isLoading: false, error: getErrorMessage(error) });
      throw error;
    }
  },

  /**
   * Load subsequent pages of customer bookings.
   */
  loadMoreBookings: async (status?: string) => {
    const { isLoading, isLoadingMore, pagination, bookings } = useCustomerBookingStore.getState();
    if (isLoading || isLoadingMore) return;
    if (pagination && pagination.current_page >= pagination.last_page) return;

    const nextPage = (pagination?.current_page ?? 1) + 1;
    const perPage = pagination?.per_page ?? 15;

    set({ isLoadingMore: true, error: null });
    try {
      const result = await bookingService.getCustomerBookings(perPage, nextPage, status);
      const newList = Array.isArray(result)
        ? result
        : Array.isArray(result?.data)
          ? result.data
          : [];

      const existingIds = new Set(bookings.map((b) => b.id));
      const filtered = newList.filter((b) => !existingIds.has(b.id));
      const combined = [...bookings, ...filtered];

      const updatedPagination = Array.isArray(result)
        ? null
        : {
            current_page: result?.current_page ?? nextPage,
            last_page: result?.last_page ?? nextPage,
            per_page: result?.per_page ?? perPage,
            total: result?.total ?? combined.length,
          };

      const hasMore = updatedPagination
        ? updatedPagination.current_page < updatedPagination.last_page
        : false;

      set({
        bookings: combined,
        activeBooking: findActiveBooking(combined),
        pagination: updatedPagination,
        hasMore,
        isLoadingMore: false,
      });
    } catch (error) {
      set({ isLoadingMore: false, error: getErrorMessage(error) });
      throw error;
    }
  },

  /**
   * Load and select one customer booking detail.
   */
  loadBooking: async (id: number) => {
    set({ isLoading: true, error: null });
    try {
      const booking = await bookingService.getCustomerBooking(id);
      set((state) => {
        const updatedList = replaceOrPrepend(state.bookings, booking);
        return {
          selectedBooking: booking,
          bookings: updatedList,
          activeBooking: findActiveBooking(updatedList),
          isLoading: false,
        };
      });
      return booking;
    } catch (error) {
      set({ isLoading: false, error: getErrorMessage(error) });
      throw error;
    }
  },

  /**
   * Submit a new customer laundry booking.
   */
  createBooking: async (payload) => {
    set({ isMutating: true, error: null });
    try {
      const created = await bookingService.createCustomerBooking(payload);
      set((state) => {
        const updatedList = replaceOrPrepend(state.bookings, created);
        return {
          bookings: updatedList,
          activeBooking: findActiveBooking(updatedList),
          isMutating: false,
        };
      });
      return created;
    } catch (error) {
      set({ isMutating: false, error: getErrorMessage(error) });
      throw error;
    }
  },

  /**
   * Cancel an unassigned/pending customer booking.
   */
  cancelBooking: async (id) => {
    set({ isMutating: true, error: null });
    try {
      const cancelled = await bookingService.cancelCustomerBooking(id);
      set((state) => {
        const updatedList = replaceOrPrepend(state.bookings, cancelled);
        return {
          bookings: updatedList,
          selectedBooking: state.selectedBooking?.id === id ? cancelled : state.selectedBooking,
          activeBooking: findActiveBooking(updatedList),
          isMutating: false,
        };
      });
      return cancelled;
    } catch (error) {
      set({ isMutating: false, error: getErrorMessage(error) });
      throw error;
    }
  },

  /**
   * Advance self-service booking status by customer.
   */
  advanceBookingStatus: async (id, nextStatus, notes) => {
    set({ isMutating: true, error: null });
    try {
      const updated = await bookingService.updateCustomerBookingStatus(id, {
        status: nextStatus,
        notes,
      });
      set((state) => {
        const updatedList = replaceOrPrepend(state.bookings, updated);
        return {
          bookings: updatedList,
          selectedBooking: state.selectedBooking?.id === id ? updated : state.selectedBooking,
          activeBooking: findActiveBooking(updatedList),
          isMutating: false,
        };
      });
      return updated;
    } catch (error) {
      set({ isMutating: false, error: getErrorMessage(error) });
      throw error;
    }
  },

  clearError: () => set({ error: null }),
}));
