import { Waves } from 'lucide-react';

const STEPS = [
    {
        step: '01',
        title: 'Request Your Service',
        desc: 'Choose your service, self-service or drop-off, and optional add-ons. Bring your laundry for staff to weigh and confirm before machine assignment.',
        tag: 'Staff-Confirmed Intake',
    },
    {
        step: '02',
        title: 'Follow Your Laundry',
        desc: 'Check booking stages, machine timers while cycles are running, and your pickup estimate directly in your laundry ticket.',
        tag: 'Booking Updates',
    },
    {
        step: '03',
        title: 'Collect When Ready',
        desc: 'Check for Ready for Pickup, then collect your laundry at the shop. Choose Wash, Dry & Fold if you want staff to handle folding too.',
        tag: 'Ready for Pickup',
    },
];

export function WelcomeHowItWorks() {
    return (
        <section
            id="how-it-works"
            className="relative z-10 mx-auto max-w-7xl px-4 py-14 sm:px-5 sm:py-20"
        >
            <div className="gsap-steps-header mb-10 flex flex-col items-center text-center sm:mb-14">
                <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-cyan-200 bg-cyan-50 px-3 py-1 dark:border-cyan-800/60 dark:bg-cyan-950/50">
                    <Waves className="h-3.5 w-3.5 text-[#01B5E5]" />
                    <span className="text-[10px] font-black tracking-[0.2em] text-[#01B5E5] uppercase">
                        Simple 3-Step Process
                    </span>
                </div>
                <h2 className="text-2xl font-black tracking-tight text-slate-950 sm:text-4xl lg:text-5xl dark:text-white">
                    How CleanQo keeps it effortless.
                </h2>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:gap-6 md:grid-cols-3">
                {STEPS.map((item) => (
                    <div
                        key={item.step}
                        className="gsap-step-card flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900"
                    >
                        <div>
                            <div className="mb-5 flex items-center justify-between sm:mb-6">
                                <span className="text-2xl font-black text-[#01B5E5] sm:text-3xl">
                                    {item.step}
                                </span>
                                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-black tracking-wider text-slate-500 uppercase dark:bg-slate-800">
                                    {item.tag}
                                </span>
                            </div>
                            <h3 className="mb-2 text-lg font-black text-slate-900 sm:text-xl dark:text-white">
                                {item.title}
                            </h3>
                            <p className="text-xs leading-relaxed font-medium text-slate-600 dark:text-slate-400">
                                {item.desc}
                            </p>
                        </div>
                    </div>
                ))}
            </div>
        </section>
    );
}
