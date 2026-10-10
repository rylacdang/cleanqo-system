import { useCallback, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { reviewService } from '@/services/review';
import { useAuthStore } from '@/store/use-auth-store';
import { getEcho } from '@/utils/echo';
import type { BookingReview } from '@/types/review';

export function useBookingReviews(role: 'customer' | 'staff') {
  const userId = useAuthStore((state) => state.user?.id);
  const [reviews, setReviews] = useState<BookingReview[]>([]);
  const [rating, setRating] = useState<number | undefined>();
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [failed, setFailed] = useState(false);
  const requestRevision = useRef(0);
  const pending = useRef(false);

  const load = useCallback(
    async (mode: 'replace' | 'refresh' | 'more', nextPage = 1) => {
      if (mode === 'more' && pending.current) return;

      const revision = ++requestRevision.current;
      const token = useAuthStore.getState().token;

      pending.current = true;

      if (mode === 'replace') {
        setIsLoading(true);
        setReviews([]);
      }

      if (mode === 'refresh') setRefreshing(true);

      if (mode === 'more') setLoadingMore(true);

      setFailed(false);

      try {
        const result = await reviewService.getReviews(role, nextPage, rating);

        if (revision !== requestRevision.current || useAuthStore.getState().token !== token) return;

        setReviews((previous) =>
          mode === 'more'
            ? [
                ...previous,
                ...result.data.filter((review) => !previous.some((item) => item.id === review.id)),
              ]
            : result.data,
        );
        setPage(result.current_page);
        setLastPage(result.last_page);
        setTotal(result.total);
      } catch {
        if (revision === requestRevision.current) setFailed(true);
      } finally {
        if (revision === requestRevision.current) {
          pending.current = false;
          setIsLoading(false);
          setRefreshing(false);
          setLoadingMore(false);
        }
      }
    },
    [role, rating],
  );

  useFocusEffect(
    useCallback(() => {
      if (!userId) return;

      let active = true;
      let release: (() => void) | undefined;

      const refresh = () => {
        if (active) void load('refresh');
      };

      void load('replace');

      const appState = AppState.addEventListener('change', (state) => {
        if (state === 'active') refresh();
      });

      void getEcho()
        .then((echo) => {
          if (!active) return;

          const channel = echo.private(
            role === 'staff' ? 'bookings.staff' : `App.Models.User.${userId}`,
          );

          channel.listen('.loyalty.points.updated', refresh);

          const connection = echo.connector.pusher.connection;

          connection.bind('connected', refresh);
          release = () => {
            channel.stopListening('.loyalty.points.updated', refresh);
            connection.unbind('connected', refresh);
          };
        })
        .catch(() => undefined);

      return () => {
        active = false;
        requestRevision.current++;
        pending.current = false;
        appState.remove();
        release?.();
      };
    }, [load, role, userId]),
  );

  return {
    reviews,
    rating,
    setRating,
    total,
    isLoading,
    refreshing,
    loadingMore,
    failed,
    refresh: () => load('refresh'),
    loadMore: () => (page < lastPage && !pending.current ? load('more', page + 1) : undefined),
  };
}
