import { Link } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';
import { login } from '@/routes';

export function WelcomeCta() {
    return (
        <section
            id="cta"
            className="relative z-10 mx-auto max-w-6xl px-4 py-12 sm:px-5 sm:py-16"
        >
            <div className="gsap-cta-card relative flex flex-col items-center justify-between gap-8 overflow-hidden rounded-3xl border border-slate-800 bg-slate-950 p-6 text-white shadow-xl sm:p-10 md:flex-row md:p-14">
                {/* Subtle, soft ambient glow filter (light & thin) */}
                <div className="pointer-events-none absolute -right-8 -bottom-8 h-80 w-80 rounded-full bg-[#01B5E5]/10 blur-3xl" />

                <div className="relative z-10 max-w-xl">
                    <div className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[10px] font-black tracking-widest text-[#38BDF8] uppercase">
                        <span>Your Next Laundry Day</span>
                    </div>
                    <h2 className="mb-3 text-2xl font-black tracking-tight text-white sm:mb-4 sm:text-4xl lg:text-5xl">
                        Ready for laundry freedom?
                    </h2>
                    <p className="mb-6 text-xs leading-relaxed font-medium text-slate-300 sm:text-sm md:text-base">
                        Use the CleanQo mobile app to book and track your
                        laundry. Administrators can log in here to manage shop
                        operations.
                    </p>
                    <div className="flex w-full flex-col items-stretch gap-3 sm:w-auto sm:flex-row sm:items-center">
                        <Link
                            href={login()}
                            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#01B5E5] px-6 text-xs font-bold text-white shadow-lg shadow-[#01B5E5]/25 transition-all hover:bg-[#0284C7] active:scale-[0.98] sm:h-12 sm:w-auto sm:px-7 sm:text-sm"
                        >
                            <span>Log in</span>
                            <ArrowRight className="h-4 w-4" />
                        </Link>
                        {/* Customer web login is unavailable.
                        <Link
                            href={login()}
                            className="inline-flex h-11 w-full items-center justify-center rounded-full border border-white/20 bg-white/10 px-6 text-xs font-bold text-white transition-all hover:bg-white/15 active:scale-[0.98] sm:h-12 sm:w-auto sm:px-7 sm:text-sm"
                        >
                            <span>Customer Log In</span>
                        </Link>
                        */}
                    </div>
                </div>

                {/* Running Action Mascot - Prominent & Dynamic */}
                <div className="gsap-cta-mascot xs:max-w-[260px] relative z-10 mt-2 flex w-full max-w-[220px] shrink-0 items-center justify-center overflow-visible sm:max-w-[320px] md:mt-0 md:w-[360px] md:max-w-none lg:w-[420px]">
                    <img
                        src="/img/mascot/dynamic-pose-action.avif"
                        alt="Bubbles carrying fresh folded laundry"
                        className="pointer-events-none h-auto w-full scale-100 object-contain drop-shadow-2xl transition-transform duration-300 select-none hover:scale-105 sm:scale-110 sm:hover:scale-125"
                    />
                </div>
            </div>
        </section>
    );
}
