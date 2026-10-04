import { useCallback } from 'react';
import { toast } from '@/components/ui/sonner';
import { useTranslation } from '@/localization';
import { useOperationStore } from '@/store/use-operation-store';

export function useOperationGuard() {
  const { t } = useTranslation();

  return useCallback(() => {
    const status = useOperationStore.getState().status;

    if (status?.is_open === true) return true;

    toast.info(t(status ? 'Operation paused' : 'Checking operation availability'), {
      description: t(
        status
          ? 'Booking actions and machine countdowns are paused. Existing bookings and chat remain available.'
          : 'Please wait before making booking changes.',
      ),
    });

    return false;
  }, [t]);
}
