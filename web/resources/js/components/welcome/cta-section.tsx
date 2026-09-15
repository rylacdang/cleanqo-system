import { Link } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';
import { login, register } from '@/routes';

export function WelcomeCta() {
    return (
        <section
            id="cta"
            className="relative z-10 mx-auto max-w-6xl px-5 py-16"
        >
            <div className="gsap-cta-card relative flex flex-col items-center justify-between gap-8 overflow-hidden rounded-3xl border border-slate-800 bg-slate-950 p-8 text-white shadow-xl sm:p-14 md:flex-row">
                {/* Subtle, soft ambient glow filter (light & thin) */}
                <div className="pointer-events-none absolute -right-8 -bottom-8 h-80 w-80 rounded-full bg-[#01B5E5]/10 blur-3xl" />

                <div className="relative z-10 max-w-xl">
                    <div className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[10px] font-black tracking-widest text-[#38BDF8] uppercase">
                        <span>Fast Intake In Progress</span>
                    </div>
                    <h2 className="mb-4 text-3xl font-black tracking-tight text-white sm:text-4xl lg:text-5xl">
                        Ready for laundry freedom?
                    </h2>
                    <p className="mb-6 text-sm leading-relaxed font-medium text-slate-300 sm:text-base">
                        Experience clean, warm, perfectly folded laundry without
                        losing your weekends. Drop off your load or book on-site
                        in seconds.
                    </p>
                    <div className="flex flex-wrap items-center gap-3">
                        <Link
                            href={register()}
                            className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#01B5E5] px-7 text-sm font-bold text-white shadow-lg shadow-[#01B5E5]/25 transition-all hover:bg-[#0284C7] active:scale-[0.98]"
                        >
                            <span>Get Started Now</span>
                            <ArrowRight className="h-4 w-4" />
                        </Link>
                        <Link
                            href={login()}
                            className="inline-flex h-12 items-center justify-center rounded-full border border-white/20 bg-white/10 px-7 text-sm font-bold text-white transition-all hover:bg-white/15 active:scale-[0.98]"
                        >
                            <span>Customer Log In</span>
                        </Link>
                    </div>
                </div>

                {/* Running Action Mascot - Prominent & Dynamic */}
                <div className="gsap-cta-mascot relative z-10 flex w-full shrink-0 items-center justify-center overflow-visible md:w-[360px] lg:w-[420px]">
                    <img
                        src="/img/dynamic-pose-action.avif"
                        alt="Bubble Buddy carrying fresh folded laundry"
                        className="pointer-events-none h-auto w-full scale-110 object-contain drop-shadow-2xl transition-transform duration-300 select-none hover:scale-125 sm:scale-120"
                    />
                </div>
            </div>
        </section>
    );
}
