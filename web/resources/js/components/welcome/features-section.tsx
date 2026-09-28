import {
    Check,
    Clock,
    Droplets,
    ShieldCheck,
    Sparkles,
    Zap,
} from 'lucide-react';
import { useState } from 'react';

export function WelcomeFeatures() {
    const [activeStage, setActiveStage] = useState(3);

    return (
        <section
            id="features"
            className="relative z-10 mx-auto max-w-7xl px-4 py-14 sm:px-5 sm:py-20 md:py-28"
        >
            <div className="gsap-features-header mb-10 flex flex-col items-center text-center sm:mb-14">
                <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-cyan-200 bg-cyan-50 px-3 py-1 dark:border-cyan-800/60 dark:bg-cyan-950/50">
                    <Sparkles className="h-3.5 w-3.5 text-[#01B5E5]" />
                    <span className="text-[10px] font-black tracking-[0.2em] text-[#01B5E5] uppercase">
                        The CleanQo Advantage
                    </span>
                </div>
                <h2 className="max-w-2xl text-2xl font-black tracking-tight text-slate-950 sm:text-4xl lg:text-5xl dark:text-white">
                    Designed around your time, not your chores.
                </h2>
                <p className="mt-3 max-w-xl text-sm font-medium text-slate-600 sm:mt-4 sm:text-base dark:text-slate-400">
                    From touchless self-service bays to white-glove
                    fold-and-pack care, CleanQo combines heavy commercial
                    washing power with elegant consumer tracking.
                </p>
            </div>

            {/* Bento Grid - Clean Single-Layer Architecture */}
            <div className="grid grid-cols-1 gap-5 sm:gap-6 md:grid-cols-12">
                {/* Bento Tile 1: Live Stage Progression Tracker (Span 7) */}
                <div className="gsap-bento-card flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7 md:col-span-7 md:p-8 dark:border-slate-800 dark:bg-slate-900">
                    <div>
                        <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-sky-50 px-2.5 py-1 text-xs font-black text-[#01B5E5] sm:mb-4 dark:bg-sky-950/50">
                            <Clock className="h-3.5 w-3.5" />
                            <span>5-Stage Telemetry</span>
                        </div>
                        <h3 className="mb-2 text-xl font-black tracking-tight text-slate-900 sm:mb-3 sm:text-3xl dark:text-white">
                            Live Stage Progression Tracker
                        </h3>
                        <p className="mb-5 max-w-lg text-xs leading-relaxed font-medium text-slate-600 sm:mb-6 sm:text-sm dark:text-slate-400">
                            Never text a laundromat to ask if your clothes are
                            done. Watch your laundry flow in real-time from
                            counter intake, staff allocation, wash cycle, to
                            final folding.
                        </p>

                        {/* Interactive Stage Stepper Demo */}
                        <div className="dark:border-slate-850 mb-4 rounded-2xl border border-slate-100 bg-slate-50 p-3 sm:p-4 dark:bg-slate-950/50">
                            <div className="relative mb-2 flex items-center justify-between">
                                <div className="absolute top-3.5 right-3 left-3 z-0 -translate-y-1/2 sm:top-4 sm:right-4 sm:left-4">
                                    <div className="h-1 w-full rounded-full bg-slate-200 dark:bg-slate-800" />
                                    <div
                                        className="absolute top-0 left-0 h-1 rounded-full bg-[#01B5E5] transition-all duration-500"
                                        style={{
                                            width: `${((activeStage - 1) / 4) * 100}%`,
                                        }}
                                    />
                                </div>

                                {[
                                    'Intake',
                                    'Claimed',
                                    'In Wash',
                                    'Ready',
                                    'Done',
                                ].map((step, idx) => {
                                    const stepNum = idx + 1;
                                    const isActive = stepNum === activeStage;
                                    const isDone = stepNum < activeStage;
                                    return (
                                        <button
                                            key={step}
                                            type="button"
                                            onClick={() =>
                                                setActiveStage(stepNum)
                                            }
                                            className="group relative z-10 flex cursor-pointer flex-col items-center"
                                        >
                                            <div
                                                className={`flex size-7 items-center justify-center rounded-full text-[11px] font-black transition-all sm:size-8 sm:text-xs ${
                                                    isDone
                                                        ? 'bg-emerald-500 text-white'
                                                        : isActive
                                                          ? 'bg-[#01B5E5] text-white shadow-md ring-4 ring-[#01B5E5]/20'
                                                          : 'border border-slate-200 bg-white text-slate-400 dark:border-slate-700 dark:bg-slate-900'
                                                }`}
                                            >
                                                {isDone ? (
                                                    <Check className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                                                ) : (
                                                    stepNum
                                                )}
                                            </div>
                                            <span
                                                className={`xs:text-[10px] mt-1 text-[9px] font-extrabold sm:mt-1.5 sm:text-[11px] ${
                                                    isActive
                                                        ? 'text-[#01B5E5]'
                                                        : isDone
                                                          ? 'text-slate-700 dark:text-slate-300'
                                                          : 'text-slate-400'
                                                }`}
                                            >
                                                {step}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                            <div className="mt-3 flex flex-col items-start justify-between gap-1 border-t border-slate-200/60 pt-2.5 text-[11px] sm:flex-row sm:items-center sm:gap-0 sm:pt-3 sm:text-xs dark:border-slate-800">
                                <span className="font-bold text-slate-500">
                                    Status: Stage {activeStage} of 5
                                </span>
                                <span className="font-black text-[#01B5E5]">
                                    Tap any step to preview flow
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 border-t border-slate-100 pt-3.5 text-[11px] font-bold text-slate-500 sm:gap-3 sm:pt-4 sm:text-xs dark:border-slate-800">
                        <span className="font-black text-[#01B5E5]">
                            • Push Alerts
                        </span>
                        <span>• SMS Notifications</span>
                        <span>• QR Ticket Retrieval</span>
                    </div>
                </div>

                {/* Bento Tile 2: Meet Bubble Buddy (Span 5) */}
                <div className="gsap-bento-card relative flex flex-col justify-between overflow-hidden rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7 md:col-span-5 md:p-8 dark:border-slate-800 dark:bg-slate-900">
                    <div>
                        <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-cyan-100/80 px-2.5 py-1 text-xs font-black text-[#01B5E5] sm:mb-4 dark:bg-cyan-950/60">
                            <Sparkles className="h-3.5 w-3.5" />
                            <span>Friendly Concierge</span>
                        </div>
                        <h3 className="mb-2 text-xl font-black tracking-tight text-slate-900 sm:text-2xl dark:text-white">
                            Meet Bubble Buddy
                        </h3>
                        <p className="mb-4 text-xs leading-relaxed font-medium text-slate-600 sm:text-sm dark:text-slate-400">
                            Your digital laundry assistant living right inside
                            the app. He reminds you when cycles end, suggests
                            optimal wash modes, and keeps the whole experience
                            delightful.
                        </p>
                    </div>

                    {/* Mascot Illustration - Balanced size, clean without bg color */}
                    <div className="my-auto flex items-center justify-center overflow-hidden py-2">
                        <img
                            src="/img/mascot/side-angle-pose.avif"
                            alt="Bubble Buddy pointing"
                            className="xs:max-w-[220px] pointer-events-none h-auto w-full max-w-[180px] object-contain transition-transform duration-300 select-none hover:scale-105 sm:max-w-[280px]"
                        />
                    </div>

                    <div className="flex items-center gap-2 rounded-xl border border-slate-200/80 bg-slate-50 p-2.5 text-[11px] font-bold text-slate-700 sm:p-3 sm:text-xs dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200">
                        <span className="h-2 w-2 shrink-0 rounded-full bg-[#01B5E5]" />
                        <span>
                            &ldquo;Drop off your laundry and relax. I&apos;ll
                            watch the spin!&rdquo;
                        </span>
                    </div>
                </div>

                {/* Bento Tile 3: Philippine Detergents & Add-ons (Span 4) */}
                <div className="gsap-bento-card flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 md:col-span-4 dark:border-slate-800 dark:bg-slate-900">
                    <div>
                        <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-2xl border border-cyan-100 bg-cyan-50 text-[#01B5E5] dark:border-cyan-800/60 dark:bg-cyan-950/50">
                            <Droplets className="h-5 w-5" />
                        </div>
                        <h4 className="mb-2 text-lg font-black text-slate-900 sm:text-xl dark:text-white">
                            Curated Detergents
                        </h4>
                        <p className="mb-4 text-xs leading-relaxed font-medium text-slate-600 dark:text-slate-400">
                            Customize your cycle with authentic Philippine
                            favorites: Ariel Power Liquid, Downy Sunrise Fresh,
                            and Zonrox Colorsafe. Transparent 1-click dosing per
                            scoop.
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-1.5 border-t border-slate-100 pt-3 dark:border-slate-800">
                        <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-700 sm:text-[11px] dark:bg-slate-800 dark:text-slate-300">
                            Ariel Power Scoop (₱25)
                        </span>
                        <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-700 sm:text-[11px] dark:bg-slate-800 dark:text-slate-300">
                            Downy Sunrise (₱20)
                        </span>
                        <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-700 sm:text-[11px] dark:bg-slate-800 dark:text-slate-300">
                            Zonrox Colorsafe (₱15)
                        </span>
                    </div>
                </div>

                {/* Bento Tile 4: Dual Service Modes (Span 4) */}
                <div className="gsap-bento-card flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 md:col-span-4 dark:border-slate-800 dark:bg-slate-900">
                    <div>
                        <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-2xl border border-amber-100 bg-amber-50 text-amber-600 dark:border-amber-800/60 dark:bg-amber-950/50">
                            <Zap className="h-5 w-5" />
                        </div>
                        <h4 className="mb-2 text-lg font-black text-slate-900 sm:text-xl dark:text-white">
                            Self-Service or Drop-Off
                        </h4>
                        <p className="mb-4 text-xs leading-relaxed font-medium text-slate-600 dark:text-slate-400">
                            Your choice every time: use touchless commercial
                            washers on-site with automatic timers, or hand over
                            your basket for full wash, dry & fold packaging.
                        </p>
                    </div>
                    <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 p-2.5 text-xs font-bold text-slate-700 sm:p-3 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-300">
                        <span>Self-Service: ₱160</span>
                        <span className="text-[#01B5E5]">Drop-Off: ₱275</span>
                    </div>
                </div>

                {/* Bento Tile 5: Contactless Cash & E-Wallet (Span 4) */}
                <div className="gsap-bento-card flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 md:col-span-4 dark:border-slate-800 dark:bg-slate-900">
                    <div>
                        <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-2xl border border-sky-100 bg-sky-50 text-[#01B5E5] dark:border-sky-800/60 dark:bg-sky-950/50">
                            <ShieldCheck className="h-5 w-5" />
                        </div>
                        <h4 className="mb-2 text-lg font-black text-slate-900 sm:text-xl dark:text-white">
                            Seamless GCash & Cash
                        </h4>
                        <p className="mb-4 text-xs leading-relaxed font-medium text-slate-600 dark:text-slate-400">
                            Pay instantly with GCash QR or cash at the counter.
                            Every load issues an itemized digital e-receipt
                            stored directly in your customer history.
                        </p>
                    </div>
                    <div className="flex items-center gap-2 border-t border-slate-100 pt-3 text-xs font-bold text-slate-500 dark:border-slate-800">
                        <span className="font-black text-blue-600">GCash</span>
                        <span>•</span>
                        <span>Cash Intake</span>
                    </div>
                </div>
            </div>
        </section>
    );
}
