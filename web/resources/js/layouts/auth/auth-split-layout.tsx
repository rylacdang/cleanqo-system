import type { AuthLayoutProps } from '@/types';
import { MobileAppQrPanel } from '@/components/auth/mobile-app-qr-panel';

export default function AuthSplitLayout({ children }: AuthLayoutProps) {
    return (
        <div className="relative flex min-h-[100dvh] w-full items-center justify-center overflow-x-hidden bg-slate-100/70 p-3 font-sans text-slate-900 antialiased selection:bg-[#01B5E5]/20 selection:text-[#01B5E5] sm:p-6 lg:p-12 dark:bg-[#020617] dark:text-slate-100">
            {/* Ambient Organic Background Aura matching Cleanqo palette */}
            <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
                <div className="absolute -top-[15%] -left-[10%] h-[650px] w-[650px] rounded-full bg-[#01B5E5]/15 blur-[140px]" />
                <div className="absolute top-[30%] -right-[15%] h-[700px] w-[700px] rounded-full bg-sky-400/10 blur-[150px]" />
                <div className="absolute -bottom-[15%] left-[20%] h-[600px] w-[600px] rounded-full bg-cyan-500/10 blur-[140px]" />
            </div>

            {/* Central Floating Minimalist Card (Expanded size & generous breathing room) */}
            <div className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xl shadow-slate-900/10 backdrop-blur-xl sm:max-w-xl sm:rounded-3xl md:max-w-5xl md:rounded-[2.5rem] lg:rounded-[3rem] dark:border-slate-800/80 dark:bg-slate-900/95 dark:shadow-black/40">
                <div className="grid grid-cols-1 divide-y divide-slate-100 md:min-h-[580px] md:grid-cols-2 md:divide-x md:divide-y-0 lg:min-h-[640px] dark:divide-slate-800/80">
                    {/* Left Column on Desktop / Bottom on Mobile: QR Code Section */}
                    <div className="order-2 flex items-center justify-center md:order-1">
                        <MobileAppQrPanel />
                    </div>

                    {/* Right Column on Desktop / Top on Mobile: Form Section */}
                    <div className="order-1 flex flex-col justify-center p-6 sm:p-10 md:order-2 md:p-12 lg:p-16">
                        {children}
                    </div>
                </div>
            </div>
        </div>
    );
}
