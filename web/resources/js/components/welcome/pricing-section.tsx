import { Link } from '@inertiajs/react';
import { Check, Droplets, Package, RotateCcw, Wind } from 'lucide-react';
import { register } from '@/routes';

const SERVICES = [
    {
        id: 'wash',
        title: 'Wash Only',
        price: '₱80',
        unit: 'per 8kg load',
        time: '~28 mins',
        badge: 'Express Cycle',
        description:
            'Commercial high-torque gentle agitation in sanitized stainless steel drums.',
        features: [
            'Precision water & temperature control',
            'Drum sanitization cycle',
            'Compatible with your preferred detergents',
            'Real-time wash cycle countdown',
        ],
        icon: Droplets,
        accent: '#01B5E5',
    },
    {
        id: 'dry',
        title: 'Dry Only',
        price: '₱80',
        unit: 'per 8kg load',
        time: '~35 mins',
        badge: 'Zero Moisture',
        description:
            'Industrial high-volume warm airflow with anti-crease reverse drum tumbling.',
        features: [
            'Low, medium, or high-temp selection',
            'Anti-wrinkle cooling tumble phase',
            'Electrostatic lint filtering',
            'Crisp, warm finish ready to wear',
        ],
        icon: Wind,
        accent: '#0284C7',
    },
    {
        id: 'combo',
        title: 'Wash & Dry Combo',
        price: '₱160',
        unit: 'per 8kg load',
        time: '~55 mins',
        badge: 'Most Popular',
        popular: true,
        description:
            'Complete continuous cycle in a single dedicated bay without manual transferring.',
        features: [
            'Single bay allocation from start to finish',
            'Automatic transition from wash to dry',
            'SMS & in-app cycle completion alerts',
            'Ideal for self-service or fast drop-off',
        ],
        icon: RotateCcw,
        accent: '#01B5E5',
    },
    {
        id: 'drop_off',
        title: 'Wash, Dry & Fold',
        price: '₱275',
        unit: 'per 8kg load',
        time: '~2.5 hours',
        badge: 'Full Drop-Off',
        description:
            'Full drop-off service. Specialists sort, wash, dry, fold, and pack into CleanQo Eco-Bags.',
        features: [
            'Whites & colors separated by staff',
            'Premium detergent & fabric softener included',
            'Hand-folded & packaged in CleanQo Eco-Bag',
            'Pick up anytime or request counter pickup',
        ],
        icon: Package,
        accent: '#0369A1',
    },
];

export function WelcomePricing() {
    return (
        <section
            id="services"
            className="relative z-10 mx-auto max-w-7xl px-4 py-14 sm:px-5 sm:py-20"
        >
            <div className="gsap-pricing-header mb-10 flex flex-col items-center text-center sm:mb-14">
                <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-cyan-200 bg-cyan-50 px-3 py-1 dark:border-cyan-800/60 dark:bg-cyan-950/50">
                    <Package className="h-3.5 w-3.5 text-[#01B5E5]" />
                    <span className="text-[10px] font-black tracking-[0.2em] text-[#01B5E5] uppercase">
                        Transparent Rates
                    </span>
                </div>
                <h2 className="text-2xl font-black tracking-tight text-slate-950 sm:text-4xl lg:text-5xl dark:text-white">
                    Simple, honest laundromat pricing.
                </h2>
                <p className="mt-2.5 max-w-xl text-sm font-medium text-slate-600 sm:mt-3 sm:text-base dark:text-slate-400">
                    No hidden surcharges. Standard 8.0 kg capacity per
                    commercial machine load.
                </p>
            </div>

            {/* Service Cards Grid - Premium Single-Layer Architecture */}
            <div className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-2 lg:grid-cols-4">
                {SERVICES.map((srv) => {
                    const IconComponent = srv.icon;

                    return (
                        <div
                            key={srv.id}
                            className={`gsap-pricing-card relative flex flex-col justify-between rounded-3xl bg-white p-5 transition-colors duration-200 sm:p-7 dark:bg-slate-900 ${
                                srv.popular
                                    ? 'border-2 border-[#01B5E5] shadow-xl shadow-[#01B5E5]/10 lg:-translate-y-2'
                                    : 'border border-slate-200 shadow-sm hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700'
                            }`}
                        >
                            {srv.popular && (
                                <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-[#01B5E5] px-3.5 py-1 text-[10px] font-black tracking-wider text-white uppercase shadow-sm">
                                    Most Popular
                                </div>
                            )}

                            <div>
                                <div className="mb-5 flex items-center justify-between">
                                    <div
                                        className="flex h-11 w-11 items-center justify-center rounded-2xl"
                                        style={{
                                            backgroundColor: `${srv.accent}15`,
                                            color: srv.accent,
                                        }}
                                    >
                                        <IconComponent className="h-5 w-5" />
                                    </div>
                                    <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                                        {srv.badge}
                                    </span>
                                </div>

                                <h3 className="mb-1 text-xl font-black text-slate-900 dark:text-white">
                                    {srv.title}
                                </h3>
                                <p className="mb-4 text-xs font-semibold text-slate-400">
                                    Est. {srv.time}
                                </p>

                                <div className="mb-4 flex items-baseline gap-1 border-b border-slate-100 pb-4 dark:border-slate-800">
                                    <span className="text-2xl font-black text-slate-950 sm:text-3xl dark:text-white">
                                        {srv.price}
                                    </span>
                                    <span className="text-xs font-semibold text-slate-500">
                                        {srv.unit}
                                    </span>
                                </div>

                                <p className="mb-6 text-xs leading-relaxed font-medium text-slate-600 dark:text-slate-400">
                                    {srv.description}
                                </p>

                                <ul className="mb-6 space-y-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                                    {srv.features.map((feat) => (
                                        <li
                                            key={feat}
                                            className="flex items-start gap-2"
                                        >
                                            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#01B5E5]" />
                                            <span>{feat}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>

                            <Link
                                href={register()}
                                className={`w-full rounded-xl py-3 text-center text-xs font-bold transition-all ${
                                    srv.popular
                                        ? 'bg-[#01B5E5] text-white shadow-md shadow-[#01B5E5]/25 hover:bg-[#0284C7]'
                                        : 'bg-slate-100 text-slate-800 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                                }`}
                            >
                                Select {srv.title}
                            </Link>
                        </div>
                    );
                })}
            </div>
        </section>
    );
}
