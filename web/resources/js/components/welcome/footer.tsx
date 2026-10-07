import { Link } from '@inertiajs/react';
import { MapPin } from 'lucide-react';

export function WelcomeFooter() {
    return (
        <footer className="relative z-10 border-t border-slate-200 bg-white px-4 pt-10 pb-8 sm:px-5 sm:pt-14 sm:pb-10 dark:border-slate-800 dark:bg-slate-950">
            <div className="mx-auto grid max-w-7xl grid-cols-2 gap-8 border-b border-slate-200 pb-8 sm:pb-10 md:grid-cols-12 dark:border-slate-800">
                {/* Brand Column */}
                <div className="col-span-2 flex flex-col items-start md:col-span-4">
                    <Link
                        href="/"
                        className="group mb-4 flex items-center gap-2.5"
                    >
                        <img
                            src="/img/cleanqo.avif"
                            alt="CleanQo Logo"
                            className="size-8 object-contain"
                        />
                        <span className="text-base font-extrabold tracking-tight text-slate-900 dark:text-white">
                            CleanQo
                        </span>
                    </Link>
                    <p className="mb-4 max-w-sm text-xs leading-relaxed font-medium text-slate-500 dark:text-slate-400">
                        Book your laundry, follow its progress, and message the
                        team. Get help with services and booking requests from
                        Bubbles.
                    </p>
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-400">
                        <MapPin className="h-4 w-4 text-[#01B5E5]" />
                        <span>Quezon City, Metro Manila</span>
                    </div>
                </div>

                {/* Services Links */}
                <div className="col-span-1 md:col-span-2">
                    <h4 className="mb-3 text-xs font-bold tracking-wider text-slate-900 uppercase dark:text-white">
                        Services
                    </h4>
                    <ul className="space-y-2 text-xs font-medium text-slate-600 dark:text-slate-400">
                        <li>
                            <a
                                href="#services"
                                className="transition-colors hover:text-[#01B5E5]"
                            >
                                Wash Only (₱80)
                            </a>
                        </li>
                        <li>
                            <a
                                href="#services"
                                className="transition-colors hover:text-[#01B5E5]"
                            >
                                Dry Only (₱80)
                            </a>
                        </li>
                        <li>
                            <a
                                href="#services"
                                className="transition-colors hover:text-[#01B5E5]"
                            >
                                Wash & Dry (₱160)
                            </a>
                        </li>
                        <li>
                            <a
                                href="#services"
                                className="transition-colors hover:text-[#01B5E5]"
                            >
                                Wash, Dry & Fold (₱275)
                            </a>
                        </li>
                    </ul>
                </div>

                {/* Navigation Links */}
                <div className="col-span-1 md:col-span-2">
                    <h4 className="mb-3 text-xs font-bold tracking-wider text-slate-900 uppercase dark:text-white">
                        Platform
                    </h4>
                    <ul className="space-y-2 text-xs font-medium text-slate-600 dark:text-slate-400">
                        <li>
                            <a
                                href="#features"
                                className="transition-colors hover:text-[#01B5E5]"
                            >
                                Laundry Stage Tracking
                            </a>
                        </li>
                        <li>
                            <a
                                href="#features"
                                className="transition-colors hover:text-[#01B5E5]"
                            >
                                Message the Staff
                            </a>
                        </li>
                        <li>
                            <a
                                href="#app-preview"
                                className="transition-colors hover:text-[#01B5E5]"
                            >
                                Mobile App Experience
                            </a>
                        </li>
                        <li>
                            <a
                                href="#faq"
                                className="transition-colors hover:text-[#01B5E5]"
                            >
                                Help & FAQ
                            </a>
                        </li>
                    </ul>
                </div>

                {/* Operating Schedule */}
                <div className="col-span-2 md:col-span-4">
                    <h4 className="mb-3 text-xs font-bold tracking-wider text-slate-900 uppercase dark:text-white">
                        Operating Schedule
                    </h4>
                    <div className="space-y-1 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
                        <p className="font-bold text-slate-900 dark:text-white">
                            Monday – Sunday: 8:00 AM – 10:00 PM
                        </p>
                        <p className="text-[11px] text-slate-400">
                            Drop-off before noon: estimated pickup at 4:30 PM.
                        </p>
                        <div className="mt-2 flex items-center gap-1.5 border-t border-slate-200/80 pt-2 font-bold text-[#01B5E5] dark:border-slate-800">
                            <span className="h-2 w-2 shrink-0 rounded-full bg-[#01B5E5]" />
                            <span>
                                Noon or later: estimated pickup at 8 AM next
                                day.
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Bottom Row */}
            <div className="mx-auto flex max-w-7xl flex-col items-center justify-center pt-6 text-center text-xs text-slate-400 sm:flex-row sm:text-left">
                <p>
                    © {new Date().getFullYear()} CleanQo Laundromat Systems. All
                    rights reserved.
                </p>
            </div>
        </footer>
    );
}
