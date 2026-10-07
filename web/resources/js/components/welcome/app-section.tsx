import { Link } from '@inertiajs/react';
import { ArrowRight, Clock, Sparkles, Smartphone, Zap } from 'lucide-react';
import { register } from '@/routes';

export function WelcomeApp() {
    return (
        <section
            id="app-preview"
            className="relative z-10 mx-auto max-w-7xl px-4 py-14 sm:px-5 sm:py-20 md:py-28"
        >
            <div className="rounded-3xl border border-slate-200 bg-slate-50/80 p-5 shadow-sm sm:p-10 md:p-14 dark:border-slate-800 dark:bg-slate-900/60">
                <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
                    {/* Left Text Column */}
                    <div className="gsap-app-content flex flex-col items-start lg:col-span-6">
                        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-cyan-200 bg-cyan-50 px-3 py-1 dark:border-cyan-800/60 dark:bg-cyan-950/50">
                            <Smartphone className="h-3.5 w-3.5 text-[#01B5E5]" />
                            <span className="text-[10px] font-black tracking-[0.2em] text-[#01B5E5] uppercase">
                                Mobile Companion
                            </span>
                        </div>

                        <h2 className="mb-4 text-2xl font-black tracking-tight text-slate-950 sm:mb-6 sm:text-4xl lg:text-5xl dark:text-white">
                            Your laundry, right in your pocket.
                        </h2>

                        <p className="mb-6 text-sm leading-relaxed font-medium text-slate-600 sm:mb-8 sm:text-base dark:text-slate-300">
                            Request a booking, follow your laundry’s progress,
                            and get help from Bubbles or the staff team—all from
                            your phone.
                        </p>

                        {/* Feature checklist */}
                        <div className="mb-8 w-full space-y-3 sm:space-y-3.5">
                            <div className="gsap-app-item flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-xs sm:p-3.5 dark:border-slate-800 dark:bg-slate-900">
                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-cyan-50 text-[#01B5E5] dark:bg-cyan-950/40">
                                    <Zap className="h-4 w-4" />
                                </div>
                                <div>
                                    <h4 className="text-xs font-black text-slate-900 sm:text-sm dark:text-white">
                                        Book Before You Visit
                                    </h4>
                                    <p className="text-[11px] font-medium text-slate-500 sm:text-xs dark:text-slate-400">
                                        Choose your service, payment method, and
                                        optional add-ons. Staff weighs your
                                        laundry at the shop.
                                    </p>
                                </div>
                            </div>

                            <div className="gsap-app-item flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-xs sm:p-3.5 dark:border-slate-800 dark:bg-slate-900">
                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/40">
                                    <Clock className="h-4 w-4" />
                                </div>
                                <div>
                                    <h4 className="text-xs font-black text-slate-900 sm:text-sm dark:text-white">
                                        Follow Your Laundry Ticket
                                    </h4>
                                    <p className="text-[11px] font-medium text-slate-500 sm:text-xs dark:text-slate-400">
                                        Check your booking stage, assigned
                                        machines, and pickup estimate after
                                        staff confirms intake.
                                    </p>
                                </div>
                            </div>

                            <div className="gsap-app-item flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-xs sm:p-3.5 dark:border-slate-800 dark:bg-slate-900">
                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40">
                                    <Sparkles className="h-4 w-4" />
                                </div>
                                <div>
                                    <h4 className="text-xs font-black text-slate-900 sm:text-sm dark:text-white">
                                        Book with Bubbles
                                    </h4>
                                    <p className="text-[11px] font-medium text-slate-500 sm:text-xs dark:text-slate-400">
                                        Ask about services and prices, or start
                                        a booking request through text or voice.
                                    </p>
                                </div>
                            </div>
                        </div>

                        <Link
                            href={register()}
                            className="group inline-flex w-full items-center justify-center gap-2.5 rounded-full bg-slate-900 px-6 py-3 text-xs font-black text-white shadow-md transition-all hover:bg-slate-800 active:scale-[0.98] sm:w-auto sm:text-sm dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100"
                        >
                            <span>Create Your CleanQo Account</span>
                            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                        </Link>
                    </div>

                    {/* Right Dual Phone Mockup Display */}
                    <div className="gsap-app-mockups flex items-center justify-center lg:col-span-6">
                        <div className="flex items-center justify-center gap-2.5 sm:gap-6">
                            <div className="w-[115px] drop-shadow-2xl transition-transform duration-500 hover:-translate-y-2 min-[370px]:w-[135px] sm:w-[200px] md:w-[240px]">
                                <img
                                    src="/img/mockup-2a.png"
                                    alt="Customer laundry ticket with booking stages and pickup tracking"
                                    className="h-auto w-full rounded-[20px] select-none sm:rounded-[32px]"
                                />
                            </div>

                            <div className="w-[115px] translate-y-3 drop-shadow-2xl transition-transform duration-500 hover:translate-y-1 min-[370px]:w-[135px] sm:w-[200px] sm:translate-y-8 sm:hover:translate-y-6 md:w-[240px]">
                                <img
                                    src="/img/mockup-3a.png"
                                    alt="Customer chatting with Bubbles to request a laundry booking"
                                    className="h-auto w-full rounded-[20px] select-none sm:rounded-[32px]"
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
