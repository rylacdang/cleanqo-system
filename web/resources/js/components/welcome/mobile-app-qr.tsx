import { Smartphone } from 'lucide-react';
import { Spinner } from '@/components/ui/spinner';
import { useMobileAppQr } from '@/hooks/use-mobile-app-qr';

export function WelcomeMobileAppQr() {
    const { status, qrCode } = useMobileAppQr();
    const online = status === 'online' && qrCode;

    const heading = {
        loading: 'Checking mobile app',
        online: 'Scan to open CleanQo',
        offline: 'Mobile app offline',
        unavailable: 'Mobile app coming soon',
    }[status];

    return (
        <div className="flex w-full flex-col items-center gap-4 border-t border-slate-200 pt-6 text-center sm:flex-row sm:items-center sm:text-left dark:border-slate-800">
            <div className="flex size-32 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white p-2 dark:border-slate-700">
                {online ? (
                    <img
                        src={qrCode}
                        alt="Scan the QR code to open CleanQo on your phone"
                        className="size-28 select-none"
                        width={112}
                        height={112}
                    />
                ) : status === 'loading' ? (
                    <Spinner className="size-6 text-slate-400" />
                ) : (
                    <Smartphone
                        className="size-9 text-slate-400"
                        aria-hidden="true"
                    />
                )}
            </div>

            <div className="min-w-0">
                <div role="status" aria-live="polite">
                    <h3 className="text-sm font-black text-slate-900 dark:text-white">
                        {heading}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                        {status === 'online'
                            ? 'Book, track your laundry, and chat with our team.'
                            : status === 'offline'
                              ? 'The mobile app is currently unavailable. Please try again later.'
                              : status === 'loading'
                                ? 'Looking for an active mobile app connection…'
                                : 'Check back soon to open CleanQo on your phone.'}
                    </p>
                </div>
            </div>
        </div>
    );
}
