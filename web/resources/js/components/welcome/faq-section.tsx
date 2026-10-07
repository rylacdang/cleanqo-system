import { ChevronDown } from 'lucide-react';
import { useState } from 'react';

const FAQS = [
    {
        q: 'How does drop-off laundry work?',
        a: 'Request a booking in the app or bring your laundry to the counter. Staff weighs it, confirms the load count and final total, and assigns available machines. Follow your ticket until it is ready for pickup. Folding is included with Wash, Dry & Fold.',
    },
    {
        q: 'Can I choose detergents and fabric softeners?',
        a: 'You can select available optional add-ons and quantities when requesting a booking, or leave them out. Add-on costs appear in your order breakdown and are separate from the service rate. Check with staff if you plan to bring your own supplies.',
    },
    {
        q: 'How do I track or ask about my booking?',
        a: 'Open your laundry ticket to view its booking code, current stage, assigned machines, and pickup estimate after intake. Use the Message option to contact staff with questions or special care instructions.',
    },
    {
        q: 'What payment methods do you accept?',
        a: 'Choose Cash or GCash when requesting your booking. Staff confirms payment at the shop. Your order breakdown and payment status are available in the app.',
    },
    {
        q: 'What are the operating hours and location?',
        a: 'CleanQo is open daily from 8:00 AM to 10:00 PM at 56 Sampaguita Ave, Mapayapa Village, Quezon City, 1127 Metro Manila. Machine availability is confirmed by staff.',
    },
    {
        q: 'When can I pick up drop-off laundry?',
        a: 'Drop-offs received at the shop before noon have an estimated pickup time of 4:30 PM the same day. For noon or later, the estimate is 8:00 AM the next day. This is based on staff intake, not the time of your online request. Check your ticket for updates and wait for Ready for Pickup before collecting.',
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
