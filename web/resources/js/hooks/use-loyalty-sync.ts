import { router, usePage } from '@inertiajs/react';
import { useConnectionStatus, useEcho } from '@laravel/echo-react';
import { useCallback, useEffect, useRef } from 'react';

export function useLoyaltySync() {
    const user = usePage().props.auth.user;
    const connectionStatus = useConnectionStatus();
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const refresh = useCallback(() => {
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => {
            timer.current = null;
            router.reload({
                only: ['auth', 'bookings', 'customers', 'metrics'],
                preserveErrors: true,
            });
        }, 200);
    }, []);

    useEcho(
        user.role === 'staff' || user.role === 'admin'
            ? 'bookings.staff'
            : `App.Models.User.${user.id}`,
        '.loyalty.points.updated',
        refresh,
        [refresh, user.id, user.role],
    );

    useEffect(() => {
        if (connectionStatus === 'connected') refresh();
    }, [connectionStatus, refresh]);

    useEffect(() => {
        const onVisible = () => {
            if (document.visibilityState === 'visible') refresh();
        };
        window.addEventListener('focus', onVisible);
        window.addEventListener('online', onVisible);
        document.addEventListener('visibilitychange', onVisible);
        return () => {
            window.removeEventListener('focus', onVisible);
            window.removeEventListener('online', onVisible);
            document.removeEventListener('visibilitychange', onVisible);
            if (timer.current) clearTimeout(timer.current);
        };
    }, [refresh]);
}
