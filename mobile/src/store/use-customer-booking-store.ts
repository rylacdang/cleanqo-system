import { t } from '@/localization';
import { create } from 'zustand';
import { isFresh, RefreshOptions } from '@/constants/cache';
import { bookingService } from '@/services/booking';
import {
  Booking,
  BookingStatus,
  CustomerBookingCreatePayload,
  PaginatedBookings,
} from '@/types/booking';

interface CustomerBookingState {
  bookings: Booking[];
  bookingsByKey: Record<string, Booking[]>;
  paginationByKey: Record<string, Omit<PaginatedBookings, 'data'> | null>;
  hasMoreByKey: Record<string, boolean>;
  selectedBooking: Booking | null;
  activeBooking: Booking | null;
  pagination: Omit<PaginatedBookings, 'data'> | null;
  isLoading: boolean;
  isRefreshing: boolean;
  isLoadingMore: boolean;
  hasMore: boolean;
  isMutating: boolean;
  error: string | null;
  /**
   * Which list key (`status ?? 'all'`) the current `bookings` array holds.
   * The laundry and history tabs share this list with different keys.
   */
  loadedKey: string | null;
  lastFetchedAt: Record<string, number>;
  detailFetchedAt: Record<number, number>;

  loadBookings: (
    status?: string,
    perPage?: number,
    opts?: RefreshOptions & { preservePages?: boolean },
  ) => Promise<void>;
  loadMoreBookings: (status?: string) => Promise<void>;
  loadBooking: (id: number, opts?: RefreshOptions) => Promise<Booking>;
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

  return t('Unable to complete the booking request.');
};

export const useCustomerBookingStore = create<CustomerBookingState>((set, get) => ({
  bookings: [],
  bookingsByKey: {},
  paginationByKey: {},
  hasMoreByKey: {},
  selectedBooking: null,
  activeBooking: null,
  pagination: null,
  isLoading: false,
  isRefreshing: false,
  isLoadingMore: false,
  hasMore: true,
  isMutating: false,
  error: null,
  loadedKey: null,
  lastFetchedAt: {},
  detailFetchedAt: {},

  /**
   * Fetch the first page of customer bookings.
   *
   * Cache-first per list key (`status ?? 'all'`): fresh revisits skip the
   * fetch entirely, stale revisits refresh silently (`isRefreshing`) so the
   * cached list stays visible. A blocking load only happens when this tab
   * has no data yet.
   */
  loadBookings: async (status: string = 'all', perPage = 15, opts) => {
    const key = status ?? 'all';
    const state = get();

    if (state.isLoading || state.isRefreshing || state.isLoadingMore) return;

    const cachedList =
      state.bookingsByKey[key] ?? (state.loadedKey === key ? state.bookings : undefined);
    const cachedPagination =
      state.paginationByKey[key] ?? (state.loadedKey === key ? state.pagination : null);
    const cachedHasMore =
      state.hasMoreByKey[key] ?? (state.loadedKey === key ? state.hasMore : true);

    // Cache-hit: if already fresh, switch visible list instantly and skip network call
    if (!opts?.force && cachedList && isFresh(state.lastFetchedAt[key])) {
      if (state.loadedKey !== key) {
        set({
          bookings: cachedList,
          activeBooking: findActiveBooking(cachedList),
          pagination: cachedPagination,
          hasMore: cachedHasMore,
          loadedKey: key,
        });
      }

      return;
    }

    const silent = Boolean(cachedList && cachedList.length > 0);

    if (cachedList && state.loadedKey !== key) {
      set({
        bookings: cachedList,
        activeBooking: findActiveBooking(cachedList),
        pagination: cachedPagination,
        hasMore: cachedHasMore,
        loadedKey: key,
        isRefreshing: silent,
        isLoading: !silent,
        error: null,
      });
    } else {
      set(silent ? { isRefreshing: true, error: null } : { isLoading: true, error: null });
    }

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

      if (opts?.preservePages && pagination) {
        const lastPage = Math.min(cachedPagination?.current_page ?? 1, pagination.last_page);

        for (let page = 2; page <= lastPage; page++) {
          const next = await bookingService.getCustomerBookings(perPage, page, status);

          list.push(...next.data);
          pagination.current_page = page;
        }
      }

      const hasMore = pagination ? pagination.current_page < pagination.last_page : false;
      const activeBooking = findActiveBooking(list);
      const now = Date.now();

      set((prev) => ({
        bookings: list,
        activeBooking,
        pagination,
        hasMore,
        isLoading: false,
        isRefreshing: false,
        isLoadingMore: false,
        loadedKey: key,
        bookingsByKey: { ...prev.bookingsByKey, [key]: list },
        paginationByKey: { ...prev.paginationByKey, [key]: pagination },
        hasMoreByKey: { ...prev.hasMoreByKey, [key]: hasMore },
        lastFetchedAt: { ...prev.lastFetchedAt, [key]: now },
      }));
    } catch (error) {
      set({ isLoading: false, isRefreshing: false, error: getErrorMessage(error) });

      throw error;
    }
  },

  /**
   * Load subsequent pages of customer bookings.
   */
  loadMoreBookings: async (status?: string) => {
    const key = status ?? 'all';
    const state = get();

    if (state.isLoading || state.isRefreshing || state.isLoadingMore) return;

    const currentPagination = state.paginationByKey[key] ?? state.pagination;
    const currentList = state.bookingsByKey[key] ?? state.bookings;

    if (currentPagination && currentPagination.current_page >= currentPagination.last_page) return;

    const nextPage = (currentPagination?.current_page ?? 1) + 1;
    const perPage = currentPagination?.per_page ?? 15;

    set({ isLoadingMore: true, error: null });

    try {
      const result = await bookingService.getCustomerBookings(perPage, nextPage, status);
      const newList = Array.isArray(result)
        ? result
        : Array.isArray(result?.data)
          ? result.data
          : [];

      const existingIds = new Set(currentList.map((b) => b.id));
      const filtered = newList.filter((b) => !existingIds.has(b.id));
      const combined = [...currentList, ...filtered];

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

      set((prev) => {
        const isCurrentView = prev.loadedKey === key;

        return {
          bookings: isCurrentView ? combined : prev.bookings,
          activeBooking: isCurrentView ? findActiveBooking(combined) : prev.activeBooking,
          pagination: isCurrentView ? updatedPagination : prev.pagination,
          hasMore: isCurrentView ? hasMore : prev.hasMore,
          bookingsByKey: { ...prev.bookingsByKey, [key]: combined },
          paginationByKey: { ...prev.paginationByKey, [key]: updatedPagination },
          hasMoreByKey: { ...prev.hasMoreByKey, [key]: hasMore },
          isLoadingMore: false,
        };
      });
    } catch (error) {
      set({ isLoadingMore: false, error: getErrorMessage(error) });

      throw error;
    }
  },

  /**
   * Load and select one customer booking detail.
   *
   * Cache-first: when the booking is already available from the list (the
   * usual list -> detail push), it renders instantly and the server sync
   * happens silently unless the detail cache is fresh.
   */
  loadBooking: async (id: number, opts) => {
    const state = get();
    let cached =
      state.selectedBooking?.id === id
        ? state.selectedBooking
        : (state.bookings.find((booking) => booking.id === id) ?? null);

    if (!cached) {
      for (const list of Object.values(state.bookingsByKey)) {
        const found = list.find((b) => b.id === id);

        if (found) {
          cached = found;
          break;
        }
      }
    }

    if (!opts?.force && cached && isFresh(state.detailFetchedAt[id])) return cached;

    if ((state.isLoading || state.isRefreshing) && cached) return cached;

    const silent = cached !== null;

    set(silent ? { isRefreshing: true, error: null } : { isLoading: true, error: null });

    try {
      const booking = await bookingService.getCustomerBooking(id);

      set((prev) => {
        const updatedList = replaceOrPrepend(prev.bookings, booking);
        const updatedBuckets: Record<string, Booking[]> = {};

        for (const [k, list] of Object.entries(prev.bookingsByKey)) {
          updatedBuckets[k] = replaceOrPrepend(list, booking);
        }

        return {
          selectedBooking: booking,
          bookings: updatedList,
          bookingsByKey: updatedBuckets,
          activeBooking: findActiveBooking(updatedList),
          isLoading: false,
          isRefreshing: false,
          detailFetchedAt: { ...prev.detailFetchedAt, [id]: Date.now() },
        };
      });

      return booking;
    } catch (error) {
      set({ isLoading: false, isRefreshing: false, error: getErrorMessage(error) });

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
      const now = Date.now();

      set((state) => {
        const updatedList = replaceOrPrepend(state.bookings, created);
        const updatedBuckets: Record<string, Booking[]> = {};

        for (const [k, list] of Object.entries(state.bookingsByKey)) {
          updatedBuckets[k] = replaceOrPrepend(list, created);
        }

        return {
          bookings: updatedList,
          bookingsByKey: updatedBuckets,
          activeBooking: findActiveBooking(updatedList),
          isMutating: false,
          lastFetchedAt: {}, // Invalidate all list timestamps so tabs refresh server state on revisit
          detailFetchedAt: { ...state.detailFetchedAt, [created.id]: now },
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
      const now = Date.now();

      set((state) => {
        const updatedList = replaceOrPrepend(state.bookings, cancelled);
        const updatedBuckets: Record<string, Booking[]> = {};

        for (const [k, list] of Object.entries(state.bookingsByKey)) {
          updatedBuckets[k] = replaceOrPrepend(list, cancelled);
        }

        return {
          bookings: updatedList,
          bookingsByKey: updatedBuckets,
          selectedBooking: state.selectedBooking?.id === id ? cancelled : state.selectedBooking,
          activeBooking: findActiveBooking(updatedList),
          isMutating: false,
          lastFetchedAt: {}, // Invalidate all list timestamps
          detailFetchedAt: { ...state.detailFetchedAt, [cancelled.id]: now },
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
      const now = Date.now();

      set((state) => {
        const updatedList = replaceOrPrepend(state.bookings, updated);
        const updatedBuckets: Record<string, Booking[]> = {};

        for (const [k, list] of Object.entries(state.bookingsByKey)) {
          updatedBuckets[k] = replaceOrPrepend(list, updated);
        }

        return {
          bookings: updatedList,
          bookingsByKey: updatedBuckets,
          selectedBooking: state.selectedBooking?.id === id ? updated : state.selectedBooking,
          activeBooking: findActiveBooking(updatedList),
          isMutating: false,
          lastFetchedAt: {}, // Invalidate all list timestamps
          detailFetchedAt: { ...state.detailFetchedAt, [updated.id]: now },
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
