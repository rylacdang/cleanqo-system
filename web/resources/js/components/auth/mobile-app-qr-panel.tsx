import { Download } from 'lucide-react';

export function MobileAppQrPanel() {
    return (
        <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center sm:p-10 lg:p-14">
            {/* Centered Compact QR Code Box matching sogon.png */}
            <div className="relative rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-sm sm:p-5 dark:border-slate-800 dark:bg-white">
                <svg
                    viewBox="0 0 160 160"
                    className="size-32 select-none sm:size-44 md:size-48"
                    aria-label="Scan QR code to install CleanQo mobile application"
                >
                    {/* Top-Left Finder */}
                    <rect
                        x="10"
                        y="10"
                        width="38"
                        height="38"
                        rx="4"
                        fill="#0f172a"
                    />
                    <rect
                        x="16"
                        y="16"
                        width="26"
                        height="26"
                        rx="2"
                        fill="#FFFFFF"
                    />
                    <rect
                        x="22"
                        y="22"
                        width="14"
                        height="14"
                        rx="2"
                        fill="#0f172a"
                    />

                    {/* Top-Right Finder */}
                    <rect
                        x="112"
                        y="10"
                        width="38"
                        height="38"
                        rx="4"
                        fill="#0f172a"
                    />
                    <rect
                        x="118"
                        y="16"
                        width="26"
                        height="26"
                        rx="2"
                        fill="#FFFFFF"
                    />
                    <rect
                        x="124"
                        y="22"
                        width="14"
                        height="14"
                        rx="2"
                        fill="#0f172a"
                    />

                    {/* Bottom-Left Finder */}
                    <rect
                        x="10"
                        y="112"
                        width="38"
                        height="38"
                        rx="4"
                        fill="#0f172a"
                    />
                    <rect
                        x="16"
                        y="118"
                        width="26"
                        height="26"
                        rx="2"
                        fill="#FFFFFF"
                    />
                    <rect
                        x="22"
                        y="124"
                        width="14"
                        height="14"
                        rx="2"
                        fill="#0f172a"
                    />

                    {/* Timing & Data Grid */}
                    <g fill="#0f172a">
                        <rect x="54" y="20" width="6" height="6" rx="1.5" />
                        <rect x="66" y="20" width="6" height="6" rx="1.5" />
                        <rect x="78" y="20" width="6" height="6" rx="1.5" />
                        <rect x="90" y="20" width="6" height="6" rx="1.5" />
                        <rect x="102" y="20" width="6" height="6" rx="1.5" />

                        <rect x="20" y="54" width="6" height="6" rx="1.5" />
                        <rect x="20" y="66" width="6" height="6" rx="1.5" />
                        <rect x="20" y="78" width="6" height="6" rx="1.5" />
                        <rect x="20" y="90" width="6" height="6" rx="1.5" />
                        <rect x="20" y="102" width="6" height="6" rx="1.5" />

                        {/* Modules Pattern */}
                        <rect x="54" y="32" width="6" height="6" rx="1.5" />
                        <rect x="66" y="32" width="6" height="6" rx="1.5" />
                        <rect x="90" y="32" width="6" height="6" rx="1.5" />
                        <rect x="54" y="44" width="6" height="6" rx="1.5" />
                        <rect x="78" y="44" width="6" height="6" rx="1.5" />
                        <rect x="90" y="44" width="6" height="6" rx="1.5" />
                        <rect x="102" y="44" width="6" height="6" rx="1.5" />

                        <rect x="32" y="54" width="6" height="6" rx="1.5" />
                        <rect x="44" y="54" width="6" height="6" rx="1.5" />
                        <rect x="60" y="54" width="6" height="6" rx="1.5" />
                        <rect x="94" y="54" width="6" height="6" rx="1.5" />
                        <rect x="110" y="54" width="6" height="6" rx="1.5" />
                        <rect x="122" y="54" width="6" height="6" rx="1.5" />
                        <rect x="134" y="54" width="6" height="6" rx="1.5" />

                        <rect x="32" y="66" width="6" height="6" rx="1.5" />
                        <rect x="44" y="78" width="6" height="6" rx="1.5" />
                        <rect x="110" y="66" width="6" height="6" rx="1.5" />
                        <rect x="134" y="66" width="6" height="6" rx="1.5" />
                        <rect x="122" y="78" width="6" height="6" rx="1.5" />

                        <rect x="32" y="90" width="6" height="6" rx="1.5" />
                        <rect x="44" y="102" width="6" height="6" rx="1.5" />
                        <rect x="110" y="90" width="6" height="6" rx="1.5" />
                        <rect x="134" y="90" width="6" height="6" rx="1.5" />
                        <rect x="118" y="102" width="6" height="6" rx="1.5" />

                        <rect x="54" y="112" width="6" height="6" rx="1.5" />
                        <rect x="66" y="112" width="6" height="6" rx="1.5" />
                        <rect x="90" y="112" width="6" height="6" rx="1.5" />
                        <rect x="112" y="112" width="10" height="10" rx="2" />
                        <rect x="128" y="112" width="6" height="6" rx="1.5" />
                        <rect x="140" y="112" width="6" height="6" rx="1.5" />

                        <rect x="66" y="124" width="6" height="6" rx="1.5" />
                        <rect x="78" y="124" width="6" height="6" rx="1.5" />
                        <rect x="102" y="124" width="6" height="6" rx="1.5" />
                        <rect x="124" y="124" width="6" height="6" rx="1.5" />
                        <rect x="138" y="124" width="6" height="6" rx="1.5" />

                        <rect x="54" y="136" width="6" height="6" rx="1.5" />
                        <rect x="78" y="136" width="6" height="6" rx="1.5" />
                        <rect x="90" y="136" width="6" height="6" rx="1.5" />
                        <rect x="112" y="136" width="6" height="6" rx="1.5" />
                        <rect x="130" y="136" width="16" height="10" rx="2" />
                    </g>

                    {/* Center CleanQo Brand Mark */}
                    <rect
                        x="64"
                        y="64"
                        width="32"
                        height="32"
                        rx="8"
                        fill="#FFFFFF"
                        stroke="#01B5E5"
                        strokeWidth="2.5"
                    />
                    <image
                        href="/img/cleanqo.avif"
                        x="68"
                        y="68"
                        width="24"
                        height="24"
                        preserveAspectRatio="xMidYMid meet"
                    />
                </svg>
            </div>

            {/* Minimalist Heading & Subtext */}
            <h2 className="mt-4 text-lg font-bold tracking-tight text-slate-900 sm:mt-6 sm:text-xl md:text-2xl dark:text-white">
                Scan to access mobile app
            </h2>
            <p className="mt-1 max-w-xs text-xs text-slate-500 sm:mt-1.5 sm:text-sm dark:text-slate-400">
                Scan this with our App to log in or install instantly
            </p>

            {/* Subtle APK Test Download Link */}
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
