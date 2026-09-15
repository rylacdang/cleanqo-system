import { Link } from '@inertiajs/react';
import { ArrowRight, Play, ShieldCheck, Star } from 'lucide-react';
import { dashboard, register } from '@/routes';
import type { User } from '@/types/auth';

interface HeroSectionProps {
    auth: { user: User | null };
}

export function WelcomeHero({ auth }: HeroSectionProps) {
    return (
        <section className="relative z-10 mx-auto max-w-7xl px-5 pt-32 pb-16 md:pt-40 md:pb-24">
            <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-8">
                {/* Left Column: Typography & Primary CTA */}
                <div className="flex flex-col items-start lg:col-span-7">
                    {/* Micro-Pill Eyebrow Tag */}
                    <div className="gsap-hero-eyebrow mb-6 inline-flex items-center gap-2 rounded-full border border-cyan-200/80 bg-cyan-50 px-3 py-1 shadow-xs dark:border-cyan-800/60 dark:bg-cyan-950/50">
                        <span className="relative flex h-2 w-2">
                            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#01B5E5] opacity-75" />
                            <span className="relative inline-flex h-2 w-2 rounded-full bg-[#01B5E5]" />
                        </span>
                        <span className="text-[11px] font-extrabold tracking-[0.18em] text-[#01B5E5] uppercase dark:text-cyan-400">
                            Next-Gen Laundromat Operating System
                        </span>
                    </div>

                    {/* Hero Headline */}
                    <h1 className="gsap-hero-title mb-6 text-4xl leading-[1.08] font-black tracking-tight text-slate-950 sm:text-5xl lg:text-6xl dark:text-white">
                        Fresh clothes, <br className="hidden sm:inline" />
                        zero effort.{' '}
                        <span className="mt-1 block bg-gradient-to-r from-[#01B5E5] via-[#38BDF8] to-[#0284C7] bg-clip-text text-transparent">
                            Intelligent laundry.
                        </span>
                    </h1>

                    {/* Subheadline */}
                    <p className="gsap-hero-sub mb-8 max-w-xl text-base leading-relaxed font-medium text-slate-600 sm:text-lg dark:text-slate-300">
                        Drop off your bags or wash on-site. Track live washer
                        timers to the second, customize your detergents, and
                        pick up warm, folded clothes with zero waiting in line.
                    </p>

                    {/* CTA Cluster */}
                    <div className="gsap-hero-cta mb-10 flex w-full flex-wrap items-center gap-3 sm:w-auto">
                        <Link
                            href={auth.user ? dashboard() : register()}
                            className="group inline-flex w-full items-center justify-center gap-2.5 rounded-full bg-[#01B5E5] px-6 py-3.5 text-sm font-extrabold text-white shadow-xl shadow-[#01B5E5]/25 transition-all duration-300 hover:bg-[#0284C7] active:scale-[0.98] sm:w-auto"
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
                            className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-slate-200 bg-slate-100 px-6 py-3.5 text-sm font-extrabold text-slate-800 transition-all hover:bg-slate-200 sm:w-auto dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                            <Play className="h-3.5 w-3.5 fill-current text-[#01B5E5]" />
                            <span>See Rates & Services</span>
                        </a>
                    </div>

                    {/* Social Proof Strip */}
                    <div className="gsap-hero-proof flex flex-wrap items-center gap-6 border-t border-slate-200/70 pt-6 text-xs text-slate-500 dark:border-slate-800/80 dark:text-slate-400">
                        <div className="flex items-center gap-1.5">
                            <div className="flex text-amber-400">
                                {[...Array(5)].map((_, i) => (
                                    <Star
                                        key={i}
                                        className="h-4 w-4 fill-current"
                                    />
                                ))}
                            </div>
                            <span className="text-sm font-extrabold text-slate-800 dark:text-slate-200">
                                4.9 / 5.0
                            </span>
                        </div>
                        <div className="flex items-center gap-1.5 font-bold">
                            <span className="h-2 w-2 rounded-full bg-emerald-500" />
                            <span>10,000+ Manila Loads Washed</span>
                        </div>
                        <div className="flex items-center gap-1.5 font-bold">
                            <ShieldCheck className="h-4 w-4 text-[#01B5E5]" />
                            <span>99.8% On-Time Guarantee</span>
                        </div>
                    </div>
                </div>

                {/* Right Column: Clean mockup-1b.png */}
                <div className="flex items-center justify-center lg:col-span-5">
                    <div className="gsap-hero-mockup relative w-full max-w-[340px] sm:max-w-[380px]">
                        <img
                            src="/img/mockup-1b.png"
                            alt="Cleanqo Mobile App Interface"
                            className="h-auto w-full drop-shadow-2xl select-none"
                        />
                    </div>
                </div>
            </div>
        </section>
    );
}
