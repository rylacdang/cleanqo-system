import { useRef } from 'react';
import { Head, usePage } from '@inertiajs/react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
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

if (typeof window !== 'undefined') {
    gsap.registerPlugin(ScrollTrigger);
}

export default function Welcome() {
    const { auth } = usePage<{ auth: { user: User | null } }>().props;
    const mainRef = useRef<HTMLDivElement>(null);

    useGSAP(
        () => {
            // Respect user preferences for reduced motion
            const prefersReducedMotion = window.matchMedia(
                '(prefers-reduced-motion: reduce)',
            ).matches;
            if (prefersReducedMotion) return;

            // Floating Glass Navbar Entry
            gsap.from('.gsap-navbar', {
                y: -25,
                opacity: 0,
                duration: 0.7,
                ease: 'power3.out',
                clearProps: 'opacity,transform',
            });

            // Hero Section Orchestrated Stagger Timeline (no delay to eliminate 1ms FOUC flash)
            const heroTl = gsap.timeline({
                defaults: { ease: 'power3.out' },
            });

            heroTl
                .from('.gsap-hero-eyebrow', {
                    opacity: 0,
                    y: 20,
                    duration: 0.6,
                    clearProps: 'opacity,transform',
                })
                .from(
                    '.gsap-hero-title',
                    {
                        opacity: 0,
                        y: 35,
                        duration: 0.9,
                        clearProps: 'opacity,transform',
                    },
                    '-=0.35',
                )
                .from(
                    '.gsap-hero-sub',
                    {
                        opacity: 0,
                        y: 20,
                        duration: 0.7,
                        clearProps: 'opacity,transform',
                    },
                    '-=0.55',
                )
                .from(
                    '.gsap-hero-cta',
                    {
                        opacity: 0,
                        y: 20,
                        duration: 0.65,
                        ease: 'back.out(1.4)',
                        clearProps: 'opacity,transform',
                    },
                    '-=0.45',
                )
                .from(
                    '.gsap-hero-proof',
                    {
                        opacity: 0,
                        y: 15,
                        duration: 0.6,
                        clearProps: 'opacity,transform',
                    },
                    '-=0.35',
                )
                .from(
                    '.gsap-hero-mockup',
                    {
                        opacity: 0,
                        scale: 0.93,
                        y: 40,
                        duration: 1.1,
                        ease: 'power3.out',
                        clearProps: 'opacity,scale',
                        onComplete: () => {
                            // Subtle continuous ambient hover float on Hero Phone Mockup
                            gsap.to('.gsap-hero-mockup', {
                                y: '-=10',
                                duration: 3.2,
                                repeat: -1,
                                yoyo: true,
                                ease: 'sine.inOut',
                            });
                        },
                    },
                    '-=0.85',
                );

            // Features Bento Grid ScrollTrigger
            const featuresTl = gsap.timeline({
                scrollTrigger: {
                    trigger: '#features',
                    start: 'top 85%',
                    once: true,
                },
            });
            featuresTl
                .from('.gsap-features-header', {
                    opacity: 0,
                    y: 30,
                    duration: 0.75,
                    ease: 'power3.out',
                    clearProps: 'opacity,transform',
                })
                .from(
                    '.gsap-bento-card',
                    {
                        opacity: 0,
                        y: 40,
                        duration: 0.8,
                        stagger: 0.12,
                        ease: 'power3.out',
                        clearProps: 'opacity,transform',
                    },
                    '-=0.35',
                );

            // Pricing & Services ScrollTrigger
            const pricingTl = gsap.timeline({
                scrollTrigger: {
                    trigger: '#services',
                    start: 'top 85%',
                    once: true,
                },
            });
            pricingTl
                .from('.gsap-pricing-header', {
                    opacity: 0,
                    y: 30,
                    duration: 0.75,
                    ease: 'power3.out',
                    clearProps: 'opacity,transform',
                })
                .from(
                    '.gsap-pricing-card',
                    {
                        opacity: 0,
                        y: 35,
                        duration: 0.75,
                        stagger: 0.1,
                        ease: 'power3.out',
                        clearProps: 'opacity,transform',
                    },
                    '-=0.35',
                );

            // Mobile App Preview ScrollTrigger
            const appTl = gsap.timeline({
                scrollTrigger: {
                    trigger: '#app-preview',
                    start: 'top 85%',
                    once: true,
                },
            });
            appTl
                .from('.gsap-app-content', {
                    opacity: 0,
                    x: -30,
                    duration: 0.8,
                    ease: 'power3.out',
                    clearProps: 'opacity,transform',
                })
                .from(
                    '.gsap-app-item',
                    {
                        opacity: 0,
                        y: 20,
                        duration: 0.55,
                        stagger: 0.08,
                        ease: 'power2.out',
                        clearProps: 'opacity,transform',
                    },
                    '-=0.4',
                )
                .from(
                    '.gsap-app-mockups',
                    {
                        opacity: 0,
                        scale: 0.92,
                        y: 35,
                        duration: 0.9,
                        ease: 'power3.out',
                        clearProps: 'opacity,transform',
                    },
                    '-=0.5',
                );

            // How It Works Steps ScrollTrigger
            const stepsTl = gsap.timeline({
                scrollTrigger: {
                    trigger: '#how-it-works',
                    start: 'top 85%',
                    once: true,
                },
            });
            stepsTl
                .from('.gsap-steps-header', {
                    opacity: 0,
                    y: 30,
                    duration: 0.75,
                    ease: 'power3.out',
                    clearProps: 'opacity,transform',
                })
                .from(
                    '.gsap-step-card',
                    {
                        opacity: 0,
                        y: 35,
                        duration: 0.75,
                        stagger: 0.12,
                        ease: 'power3.out',
                        clearProps: 'opacity,transform',
                    },
                    '-=0.35',
                );

            // FAQ Items ScrollTrigger
            const faqTl = gsap.timeline({
                scrollTrigger: {
                    trigger: '#faq',
                    start: 'top 85%',
                    once: true,
                },
            });
            faqTl
                .from('.gsap-faq-header', {
                    opacity: 0,
                    y: 30,
                    duration: 0.75,
                    ease: 'power3.out',
                    clearProps: 'opacity,transform',
                })
                .from(
                    '.gsap-faq-item',
                    {
                        opacity: 0,
                        y: 20,
                        duration: 0.55,
                        stagger: 0.08,
                        ease: 'power2.out',
                        clearProps: 'opacity,transform',
                    },
                    '-=0.35',
                );

            // CTA Card & Mascot ScrollTrigger
            gsap.from('.gsap-cta-card', {
                scrollTrigger: {
                    trigger: '#cta',
                    start: 'top 85%',
                    once: true,
                },
                opacity: 0,
                scale: 0.96,
                y: 35,
                duration: 0.85,
                ease: 'power3.out',
                clearProps: 'opacity,transform',
            });

            gsap.to('.gsap-cta-mascot', {
                y: '-=12',
                duration: 2.6,
                repeat: -1,
                yoyo: true,
                ease: 'sine.inOut',
            });

            // Initial refresh and delayed refreshes to account for image/font layout adjustments
            ScrollTrigger.refresh();
            const timer1 = setTimeout(() => ScrollTrigger.refresh(), 200);
            const timer2 = setTimeout(() => ScrollTrigger.refresh(), 600);

            return () => {
                clearTimeout(timer1);
                clearTimeout(timer2);
            };
        },
        { scope: mainRef },
    );

    return (
        <div
            ref={mainRef}
            className="min-h-screen overflow-x-hidden bg-white font-sans text-slate-900 antialiased selection:bg-[#01B5E5]/20 selection:text-[#01B5E5] dark:bg-[#020617] dark:text-slate-100"
        >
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
