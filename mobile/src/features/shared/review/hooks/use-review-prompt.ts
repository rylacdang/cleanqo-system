import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { useAuthStore } from '@/store/use-auth-store';
import { useCustomerBookingStore } from '@/store/use-customer-booking-store';
import { storage } from '@/utils/storage';
import type { Booking } from '@/types/booking';

export function useReviewPrompt() {
  const userId = useAuthStore((state) => state.user?.id);
  const [booking, setBooking] = useState<Booking | null>(null);
  const visit = useRef({ active: false, shown: false });

  useFocusEffect(
    useCallback(() => {
      const currentVisit = { active: true, shown: false };

      visit.current = currentVisit;

      let checking = false;
      let changed = false;

      const check = async () => {
        if (!userId || !currentVisit.active || currentVisit.shown) return;

        if (checking) {
          changed = true;

          return;
        }

        checking = true;
        changed = false;

        try {
          const state = useCustomerBookingStore.getState();

          if (state.loadedKey !== 'history' || state.isLoading || state.isRefreshing) return;

          const candidates = state.bookings.filter(
            (item) => item.customer_id === userId && item.can_review && !item.review,
          );

          for (const candidate of candidates) {
            const seen = await storage.hasSeenReviewPrompt(userId, candidate.id);

            if (!currentVisit.active || currentVisit.shown) return;

            if (seen) continue;

            const latest = useCustomerBookingStore
              .getState()
              .bookings.find((item) => item.id === candidate.id);

            if (!latest?.can_review || latest.review) continue;

            await storage.markReviewPromptSeen(userId, candidate.id);

            if (!currentVisit.active || currentVisit.shown) return;

            currentVisit.shown = true;
            setBooking(latest);
            break;
          }
        } catch {
          // Skip automatic prompts if their dismissal cannot be remembered.
        } finally {
          checking = false;

          if (changed && currentVisit.active && !currentVisit.shown) void check();
        }
      };

      const unsubscribe = useCustomerBookingStore.subscribe(() => void check());

      void check();

      return () => {
        currentVisit.active = false;
        unsubscribe();
        setBooking(null);
      };
    }, [userId]),
  );

  return {
    booking: booking?.customer_id === userId ? booking : null,
    open: (item: Booking) => {
      if (!userId || item.customer_id !== userId) return;

      visit.current.shown = true;
      void storage.markReviewPromptSeen(userId, item.id).catch(() => undefined);
      setBooking(item);
    },
    close: () => setBooking(null),
  };
}
