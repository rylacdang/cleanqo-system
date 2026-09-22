import { Link } from '@inertiajs/react';
import { ArrowRight, Play, ShieldCheck, Star } from 'lucide-react';
import { dashboard, register } from '@/routes';
import type { User } from '@/types/auth';

interface HeroSectionProps {
    auth: { user: User | null };
}

export function WelcomeHero({ auth }: HeroSectionProps) {
    return (
        <section className="relative z-10 mx-auto max-w-7xl px-4 pt-28 pb-12 sm:px-5 sm:pt-36 sm:pb-20 md:pt-40 md:pb-24">
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-8">
                {/* Left Column: Typography & Primary CTA */}
                <div className="flex flex-col items-start lg:col-span-7">
                    {/* Micro-Pill Eyebrow Tag */}
                    <div className="gsap-hero-eyebrow mb-5 inline-flex items-center gap-2 rounded-full border border-cyan-200/80 bg-cyan-50 px-2.5 py-1 shadow-xs sm:mb-6 sm:px-3 dark:border-cyan-800/60 dark:bg-cyan-950/50">
                        <span className="relative flex h-2 w-2">
                            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#01B5E5] opacity-75" />
                            <span className="relative inline-flex h-2 w-2 rounded-full bg-[#01B5E5]" />
                        </span>
                        <span className="text-[10px] font-extrabold tracking-[0.12em] text-[#01B5E5] uppercase sm:text-[11px] sm:tracking-[0.18em] dark:text-cyan-400">
                            Next-Gen Laundromat Operating System
                        </span>
                    </div>

                    {/* Hero Headline */}
                    <h1 className="gsap-hero-title mb-5 text-3xl leading-[1.12] font-black tracking-tight text-slate-950 sm:mb-6 sm:text-5xl lg:text-6xl dark:text-white">
                        Fresh clothes, <br className="hidden sm:inline" />
                        zero effort.{' '}
                        <span className="mt-1 block bg-gradient-to-r from-[#01B5E5] via-[#38BDF8] to-[#0284C7] bg-clip-text text-transparent">
                            Intelligent laundry.
                        </span>
                    </h1>

                    {/* Subheadline */}
                    <p className="gsap-hero-sub mb-7 max-w-xl text-sm leading-relaxed font-medium text-slate-600 sm:mb-8 sm:text-base md:text-lg dark:text-slate-300">
                        Drop off your bags or wash on-site. Track live washer
                        timers to the second, customize your detergents, and
                        pick up warm, folded clothes with zero waiting in line.
                    </p>

                    {/* CTA Cluster */}
                    <div className="gsap-hero-cta mb-8 flex w-full flex-col items-stretch gap-3 sm:mb-10 sm:w-auto sm:flex-row sm:items-center">
                        <Link
                            href={auth.user ? dashboard() : register()}
                            className="group inline-flex w-full items-center justify-center gap-2.5 rounded-full bg-[#01B5E5] px-5 py-3 text-xs font-extrabold text-white shadow-xl shadow-[#01B5E5]/25 transition-all duration-300 hover:bg-[#0284C7] active:scale-[0.98] sm:w-auto sm:px-6 sm:py-3.5 sm:text-sm"
                        >
                            <span>
                                {auth.user
                                    ? 'Open Live Tracker'
                                    : 'Book Your First Wash'}
                            </span>
                            <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                        </Link>

                        <a
                            href="#services"
                            className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-slate-200 bg-slate-100 px-5 py-3 text-xs font-extrabold text-slate-800 transition-all hover:bg-slate-200 sm:w-auto sm:px-6 sm:py-3.5 sm:text-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                            <Play className="h-3.5 w-3.5 fill-current text-[#01B5E5]" />
                            <span>See Rates & Services</span>
                        </a>
                    </div>

                    {/* Social Proof Strip */}
                    <div className="gsap-hero-proof flex w-full items-center gap-3.5 border-t border-slate-200/70 pt-5 text-xs text-slate-500 sm:flex-wrap sm:gap-6 sm:pt-6 dark:border-slate-800/80 dark:text-slate-400">
                        {/* Star Rating */}
                        <div className="flex shrink-0 flex-col gap-1 border-r border-slate-200/80 pr-3.5 sm:flex-row sm:items-center sm:gap-2 sm:border-r-0 sm:pr-0 dark:border-slate-800">
                            <div className="flex text-amber-400">
                                {[...Array(5)].map((_, i) => (
                                    <Star
                                        key={i}
                                        className="h-3.5 w-3.5 fill-current sm:h-4 sm:w-4"
                                    />
                                ))}
                            </div>
                            <span className="text-xs font-extrabold text-slate-800 sm:text-sm dark:text-slate-200">
                                4.9 / 5.0
                            </span>
                        </div>

                        {/* Proof Badges */}
                        <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-6">
                            <div className="flex items-center gap-1.5 text-[11px] font-bold sm:text-xs">
                                <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
                                <span className="whitespace-nowrap">
                                    10,000+ Manila Loads Washed
                                </span>
                            </div>
                            <div className="flex items-center gap-1.5 text-[11px] font-bold sm:text-xs">
                                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#01B5E5] sm:h-4 sm:w-4" />
                                <span className="whitespace-nowrap">
                                    99.8% On-Time Guarantee
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right Column: Clean mockup-1b.png (Desktop Only) */}
                <div className="hidden items-center justify-center lg:col-span-5 lg:flex">
                    <div className="gsap-hero-mockup relative w-full max-w-[340px] md:max-w-[380px]">
                        <img
                            src="/img/mockup-1b.png"
                            alt="CleanQo Mobile App Interface"
                            className="h-auto w-full drop-shadow-2xl select-none"
                        />
                    </div>
                </div>
            </div>
        </section>
    );
}
