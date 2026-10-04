import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useRef,
    useState,
} from 'react';
import { router, usePage } from '@inertiajs/react';
import { useEcho } from '@laravel/echo-react';
import { status as operationStatus } from '@/routes/operation';

export interface OperationStatus {
    is_open: boolean;
    closed_at: string | null;
    version: number;
}
const OperationContext = createContext<OperationStatus | null>(null);

export function OperationProvider({ children }: { children: React.ReactNode }) {
    const initial = usePage<{ operation: OperationStatus | null }>().props
        .operation;
    const [operation, setOperation] = useState(initial);
    const current = useRef(initial);
    const mounted = useRef(false);
    const receive = useCallback((next: OperationStatus) => {
        if (next.version < (current.current?.version ?? -1)) return;
        const changed = next.version !== current.current?.version;
        current.current = next;
        setOperation(next);
        if (
            changed &&
            /bookings|machines|dashboard/.test(window.location.pathname)
        )
            router.reload();
    }, []);
    useEffect(() => {
        if (initial) receive(initial);
    }, [initial, receive]);
    const refresh = useCallback(
        async (reloadData = false) => {
            try {
                const response = await fetch(operationStatus.url(), {
                    headers: { Accept: 'application/json' },
                });
                if (response.ok && mounted.current) {
                    const next = (await response.json())
                        .data as OperationStatus;
                    const changed = next.version !== current.current?.version;
                    receive(next);
                    if (
                        reloadData &&
                        !changed &&
                        /bookings|machines|dashboard/.test(
                            window.location.pathname,
                        )
                    )
                        router.reload();
                }
            } catch {
                /* Keep the last authoritative state until connectivity returns. */
            }
        },
        [receive],
    );
    const { channel } = useEcho(
        'operation',
        '.operation.status.changed',
        (next: OperationStatus) => {
            receive(next);
            void refresh();
        },
        [receive, refresh],
    );
    useEffect(() => {
        mounted.current = true;
        void refresh();
        const onVisible = () => {
            if (document.visibilityState === 'visible') void refresh(true);
        };
        channel()?.subscribed(onVisible);
        window.addEventListener('focus', onVisible);
        window.addEventListener('online', onVisible);
        document.addEventListener('visibilitychange', onVisible);
        const interval = window.setInterval(() => {
            if (document.visibilityState === 'visible') void refresh();
        }, 30000);
        return () => {
            mounted.current = false;
            clearInterval(interval);
            window.removeEventListener('focus', onVisible);
            window.removeEventListener('online', onVisible);
            document.removeEventListener('visibilitychange', onVisible);
        };
    }, [channel, refresh]);
    return (
        <OperationContext.Provider value={operation}>
            {children}
        </OperationContext.Provider>
    );
}

export function useOperation() {
    return useContext(OperationContext);
}
