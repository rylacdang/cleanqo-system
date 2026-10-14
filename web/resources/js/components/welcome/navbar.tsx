import { Link } from '@inertiajs/react';
import { ArrowRight, ArrowUpRight, Menu, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { dashboard, login } from '@/routes';
// import { register } from '@/routes';
import type { User } from '@/types/auth';

interface NavbarProps {
    auth: { user: User | null };
}

export function WelcomeNavbar({ auth }: NavbarProps) {
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [isScrolled, setIsScrolled] = useState(false);

    useEffect(() => {
        const handleScroll = () => {
            setIsScrolled(window.scrollY > 20);
        };
        window.addEventListener('scroll', handleScroll, { passive: true });
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    return (
        <header className="gsap-navbar fixed inset-x-0 top-3 z-50 mx-auto w-[94%] max-w-5xl sm:top-4 sm:w-[92%]">
            <div
                className={`flex items-center justify-between rounded-full px-3.5 py-2 transition-all duration-300 sm:px-6 sm:py-2.5 ${
                    isScrolled
                        ? 'border border-slate-200/80 bg-white/90 shadow-lg shadow-slate-900/5 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-900/90 dark:shadow-black/30'
                        : 'border border-slate-200/60 bg-white/80 shadow-xs backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-900/80'
                }`}
            >
                {/* Brand Logo - Clean with no background on icon */}
                <Link
                    href="/"
                    className="group flex items-center gap-2 sm:gap-2.5"
                >
                    <img
                        src="/img/cleanqo.avif"
                        alt="CleanQo Logo"
                        className="size-7 object-contain transition-transform duration-200 group-hover:scale-105 sm:size-8"
                    />
                    <span className="text-sm font-extrabold tracking-tight text-slate-900 sm:text-base dark:text-white">
                        CleanQo
                    </span>
                </Link>

                {/* Desktop Navigation Links */}
                <nav className="hidden items-center gap-1 text-xs font-bold text-slate-600 md:flex dark:text-slate-300">
                    <a
                        href="#features"
                        className="rounded-full px-3.5 py-1.5 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white"
                    >
                        Features
                    </a>
                    <a
                        href="#services"
                        className="rounded-full px-3.5 py-1.5 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white"
                    >
                        Pricing
                    </a>
                    <a
                        href="#app-preview"
                        className="rounded-full px-3.5 py-1.5 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white"
                    >
                        App
                    </a>
                    <a
                        href="#how-it-works"
                        className="rounded-full px-3.5 py-1.5 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white"
                    >
                        How It Works
                    </a>
                    <a
                        href="#faq"
                        className="rounded-full px-3.5 py-1.5 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white"
                    >
                        FAQ
                    </a>
                </nav>

                {/* Auth Controls */}
                <div className="flex items-center gap-2">
                    {auth.user ? (
                        <Link
                            href={dashboard()}
                            className="inline-flex items-center gap-1 rounded-full bg-slate-900 px-3 py-1.5 text-[11px] font-bold text-white shadow-xs transition-all hover:bg-slate-800 active:scale-[0.98] sm:gap-1.5 sm:px-4 sm:py-2 sm:text-xs dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100"
                        >
                            <span>Dashboard</span>
                            <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                    ) : (
                        <>
                            <Link
                                href={login()}
                                className="hidden px-3 py-1.5 text-xs font-bold text-slate-700 transition-colors hover:text-[#01B5E5] sm:inline-flex dark:text-slate-200"
                            >
                                Log in
                            </Link>
                            <Link
                                href={login()}
                                className="inline-flex items-center gap-1.5 rounded-full bg-[#01B5E5] px-3 py-1.5 text-[11px] font-bold text-white shadow-md shadow-[#01B5E5]/20 transition-all hover:bg-[#0284C7] active:scale-[0.98] sm:px-4 sm:py-2 sm:text-xs"
                            >
                                <span>Get Started</span>
                                <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                        </>
                    )}

                    {/* Mobile Menu Toggle */}
                    <button
                        type="button"
                        onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                        className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-700 md:hidden dark:bg-slate-800 dark:text-slate-200"
                        aria-label="Toggle Navigation Menu"
                    >
                        {mobileMenuOpen ? (
                            <X className="h-4 w-4" />
                        ) : (
                            <Menu className="h-4 w-4" />
                        )}
                    </button>
                </div>
            </div>

            {/* Mobile Dropdown Menu */}
            {mobileMenuOpen && (
                <div className="animate-in fade-in slide-in-from-top-2 mt-2 rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-xl backdrop-blur-2xl duration-200 md:hidden dark:border-slate-800 dark:bg-slate-900/95">
                    <nav className="flex flex-col gap-1 text-sm font-semibold">
                        <a
                            href="#features"
                            onClick={() => setMobileMenuOpen(false)}
                            className="rounded-xl px-3 py-2 text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                            Features
                        </a>
                        <a
                            href="#services"
                            onClick={() => setMobileMenuOpen(false)}
                            className="rounded-xl px-3 py-2 text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                            Pricing
                        </a>
                        <a
                            href="#app-preview"
                            onClick={() => setMobileMenuOpen(false)}
                            className="rounded-xl px-3 py-2 text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                            App
                        </a>
                        <a
                            href="#how-it-works"
                            onClick={() => setMobileMenuOpen(false)}
                            className="rounded-xl px-3 py-2 text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                            How It Works
                        </a>
                        <a
                            href="#faq"
                            onClick={() => setMobileMenuOpen(false)}
                            className="rounded-xl px-3 py-2 text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                            FAQ
                        </a>
                    </nav>

                    <div className="mt-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                        {auth.user ? (
                            <Link
                                href={dashboard()}
                                className="block rounded-xl bg-slate-900 py-2.5 text-center text-xs font-bold text-white dark:bg-white dark:text-slate-950"
                            >
                                Go to Dashboard
                            </Link>
                        ) : (
                            <div className="flex flex-col gap-2">
                                <Link
                                    href={login()}
                                    className="py-2 text-center text-xs font-bold text-slate-700 dark:text-slate-300"
                                >
                                    Log in
                                </Link>
                                <Link
                                    href={login()}
                                    className="rounded-xl bg-[#01B5E5] py-2.5 text-center text-xs font-bold text-white shadow-md shadow-[#01B5E5]/20"
                                >
                                    Get Started
                                </Link>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </header>
    );
}
