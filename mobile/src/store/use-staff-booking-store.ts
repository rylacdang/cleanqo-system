import { t } from '@/localization';
import { create } from 'zustand';
import { isFresh, RefreshOptions } from '@/constants/cache';
import { bookingService } from '@/services/booking';
import { getMachineStartBlockReason } from '@/features/shared/booking/utils/machines';
import {
  Booking,
  PaginatedBookings,
  StaffBookingCreatePayload,
  StaffBookingIntakePayload,
  StaffBookingStatusPayload,
} from '@/types/booking';

interface StaffBookingState {
  queue: Booking[];
  pagination: Omit<PaginatedBookings, 'data'> | null;
  selectedBooking: Booking | null;
  isLoading: boolean;
  isRefreshing: boolean;
  isLoadingMore: boolean;
  hasMore: boolean;
  isMutating: boolean;
  error: string | null;
  lastQueueFetchedAt: number | null;
  detailFetchedAt: Record<number, number>;

  loadQueue: (
    perPage?: number,
    opts?: RefreshOptions & { preservePages?: boolean },
  ) => Promise<void>;
  loadMoreQueue: () => Promise<void>;
  loadBooking: (id: number, opts?: RefreshOptions) => Promise<Booking>;
  createWalkIn: (payload: StaffBookingCreatePayload) => Promise<Booking>;
  confirmIntake: (id: number, payload: StaffBookingIntakePayload) => Promise<Booking>;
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
  if (
    error &&
    typeof error === 'object' &&
    'errors' in error &&
    error.errors &&
    typeof error.errors === 'object'
  ) {
    const messages = Object.values(error.errors as Record<string, string[]>)
      .flat()
      .join(' ');

    if (messages) return messages;
  }

  if (error && typeof error === 'object' && 'message' in error) {
    return String(error.message);
  }

  return t('Unable to complete the booking operation.');
};

export const useStaffBookingStore = create<StaffBookingState>((set, get) => ({
  queue: [],
  pagination: null,
  selectedBooking: null,
  isLoading: false,
  isRefreshing: false,
  isLoadingMore: false,
  hasMore: true,
  isMutating: false,
  error: null,
  lastQueueFetchedAt: null,
  detailFetchedAt: {},

  /**
   * Load and replace the staff queue (page 1).
   *
   * Cache-first: revisits within STALE_TIME_MS return instantly with no
   * fetch. Stale revisits fetch silently (`isRefreshing`) so cached content
   * stays on screen — `isLoading` only flips on a true cold load.
   */
  loadQueue: async (perPage = 15, opts) => {
    const state = get();

    if (state.isLoading || state.isRefreshing || state.isLoadingMore) return;

    if (!opts?.force && state.queue.length > 0 && isFresh(state.lastQueueFetchedAt)) return;

    const silent = state.queue.length > 0;

    set(silent ? { isRefreshing: true, error: null } : { isLoading: true, error: null });

    try {
      const result = await bookingService.getStaffQueue(perPage, 1);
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

      if (opts?.preservePages && pagination) {
        const lastPage = Math.min(state.pagination?.current_page ?? 1, pagination.last_page);

        for (let page = 2; page <= lastPage; page++) {
          const next = await bookingService.getStaffQueue(perPage, page);

          queueData.push(...next.data);
          pagination.current_page = page;
        }
      }

      const hasMore = pagination ? pagination.current_page < pagination.last_page : false;

      set({
        queue: queueData,
        pagination,
        hasMore,
        isLoading: false,
        isRefreshing: false,
        isLoadingMore: false,
        lastQueueFetchedAt: Date.now(),
      });
    } catch (error) {
      set({ isLoading: false, isRefreshing: false, error: getErrorMessage(error) });

      throw error;
    }
  },

  /**
   * Load the next page of bookings and append to queue.
   */
  loadMoreQueue: async () => {
    const { isLoading, isRefreshing, isLoadingMore, pagination, queue } =
      useStaffBookingStore.getState();

    if (isLoading || isRefreshing || isLoadingMore) return;

    if (pagination && pagination.current_page >= pagination.last_page) return;

    const nextPage = (pagination?.current_page ?? 1) + 1;
    const perPage = pagination?.per_page ?? 15;

    set({ isLoadingMore: true, error: null });

    try {
      const result = await bookingService.getStaffQueue(perPage, nextPage);
      const newBookings = Array.isArray(result)
        ? result
        : Array.isArray(result?.data)
          ? result.data
          : [];

      const existingIds = new Set(queue.map((b) => b.id));
      const filteredNew = newBookings.filter((b) => !existingIds.has(b.id));

      const updatedPagination = Array.isArray(result)
        ? null
        : {
            current_page: result?.current_page ?? nextPage,
            last_page: result?.last_page ?? nextPage,
            per_page: result?.per_page ?? perPage,
            total: result?.total ?? queue.length + filteredNew.length,
          };

      const hasMore = updatedPagination
        ? updatedPagination.current_page < updatedPagination.last_page
        : false;

      set({
        queue: [...queue, ...filteredNew],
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
   * Load and select one booking.
   *
   * Cache-first: when the booking is already available from the queue (the
   * usual list -> detail push), it renders instantly and the server sync
   * happens silently unless the detail cache is fresh.
   */
  loadBooking: async (id, opts) => {
    const state = get();
    const cached =
      state.selectedBooking?.id === id
        ? state.selectedBooking
        : (state.queue.find((booking) => booking.id === id) ?? null);

    if (!opts?.force && cached && isFresh(state.detailFetchedAt[id])) return cached;

    if ((state.isLoading || state.isRefreshing) && cached) return cached;

    const silent = cached !== null;

    set(silent ? { isRefreshing: true, error: null } : { isLoading: true, error: null });

    try {
      const booking = await bookingService.getStaffBooking(id);

      set((prev) => ({
        selectedBooking: booking,
        queue: replaceBooking(prev.queue, booking),
        isLoading: false,
        isRefreshing: false,
        detailFetchedAt: { ...prev.detailFetchedAt, [id]: Date.now() },
      }));

      return booking;
    } catch (error) {
      set({ isLoading: false, isRefreshing: false, error: getErrorMessage(error) });

      throw error;
    }
  },

  /**
   * Create a walk-in booking and add it to the local queue.
   */
  createWalkIn: async (payload) => {
    set({ isMutating: true, error: null });

    try {
      const booking = await bookingService.createStaffBooking(payload);
      const now = Date.now();

      set((state) => ({
        queue: replaceBooking(state.queue, booking),
        selectedBooking: booking,
        isMutating: false,
        lastQueueFetchedAt: now,
        detailFetchedAt: { ...state.detailFetchedAt, [booking.id]: now },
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
  confirmIntake: async (id, payload) => {
    if (get().isMutating) throw new Error(t('Unable to complete the booking operation.'));

    set({ isMutating: true, error: null });

    try {
      const booking = await bookingService.confirmStaffIntake(id, payload);
      const now = Date.now();

      set((state) => ({
        queue: replaceBooking(state.queue, booking),
        selectedBooking: booking,
        isMutating: false,
        lastQueueFetchedAt: now,
        detailFetchedAt: { ...state.detailFetchedAt, [id]: now },
      }));

      return booking;
    } catch (error) {
      set({ isMutating: false, error: getErrorMessage(error) });

      throw error;
    }
  },

  claimBooking: async (id) => {
    set({ isMutating: true, error: null });

    try {
      const booking = await bookingService.claimStaffBooking(id);
      const now = Date.now();

      set((state) => ({
        queue: replaceBooking(state.queue, booking),
        selectedBooking: booking,
        isMutating: false,
        lastQueueFetchedAt: now,
        detailFetchedAt: { ...state.detailFetchedAt, [booking.id]: now },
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
    const state = get();
    const booking =
      state.selectedBooking?.id === id
        ? state.selectedBooking
        : state.queue.find((item) => item.id === id);
    const blockReason = booking ? getMachineStartBlockReason(booking, payload.status) : null;

    if (blockReason) {
      set({ error: blockReason });

      throw new Error(blockReason);
    }

    set({ isMutating: true, error: null });

    try {
      const booking = await bookingService.updateStaffBookingStatus(id, payload);
      const now = Date.now();

      set((state) => ({
        queue: replaceBooking(state.queue, booking),
        selectedBooking: booking,
        isMutating: false,
        lastQueueFetchedAt: now,
        detailFetchedAt: { ...state.detailFetchedAt, [booking.id]: now },
      }));

      return booking;
    } catch (error) {
      set({ isMutating: false, error: getErrorMessage(error) });

      throw error;
    }
  },

  clearError: () => set({ error: null }),
}));
