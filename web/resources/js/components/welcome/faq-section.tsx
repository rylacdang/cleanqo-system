import { ChevronDown } from 'lucide-react';
import { useState } from 'react';

const FAQS = [
    {
        q: 'How does the drop-off laundry service work?',
        a: 'Simply bring your laundry bags to the CleanQo counter or pre-book through the app. Our intake specialist weighs your load, logs your preferences or special garment instructions, and hands you an instant digital tracking ticket. You can track every stage live in the app and pick up freshly folded packages when ready.',
    },
    {
        q: 'Can I choose my own detergents and fabric softeners?',
        a: 'Yes! You can bring your own supplies or select from our curated Philippine laundry essentials—including Ariel Power Liquid scoops, Downy Sunrise Fresh, and Zonrox Colorsafe bleach. Our system precisely doses and itemizes add-ons transparently with no hidden markups.',
    },
    {
        q: 'How do you guarantee clothes never get lost or mixed up?',
        a: 'Every order receives a unique cryptographically generated reference (e.g. #BKG-20260914-1003) and physical bay tag. Clothes are washed and dried strictly in dedicated, isolated machine drums. For drop-off orders, our trained specialists handle one customer ticket at a time through folding and eco-bag packing.',
    },
    {
        q: 'What payment methods do you accept?',
        a: 'We accept cashless payments via GCash (scanning our counter QR or via app checkout), as well as cash payments at the counter. All transactions generate itemized digital receipts stored in your order history.',
    },
    {
        q: 'What are the operating hours and location?',
        a: 'Our flagship commercial laundromat hub is open daily from 6:00 AM to 10:00 PM. Drop-offs accepted until 8:00 PM for same-day completion. Self-service bays remain accessible throughout all operating hours.',
    },
];

export function WelcomeFaq() {
    const [faqOpenIndex, setFaqOpenIndex] = useState<number | null>(0);

    return (
        <section
            id="faq"
            className="relative z-10 mx-auto max-w-4xl px-4 py-14 sm:px-5 sm:py-20"
        >
            <div className="gsap-faq-header mb-10 flex flex-col items-center text-center sm:mb-14">
                <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-cyan-200 bg-cyan-50 px-3 py-1 dark:border-cyan-800/60 dark:bg-cyan-950/50">
                    <span className="text-[10px] font-black tracking-[0.2em] text-[#01B5E5] uppercase">
                        Got Questions?
                    </span>
                </div>
                <h2 className="text-2xl font-black tracking-tight text-slate-950 sm:text-4xl dark:text-white">
                    Frequently Asked Questions
                </h2>
            </div>

            <div className="space-y-3 sm:space-y-3.5">
                {FAQS.map((faq, idx) => {
                    const isOpen = faqOpenIndex === idx;
                    return (
                        <div
                            key={faq.q}
                            className="gsap-faq-item overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-colors duration-200 dark:border-slate-800 dark:bg-slate-900"
                        >
                            <button
                                type="button"
                                onClick={() =>
                                    setFaqOpenIndex(isOpen ? null : idx)
                                }
                                className="flex w-full cursor-pointer items-center justify-between p-4 text-left text-xs font-bold text-slate-900 transition-colors hover:text-[#01B5E5] sm:p-5 sm:text-sm dark:text-white"
                            >
                                <span>{faq.q}</span>
                                <ChevronDown
                                    className={`ml-3 h-4 w-4 shrink-0 text-slate-400 transition-transform duration-300 ${
                                        isOpen
                                            ? 'rotate-180 text-[#01B5E5]'
                                            : ''
                                    }`}
                                />
                            </button>
                            {isOpen && (
                                <div className="border-t border-slate-100 px-4 pt-2.5 pb-4 text-xs leading-relaxed font-medium text-slate-600 sm:px-5 sm:pb-5 dark:border-slate-800/60 dark:text-slate-400">
                                    {faq.a}
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </section>
    );
}
