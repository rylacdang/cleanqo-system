import { Head, usePage } from '@inertiajs/react';
import type { User } from '@/types/auth';
import {
    WelcomeApp,
    WelcomeCta,
    WelcomeFaq,
    WelcomeFeatures,
    WelcomeFooter,
    WelcomeHero,
    WelcomeHowItWorks,
    WelcomeNavbar,
    WelcomePricing,
} from '@/components/welcome';

export default function Welcome() {
    const { auth } = usePage<{ auth: { user: User | null } }>().props;

    return (
        <div className="min-h-screen overflow-x-hidden bg-white font-sans text-slate-900 antialiased selection:bg-[#01B5E5]/20 selection:text-[#01B5E5] dark:bg-[#020617] dark:text-slate-100">
            <Head>
                <title>Cleanqo | Smart Laundromat & Live Cycle Tracker</title>
                <meta
                    name="description"
                    content="Cleanqo is the modern laundromat operating system. Drop off or self-wash, track live commercial washer cycles, and pick up fresh, folded clothes with zero effort."
                />
            </Head>

            {/* Ambient Background Aura */}
            <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
                <div className="absolute -top-[20%] left-1/2 h-[600px] w-[1000px] -translate-x-1/2 rounded-full bg-gradient-to-b from-[#01B5E5]/10 via-sky-400/5 to-transparent blur-[120px]" />
                <div className="absolute top-[50%] -left-[10%] h-[500px] w-[500px] rounded-full bg-[#01B5E5]/5 blur-[100px]" />
            </div>

            {/* Header & Navigation */}
            <WelcomeNavbar auth={auth} />

            {/* Hero Section */}
            <WelcomeHero auth={auth} />

            {/* Features Bento Grid */}
            <WelcomeFeatures />

            {/* Pricing & Services */}
            <WelcomePricing />

            {/* Mobile App Showcase */}
            <WelcomeApp />

            {/* How It Works */}
            <WelcomeHowItWorks />

            {/* FAQ */}
            <WelcomeFaq />

            {/* Call to Action */}
            <WelcomeCta />

            {/* Footer */}
            <WelcomeFooter />
        </div>
    );
}
