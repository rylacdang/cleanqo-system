import { Waves } from 'lucide-react';

const STEPS = [
    {
        step: '01',
        title: 'Drop Off or Pre-Book',
        desc: 'Bring your clothes to the counter or reserve a self-service machine bay online. Hand over dirty clothes in under 60 seconds.',
        tag: 'Fast Check-In',
    },
    {
        step: '02',
        title: 'Track Live Progress',
        desc: 'Follow your laundry cycle in real-time. Watch water temps, wash times, and specialist folding milestones directly on your phone.',
        tag: 'Live Telemetry',
    },
    {
        step: '03',
        title: 'Pick Up Fresh & Folded',
        desc: 'Receive an instant notification the second your clothes are dried, folded, and bagged in Cleanqo eco-bags. Grab and go!',
        tag: 'Fresh Guarantee',
    },
];

export function WelcomeHowItWorks() {
    return (
        <section
            id="how-it-works"
            className="relative z-10 mx-auto max-w-7xl px-5 py-20"
        >
            <div className="gsap-steps-header mb-14 flex flex-col items-center text-center">
                <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-cyan-200 bg-cyan-50 px-3 py-1 dark:border-cyan-800/60 dark:bg-cyan-950/50">
                    <Waves className="h-3.5 w-3.5 text-[#01B5E5]" />
                    <span className="text-[10px] font-black tracking-[0.2em] text-[#01B5E5] uppercase">
                        Simple 3-Step Process
                    </span>
                </div>
                <h2 className="text-3xl font-black tracking-tight text-slate-950 sm:text-4xl lg:text-5xl dark:text-white">
                    How Cleanqo keeps it effortless.
                </h2>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                {STEPS.map((item) => (
                    <div
                        key={item.step}
                        className="gsap-step-card flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                    >
                        <div>
                            <div className="mb-6 flex items-center justify-between">
                                <span className="text-3xl font-black text-[#01B5E5]">
                                    {item.step}
                                </span>
                                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-black tracking-wider text-slate-500 uppercase dark:bg-slate-800">
                                    {item.tag}
                                </span>
                            </div>
                            <h3 className="mb-2 text-xl font-black text-slate-900 dark:text-white">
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
