import { router } from '@inertiajs/react';
import { useEffect } from 'react';
import { gooeyToast } from 'goey-toast';
import type { FlashToast } from '@/types/ui';

const defaultTitles: Record<FlashToast['type'], string> = {
    success: 'Success',
    error: 'Error',
    warning: 'Warning',
    info: 'Notice',
};

export function useFlashToast(): void {
    useEffect(() => {
        return router.on('flash', (event) => {
            const flash = (event as CustomEvent).detail?.flash;
            const data = flash?.toast as FlashToast | undefined;

            if (!data) {
                return;
            }

            const title =
                data.title || defaultTitles[data.type] || 'Notification';
            const description = data.description || data.message;

            gooeyToast[data.type](title, {
                description,
            });
        });
    }, []);
}
