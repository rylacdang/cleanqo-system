import { Download, Smartphone } from 'lucide-react';
import { Spinner } from '@/components/ui/spinner';
import { useMobileAppQr } from '@/hooks/use-mobile-app-qr';

export function MobileAppQrPanel() {
    const { status, qrCode } = useMobileAppQr();

    const heading = {
        loading: 'Checking mobile app',
        online: 'Scan to open CleanQo',
        offline: 'Mobile app offline',
        unavailable: 'Mobile app coming soon',
    }[status];

    return (
        <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center sm:p-10 lg:p-14">
            <div className="relative rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-sm sm:p-5 dark:border-slate-800">
                {status === 'online' && qrCode ? (
                    <img
                        src={qrCode}
                        alt="Scan the QR code to open CleanQo on your phone"
                        className="size-32 select-none sm:size-44 md:size-48"
                    />
                ) : (
                    <div className="flex size-32 items-center justify-center text-slate-400 sm:size-44 md:size-48">
                        {status === 'loading' ? (
                            <Spinner className="size-8" />
                        ) : (
                            <Smartphone
                                className="size-12"
                                aria-hidden="true"
                            />
                        )}
                    </div>
                )}
            </div>

            <div role="status" aria-live="polite">
                <h2 className="mt-4 text-lg font-bold tracking-tight text-slate-900 sm:mt-6 sm:text-xl md:text-2xl dark:text-white">
                    {heading}
                </h2>
                <p className="mt-1 max-w-xs text-xs text-slate-500 sm:mt-1.5 sm:text-sm dark:text-slate-400">
                    {status === 'online'
                        ? 'Book, track your laundry, and chat with our team.'
                        : status === 'offline'
                          ? 'The mobile app is currently unavailable. Please try again later.'
                          : status === 'loading'
                            ? 'Looking for an active mobile app connection…'
                            : 'The mobile app download will be available here soon.'}
                </p>
            </div>

            <a
                href="#"
                onClick={(e) => {
                    e.preventDefault();
                    alert(
                        'CleanQo Test Build APK download will start once linked to your test storage!',
                    );
                }}
                className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-600 transition-colors hover:border-[#01B5E5] hover:text-[#01B5E5] sm:mt-3.5 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400 dark:hover:text-[#01B5E5]"
            >
                <Download className="h-3 w-3 text-[#01B5E5]" />
                <span>Download APK for Testing</span>
            </a>
        </div>
    );
}
