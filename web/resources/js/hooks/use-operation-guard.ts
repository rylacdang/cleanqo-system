import { useCallback } from 'react';
import { gooeyToast } from 'goey-toast';
import { useOperation } from '@/hooks/use-operation';

export function useOperationGuard() {
    const operation = useOperation();

    return useCallback(() => {
        if (operation?.is_open === true) return true;

        gooeyToast.info(
            operation ? 'Operation paused' : 'Checking operation availability',
            {
                description: operation
                    ? 'Booking actions and machine countdowns are paused. Existing bookings and chat remain available.'
                    : 'Please wait before making booking changes.',
            },
        );

        return false;
    }, [operation]);
}
