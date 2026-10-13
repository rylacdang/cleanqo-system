import { useEffect, useState } from 'react';
import { qr } from '@/routes/mobile-app';

type MobileAppQr = {
    status: 'loading' | 'online' | 'offline' | 'unavailable';
    url: string | null;
    qrCode: string | null;
};

export function useMobileAppQr() {
    const [server, setServer] = useState<MobileAppQr>({
        status: 'loading',
        url: null,
        qrCode: null,
    });

    useEffect(() => {
        const controller = new AbortController();
        let timer: ReturnType<typeof setTimeout>;

        async function refresh() {
            let unavailable = false;

            try {
                if (document.visibilityState === 'visible') {
                    const response = await fetch(qr.url(), {
                        headers: { Accept: 'application/json' },
                        cache: 'no-store',
                        signal: controller.signal,
                    });

                    if (!response.ok)
                        throw new Error('Unable to check mobile app');

                    const data = (await response.json()) as MobileAppQr;
                    unavailable = data.status === 'unavailable';
                    if (!controller.signal.aborted) setServer(data);
                }
            } catch {
                if (!controller.signal.aborted) {
                    setServer({ status: 'offline', url: null, qrCode: null });
                }
            }

            if (!controller.signal.aborted && !unavailable) {
                timer = setTimeout(() => void refresh(), 5000);
            }
        }

        void refresh();

        return () => {
            controller.abort();
            clearTimeout(timer);
        };
    }, []);

    return server;
}
