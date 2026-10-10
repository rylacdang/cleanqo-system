import { useOperationGuard } from '@/hooks/use-operation-guard';
import { Head, Link, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowRight,
    ArrowUpRight,
    Bell,
    Boxes,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Clock,
    Cpu,
    Droplets,
    Layers,
    Mail,
    MoreHorizontal,
    MoreVertical,
    Plus,
    RefreshCw,
    Search,
    Sparkles,
    UserCheck,
    Wind,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useMemo, useState } from 'react';
import { dashboard } from '@/routes';
import { index as bookingsIndex } from '@/routes/bookings';
import { index as machinesIndex } from '@/routes/machines';
import { index as reportsIndex } from '@/routes/reports';
import { index as staffIndex } from '@/routes/staff';
import { index as suppliesIndex } from '@/routes/supplies';
import type { DashboardProps, EquipmentBay } from '@/types';

export default function Dashboard({
    dashboard: dashboardData,
}: DashboardProps) {
    const ensureOperationOpen = useOperationGuard();
    const page = usePage();
    const { auth } = page.props;
    const userName = auth.user?.name || 'CleanQo Admin';
    const [searchQuery, setSearchQuery] = useState('');
    const [bayIndex, setBayIndex] = useState(0);
    const [bayDirection, setBayDirection] = useState<'left' | 'right'>('right');

    const stats = dashboardData?.stats;
    const branchStats = dashboardData?.branch_statistics;

    const equipmentBays = dashboardData?.equipment_bays ?? [];
    const recentBatches = dashboardData?.recent_batches ?? [];
    const supplyItems = dashboardData?.supply_items ?? [];
    const onDutyOperators = dashboardData?.on_duty_operators ?? [];
    const weeklyIntake = branchStats?.weekly_intake ?? [];

    // Carousel slice for equipment bays
    const visibleBays = useMemo(() => {
        if (equipmentBays.length === 0) return [];
        if (equipmentBays.length <= 3) return equipmentBays;
        const start = bayIndex % equipmentBays.length;
        const bays: EquipmentBay[] = [];
        for (let i = 0; i < 3; i++) {
            bays.push(equipmentBays[(start + i) % equipmentBays.length]);
        }
        return bays;
    }, [equipmentBays, bayIndex]);

    const handleNextBay = () => {
        if (equipmentBays.length <= 3) return;
        setBayDirection('right');
        setBayIndex((prev) => (prev + 1) % equipmentBays.length);
    };

    const handlePrevBay = () => {
        if (equipmentBays.length <= 3) return;
        setBayDirection('left');
        setBayIndex(
            (prev) => (prev - 1 + equipmentBays.length) % equipmentBays.length,
        );
    };

    // Client-side search for recent batches
    const filteredBatches = useMemo(() => {
        if (!searchQuery.trim()) return recentBatches;
        const q = searchQuery.toLowerCase();
        return recentBatches.filter(
            (b) =>
                b.ticketNo.toLowerCase().includes(q) ||
                b.customer.toLowerCase().includes(q) ||
                b.serviceTag.toLowerCase().includes(q) ||
                b.operator.toLowerCase().includes(q) ||
                b.status.toLowerCase().includes(q),
        );
    }, [recentBatches, searchQuery]);

    const capacityPercentage = branchStats?.capacity_percentage ?? 0;

    return (
        <>
            <Head title="Dashboard" />

            <div className="min-h-screen bg-white p-3 text-slate-800 antialiased sm:p-5 lg:p-8 dark:bg-slate-950 dark:text-slate-100">
                <div className="grid grid-cols-1 gap-5 lg:gap-6 xl:grid-cols-12">
                    {/* Center main column */}
                    <div className="space-y-5 lg:space-y-6 xl:col-span-8">
                        {/* Top search and utility row (Single row on all screens) */}
                        <div className="flex items-center justify-between gap-2 sm:gap-4">
                            {/* Pill Search */}
                            <div className="relative max-w-xl min-w-0 flex-1">
                                <Search className="absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-slate-400 sm:left-3.5 sm:size-4" />
                                <input
                                    type="text"
                                    placeholder="Search ticket #, customer, machines..."
                                    value={searchQuery}
                                    onChange={(e) =>
                                        setSearchQuery(e.target.value)
                                    }
                                    className="w-full rounded-full border border-slate-200/80 bg-white py-2 pr-3 pl-8.5 text-xs font-medium text-slate-800 shadow-xs transition-colors outline-none placeholder:truncate placeholder:text-slate-400 focus:border-[#01B5E5] sm:py-2.5 sm:pr-4 sm:pl-10 dark:border-slate-800 dark:bg-slate-900 dark:text-white"
                                />
                            </div>

                            {/* Utility Buttons: Mail, Bell, Profile */}
                            <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
                                <button
                                    type="button"
                                    aria-label="Messages"
                                    className="flex size-8 shrink-0 items-center justify-center rounded-full border border-slate-200/80 bg-white text-slate-600 shadow-xs transition-colors hover:text-[#01B5E5] sm:size-10 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
                                >
                                    <Mail className="size-3.5 sm:size-4" />
                                </button>

                                <button
                                    type="button"
                                    aria-label="Notifications"
                                    className="relative flex size-8 shrink-0 items-center justify-center rounded-full border border-slate-200/80 bg-white text-slate-600 shadow-xs transition-colors hover:text-[#01B5E5] sm:size-10 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
                                >
                                    <Bell className="size-3.5 sm:size-4" />
                                    <span className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-rose-500 ring-2 ring-white sm:top-2 sm:right-2 sm:size-2 dark:ring-slate-900" />
                                </button>

                                {/* User Profile Pill */}
                                <div className="flex shrink-0 items-center gap-2 rounded-full border border-slate-200/80 bg-white p-0.5 shadow-xs sm:py-1 sm:pr-3 sm:pl-1 dark:border-slate-800 dark:bg-slate-900">
                                    <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[#01B5E5]/15 p-1 sm:size-8">
                                        <img
                                            src="/img/cleanqo.avif"
                                            alt="CleanQo Avatar"
                                            className="size-4.5 object-contain sm:size-5"
                                        />
                                    </div>
                                    <span className="hidden text-xs font-bold text-slate-800 sm:inline dark:text-slate-200">
                                        {userName}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Hero banner */}
                        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#01B5E5] via-[#009BC4] to-[#007EA7] p-4 text-white shadow-md sm:rounded-3xl sm:p-7 lg:p-8">
                            {/* Decorative Sparkle Stars */}
                            <div className="pointer-events-none absolute top-4 right-10 text-white/30 sm:right-16">
                                <Sparkles className="size-10 stroke-1 sm:size-14" />
                            </div>
                            <div className="pointer-events-none absolute right-20 bottom-4 text-white/20 sm:right-36">
                                <Sparkles className="size-6 stroke-1 sm:size-8" />
                            </div>

                            {/* 3D Mascot Illustration */}
                            <div className="pointer-events-none absolute top-1/2 -right-6 hidden -translate-y-1/2 sm:block md:-right-2 lg:right-0 xl:right-4">
                                <img
                                    src="/img/mascot/dynamic-pose-action.avif"
                                    alt="CleanQo Laundry Mascot"
                                    className="h-44 w-auto object-contain drop-shadow-2xl sm:h-52 md:h-56 lg:h-64"
                                />
                            </div>

                            <div className="relative z-10 max-w-xs space-y-3 sm:max-w-md lg:max-w-lg">
                                <div className="inline-flex items-center gap-2 rounded-full bg-white/25 px-3 py-1 text-[10px] font-extrabold tracking-wider text-white uppercase backdrop-blur-xs sm:text-[11px]">
                                    <span>CleanQo</span>
                                    <span>•</span>
                                    <span>HOLY SPIRIT BRANCH</span>
                                </div>
                                <h1 className="text-lg leading-snug font-black tracking-tight text-white sm:text-2xl lg:text-3xl">
                                    Effortless Laundry Care & Daily Branch
                                    Operations
                                </h1>
                                <p className="text-[11px] font-medium text-white/90 sm:text-xs">
                                    Live tracking of garment intake,
                                    washer/dryer cycles, and customer pickups.
                                </p>

                                <div className="pt-2">
                                    <Link
                                        href={bookingsIndex()}
                                        onClick={(event) => {
                                            if (!ensureOperationOpen())
                                                event.preventDefault();
                                        }}
                                        className="inline-flex items-center gap-3 rounded-full bg-slate-950 px-5 py-2.5 text-xs font-bold text-white shadow-lg transition-transform hover:scale-105 active:scale-95"
                                    >
                                        <span>New Batch Intake</span>
                                        <span className="flex size-5 items-center justify-center rounded-full bg-white text-slate-950">
                                            <ArrowRight className="size-3 stroke-[3]" />
                                        </span>
                                    </Link>
                                </div>
                            </div>
                        </div>

                        {/* 3 QUICK STAT CARDS */}
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                            {/* Card 1: Intake Load */}
                            <div className="flex items-center justify-between rounded-2xl border border-slate-100 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                                <div className="flex items-center gap-3">
                                    <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-[#01B5E5]/10 text-[#01B5E5]">
                                        <Layers className="size-5" />
                                    </div>
                                    <div>
                                        <span className="text-[10px] font-semibold text-slate-400">
                                            {stats?.intake_label ??
                                                '0.0 KG / 250 KG Goal'}
                                        </span>
                                        <h4 className="text-xs font-black text-slate-800 dark:text-slate-200">
                                            Daily Load Intake
                                        </h4>
                                    </div>
                                </div>
                                <Link
                                    href={bookingsIndex()}
                                    aria-label="View bookings"
                                    className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                                >
                                    <MoreVertical className="size-4" />
                                </Link>
                            </div>

                            {/* Card 2: Total Machines Status */}
                            <div className="flex items-center justify-between rounded-2xl border border-slate-100 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                                <div className="flex items-center gap-3">
                                    <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-sky-50 text-sky-600 dark:bg-sky-950 dark:text-sky-400">
                                        <Cpu className="size-5" />
                                    </div>
                                    <div>
                                        <span className="text-[10px] font-semibold text-slate-400">
                                            {stats?.machines_label ??
                                                '0 / 0 Active Units'}
                                        </span>
                                        <h4 className="text-xs font-black text-slate-800 dark:text-slate-200">
                                            Machines Running
                                        </h4>
                                    </div>
                                </div>
                                <Link
                                    href={machinesIndex()}
                                    aria-label="View machines"
                                    className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                                >
                                    <MoreVertical className="size-4" />
                                </Link>
                            </div>

                            {/* Card 3: Today's Revenue */}
                            <div className="flex items-center justify-between rounded-2xl border border-slate-100 bg-white p-4 shadow-xs sm:col-span-2 lg:col-span-1 dark:border-slate-800 dark:bg-slate-900">
                                <div className="flex items-center gap-3">
                                    <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400">
                                        <Droplets className="size-5" />
                                    </div>
                                    <div>
                                        <span className="text-[10px] font-semibold text-slate-400">
                                            {stats?.orders_label ??
                                                '0 Invoiced Batches'}
                                        </span>
                                        <h4 className="text-xs font-black text-slate-800 dark:text-slate-200">
                                            {stats?.gross_revenue_formatted ??
                                                '₱0.00 Sales'}
                                        </h4>
                                    </div>
                                </div>
                                <Link
                                    href={reportsIndex()}
                                    aria-label="View reports"
                                    className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                                >
                                    <MoreVertical className="size-4" />
                                </Link>
                            </div>
                        </div>

                        {/* Active machine bays section */}
                        <div className="space-y-3 sm:space-y-4">
                            <div className="flex items-center justify-between">
                                <div>
                                    <h2 className="text-sm font-extrabold tracking-tight text-slate-900 sm:text-base dark:text-white">
                                        Active Machine Bays
                                    </h2>
                                    <p className="text-[11px] text-slate-400 sm:text-xs">
                                        Live washing & drying cycles across Holy
                                        Spirit branch equipment.
                                    </p>
                                </div>
                                <div className="flex items-center gap-1.5 sm:gap-2">
                                    <button
                                        type="button"
                                        onClick={handlePrevBay}
                                        disabled={equipmentBays.length <= 3}
                                        aria-label="Previous Machine Bays"
                                        className="flex size-7 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-xs transition-all hover:border-[#01B5E5] hover:bg-[#01B5E5] hover:text-white active:scale-90 disabled:pointer-events-none disabled:opacity-30 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:border-[#01B5E5] dark:hover:bg-[#01B5E5] dark:hover:text-white"
                                    >
                                        <ChevronLeft className="size-4" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleNextBay}
                                        disabled={equipmentBays.length <= 3}
                                        aria-label="Next Machine Bays"
                                        className="flex size-7 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-xs transition-all hover:border-[#01B5E5] hover:bg-[#01B5E5] hover:text-white active:scale-90 disabled:pointer-events-none disabled:opacity-30 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:border-[#01B5E5] dark:hover:bg-[#01B5E5] dark:hover:text-white"
                                    >
                                        <ChevronRight className="size-4" />
                                    </button>
                                </div>
                            </div>

                            {/* 3 Visual Machine Cards with Animated Navigation */}
                            <div className="-m-1 overflow-hidden p-1">
                                {visibleBays.length === 0 ? (
                                    <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-400 dark:border-slate-800">
                                        No active machine bays found.
                                    </div>
                                ) : (
                                    <AnimatePresence
                                        mode="wait"
                                        initial={false}
                                    >
                                        <motion.div
                                            key={bayIndex}
                                            initial={{
                                                opacity: 0,
                                                x:
                                                    bayDirection === 'right'
                                                        ? 36
                                                        : -36,
                                            }}
                                            animate={{
                                                opacity: 1,
                                                x: 0,
                                                transition: {
                                                    duration: 0.28,
                                                    ease: [0.16, 1, 0.3, 1],
                                                },
                                            }}
                                            exit={{
                                                opacity: 0,
                                                x:
                                                    bayDirection === 'right'
                                                        ? -36
                                                        : 36,
                                                transition: {
                                                    duration: 0.18,
                                                    ease: [0.16, 1, 0.3, 1],
                                                },
                                            }}
                                            className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"
                                        >
                                            {visibleBays.map((bay, idx) => {
                                                const hasCycle =
                                                    bay.status === 'Running' ||
                                                    bay.status === 'Paused';
                                                const status =
                                                    bay.status === 'Idle'
                                                        ? bay.tag
                                                              .toLowerCase()
                                                              .replace(
                                                                  /\b\w/g,
                                                                  (letter) =>
                                                                      letter.toUpperCase(),
                                                              )
                                                        : bay.status;
                                                const description =
                                                    bay.status === 'Completed'
                                                        ? 'Ready to unload'
                                                        : bay.title
                                                              .replace(
                                                                  /^Reserved for /i,
                                                                  '',
                                                              )
                                                              .replace(
                                                                  /^./,
                                                                  (letter) =>
                                                                      letter.toUpperCase(),
                                                              );

                                                return (
                                                    <motion.div
                                                        key={bay.id}
                                                        initial={{
                                                            opacity: 0,
                                                            y: 8,
                                                        }}
                                                        animate={{
                                                            opacity: 1,
                                                            y: 0,
                                                            transition: {
                                                                delay:
                                                                    idx * 0.04,
                                                                duration: 0.22,
                                                                ease: 'easeOut',
                                                            },
                                                        }}
                                                        className="group rounded-2xl border border-slate-100 bg-white p-4 shadow-xs transition-all hover:border-[#01B5E5]/30 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
                                                    >
                                                        {/* Machine Header */}
                                                        <div className="flex items-center justify-between">
                                                            <div className="flex items-center gap-2">
                                                                <div
                                                                    className={`flex size-9 items-center justify-center rounded-xl ${
                                                                        bay.type ===
                                                                        'dryer'
                                                                            ? 'bg-amber-500/10 text-amber-500 dark:bg-amber-500/20'
                                                                            : 'bg-[#01B5E5]/10 text-[#01B5E5] dark:bg-sky-500/20'
                                                                    }`}
                                                                >
                                                                    {bay.type ===
                                                                    'washer' ? (
                                                                        <RefreshCw
                                                                            className={`size-4 ${hasCycle && bay.status === 'Running' ? 'animate-spin [animation-duration:8s] motion-reduce:animate-none' : ''}`}
                                                                        />
                                                                    ) : (
                                                                        <Wind
                                                                            className={`size-4 ${hasCycle && bay.status === 'Running' ? 'animate-pulse motion-reduce:animate-none' : ''}`}
                                                                        />
                                                                    )}
                                                                </div>
                                                                <div>
                                                                    <div className="flex items-center gap-1.5">
                                                                        <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                                                                            {
                                                                                bay.id
                                                                            }
                                                                        </h3>
                                                                    </div>
                                                                    <span className="text-[10px] text-slate-400">
                                                                        {bay.type ===
                                                                        'dryer'
                                                                            ? 'Dryer'
                                                                            : 'Washer'}
                                                                        {bay.stack_bay
                                                                            ? ` · Bay ${bay.stack_bay}`
                                                                            : ''}{' '}
                                                                        ·{' '}
                                                                        {
                                                                            bay.capacity
                                                                        }
                                                                    </span>
                                                                </div>
                                                            </div>

                                                            <span
                                                                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                                                    bay.status ===
                                                                    'Running'
                                                                        ? 'bg-sky-500/10 text-[#01B5E5] dark:text-sky-300'
                                                                        : bay.status ===
                                                                            'Completed'
                                                                          ? 'bg-purple-500/10 text-purple-600 dark:text-purple-300'
                                                                          : status ===
                                                                              'Available'
                                                                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                                                                            : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                                                                }`}
                                                            >
                                                                <span
                                                                    className={`size-1.5 rounded-full ${
                                                                        bay.status ===
                                                                        'Running'
                                                                            ? 'animate-pulse bg-[#01B5E5]'
                                                                            : bay.status ===
                                                                                'Completed'
                                                                              ? 'bg-purple-500'
                                                                              : status ===
                                                                                  'Available'
                                                                                ? 'bg-emerald-500'
                                                                                : 'bg-amber-500'
                                                                    }`}
                                                                />
                                                                {status}
                                                            </span>
                                                        </div>

                                                        {/* Cycle Description */}
                                                        <div className="mt-3 space-y-1">
                                                            <p className="line-clamp-2 text-xs leading-5 font-medium text-slate-600 dark:text-slate-300">
                                                                {description}
                                                            </p>
                                                        </div>

                                                        {/* Progress Bar & Timer */}
                                                        <div className="mt-3 space-y-1.5">
                                                            <div className="flex justify-between text-[11px]">
                                                                <span className="font-semibold text-slate-500">
                                                                    <span className="inline-flex items-center gap-1.5">
                                                                        <Clock className="size-3 text-slate-400" />
                                                                        {
                                                                            bay.timeRemaining
                                                                        }
                                                                    </span>
                                                                </span>
                                                                <span
                                                                    className={`font-bold ${
                                                                        bay.type ===
                                                                        'dryer'
                                                                            ? 'text-amber-500'
                                                                            : 'text-[#01B5E5]'
                                                                    }`}
                                                                >
                                                                    {
                                                                        bay.progress
                                                                    }
                                                                    %
                                                                </span>
                                                            </div>
                                                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                                                                <div
                                                                    className={`h-full rounded-full transition-all duration-500 ${
                                                                        bay.type ===
                                                                        'dryer'
                                                                            ? 'bg-amber-500'
                                                                            : 'bg-[#01B5E5]'
                                                                    }`}
                                                                    style={{
                                                                        width: `${bay.progress}%`,
                                                                    }}
                                                                />
                                                            </div>
                                                        </div>
                                                    </motion.div>
                                                );
                                            })}
                                        </motion.div>
                                    </AnimatePresence>
                                )}
                            </div>
                        </div>

                        {/* Recent customer batches section */}
                        <div className="space-y-3 sm:space-y-4">
                            <div className="flex items-center justify-between">
                                <div>
                                    <h2 className="text-sm font-extrabold tracking-tight text-slate-900 sm:text-base dark:text-white">
                                        Recent Customer Batches
                                    </h2>
                                    <p className="text-[11px] text-slate-400 sm:text-xs">
                                        Active laundry batches in queue for Holy
                                        Spirit branch.
                                    </p>
                                </div>
                                <Link
                                    href={bookingsIndex()}
                                    className="ml-3 shrink-0 text-xs font-bold whitespace-nowrap text-[#01B5E5] hover:underline"
                                >
                                    See all batches
                                </Link>
                            </div>

                            {/* Batches Table Container (Smooth Horizontal Scroll on Mobile) */}
                            <div className="overflow-hidden rounded-2xl border border-slate-100 bg-white p-3 shadow-xs sm:p-4 dark:border-slate-800 dark:bg-slate-900">
                                <div className="overflow-x-auto">
                                    <table className="w-full min-w-[500px] text-left text-xs">
                                        <thead>
                                            <tr className="border-b border-slate-100 text-[10px] font-bold tracking-wider whitespace-nowrap text-slate-400 uppercase sm:text-[11px] dark:border-slate-800">
                                                <th className="pb-3 pl-2">
                                                    TICKET & CUSTOMER
                                                </th>
                                                <th className="pb-3">
                                                    SERVICE
                                                </th>
                                                <th className="pb-3">
                                                    LOAD / ITEMS
                                                </th>
                                                <th className="pb-3">STATUS</th>
                                                <th className="pr-2 pb-3 text-right">
                                                    ACTION
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                            {filteredBatches.length === 0 ? (
                                                <tr>
                                                    <td
                                                        colSpan={5}
                                                        className="py-8 text-center text-xs text-slate-400"
                                                    >
                                                        {searchQuery
                                                            ? 'No matching batches found.'
                                                            : 'No recent batches recorded.'}
                                                    </td>
                                                </tr>
                                            ) : (
                                                filteredBatches.map((batch) => (
                                                    <tr
                                                        key={batch.id}
                                                        className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                                                    >
                                                        {/* Customer Cell */}
                                                        <td className="py-3 pl-2">
                                                            <div className="flex items-center gap-2.5">
                                                                <div
                                                                    className={`flex size-7 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${batch.operatorBadgeColor}`}
                                                                >
                                                                    {
                                                                        batch.operatorInitials
                                                                    }
                                                                </div>
                                                                <div className="flex flex-col">
                                                                    <span className="text-xs font-bold whitespace-nowrap text-slate-900 dark:text-white">
                                                                        {
                                                                            batch.customer
                                                                        }
                                                                    </span>
                                                                    <span className="text-[11px] font-normal whitespace-nowrap text-[#01B5E5]">
                                                                        {
                                                                            batch.ticketNo
                                                                        }{' '}
                                                                        •{' '}
                                                                        {
                                                                            batch.date
                                                                        }
                                                                    </span>
                                                                </div>
                                                            </div>
                                                        </td>

                                                        {/* Service Type Tag */}
                                                        <td className="py-3">
                                                            <span
                                                                className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap ${batch.serviceColor}`}
                                                            >
                                                                {
                                                                    batch.serviceTag
                                                                }
                                                            </span>
                                                        </td>

                                                        {/* Description */}
                                                        <td className="py-3 text-[11px] font-medium whitespace-nowrap text-slate-500 dark:text-slate-400">
                                                            {
                                                                batch.weightOrPieces
                                                            }
                                                        </td>

                                                        {/* Status Badge */}
                                                        <td className="py-3">
                                                            <span
                                                                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10.5px] font-semibold whitespace-nowrap ${
                                                                    batch.status ===
                                                                    'Ready for Pickup'
                                                                        ? 'border-emerald-200 bg-emerald-500/10 text-emerald-600 dark:border-emerald-900/50 dark:text-emerald-400'
                                                                        : 'border-sky-200 bg-[#01B5E5]/10 text-[#01B5E5] dark:border-sky-900/50 dark:text-sky-300'
                                                                }`}
                                                            >
                                                                {batch.status ===
                                                                'Ready for Pickup' ? (
                                                                    <CheckCircle2 className="size-3" />
                                                                ) : (
                                                                    <Clock className="size-3" />
                                                                )}
                                                                {batch.status}
                                                            </span>
                                                        </td>

                                                        {/* Action Arrow Circle */}
                                                        <td className="py-3 pr-2 text-right">
                                                            <Link
                                                                href={bookingsIndex()}
                                                                aria-label="View Details"
                                                                className="inline-flex size-7 items-center justify-center rounded-full border border-slate-200 text-slate-600 transition-colors hover:border-[#01B5E5] hover:text-[#01B5E5] dark:border-slate-700 dark:text-slate-300"
                                                            >
                                                                <ArrowUpRight className="size-3.5" />
                                                            </Link>
                                                        </td>
                                                    </tr>
                                                ))
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Right column: branch statistics and supplies stock */}
                    <div className="space-y-5 lg:space-y-6 xl:col-span-4">
                        {/* Branch statistics card */}
                        <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-xs sm:rounded-3xl sm:p-6 dark:border-slate-800 dark:bg-slate-900">
                            {/* Header */}
                            <div className="flex items-center justify-between">
                                <h3 className="text-sm font-extrabold tracking-tight text-slate-900 sm:text-base dark:text-white">
                                    Branch Statistics
                                </h3>
                                <Link
                                    href={reportsIndex()}
                                    aria-label="View branch reports"
                                    className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                                >
                                    <MoreHorizontal className="size-4" />
                                </Link>
                            </div>

                            {/* Circular progress ring */}
                            <div className="mt-5 flex flex-col items-center text-center sm:mt-6">
                                <div className="relative flex size-28 items-center justify-center sm:size-32">
                                    {/* SVG Ring */}
                                    <svg
                                        className="size-full -rotate-90"
                                        viewBox="0 0 36 36"
                                    >
                                        <path
                                            className="text-slate-100 dark:text-slate-800"
                                            strokeWidth="2.5"
                                            stroke="currentColor"
                                            fill="none"
                                            d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                                        />
                                        <path
                                            className="text-[#01B5E5] transition-all duration-1000 ease-out"
                                            strokeDasharray={`${capacityPercentage}, 100`}
                                            strokeWidth="2.5"
                                            strokeLinecap="round"
                                            stroke="currentColor"
                                            fill="none"
                                            d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                                        />
                                    </svg>

                                    {/* Center CleanQo Brand Mark Emblem */}
                                    <div className="absolute inset-0 flex items-center justify-center">
                                        <div className="flex size-16 items-center justify-center rounded-full bg-sky-50 p-2.5 shadow-xs ring-4 ring-white sm:size-18 sm:p-3 dark:bg-sky-950 dark:ring-slate-900">
                                            <img
                                                src="/img/cleanqo.avif"
                                                alt="CleanQo Emblem"
                                                className="size-9 object-contain sm:size-11"
                                            />
                                        </div>
                                    </div>

                                    {/* Badge on Ring */}
                                    <span className="absolute top-0 right-1 rounded-full bg-[#01B5E5] px-1.5 py-0.5 text-[9px] font-black text-white shadow-xs">
                                        {capacityPercentage}%
                                    </span>
                                </div>

                                <div className="mt-4">
                                    <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">
                                        Good Day, {userName} 👋
                                    </h4>
                                    <p className="mt-1 text-[11px] font-medium text-slate-400">
                                        {branchStats?.summary_text ??
                                            'Holy Spirit branch operations are live and running smoothly.'}
                                    </p>
                                </div>
                            </div>

                            {/* Weekly intake load chart */}
                            <div className="mt-5 rounded-2xl bg-slate-50/80 p-3.5 sm:mt-6 sm:p-4 dark:bg-slate-800/50">
                                <div className="mb-3 flex items-center justify-between text-[10px] font-bold text-slate-400">
                                    <span>Weekly Intake (KG)</span>
                                    <span className="font-extrabold text-[#01B5E5]">
                                        Goal: {stats?.daily_goal_kg ?? 250}{' '}
                                        KG/day
                                    </span>
                                </div>
                                <div className="flex h-28 items-end justify-between gap-2 px-1 sm:gap-3">
                                    {weeklyIntake.length === 0 ? (
                                        <div className="flex h-full w-full items-center justify-center text-xs text-slate-400">
                                            No intake data recorded this week.
                                        </div>
                                    ) : (
                                        weeklyIntake.map((item) => (
                                            <div
                                                key={item.day}
                                                className="flex h-full flex-1 flex-col items-center justify-end gap-1.5"
                                            >
                                                {/* Bar Track & Fill */}
                                                <div className="relative flex h-20 w-full items-end justify-center rounded-lg bg-slate-200/60 p-0.5 dark:bg-slate-700/50">
                                                    <div
                                                        className={`w-full rounded-md transition-all duration-500 ${
                                                            item.isToday
                                                                ? 'bg-[#01B5E5] shadow-xs ring-1 ring-sky-300'
                                                                : 'bg-sky-400/80 hover:bg-sky-500 dark:bg-sky-600'
                                                        }`}
                                                        style={{
                                                            height: item.height,
                                                        }}
                                                        title={`${item.day}: ${item.kg}`}
                                                    />
                                                </div>
                                                <span
                                                    className={`text-[10px] font-bold ${item.isToday ? 'text-[#01B5E5]' : 'text-slate-400'}`}
                                                >
                                                    {item.day}
                                                </span>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>

                            {/* ON-DUTY OPERATORS LIST */}
                            <div className="mt-5 space-y-3.5 sm:mt-6 sm:space-y-4">
                                <div className="flex items-center justify-between">
                                    <h4 className="text-xs font-extrabold tracking-tight text-slate-900 dark:text-white">
                                        On-Duty Branch Staff
                                    </h4>
                                    <Link
                                        href={staffIndex()}
                                        aria-label="Add or view staff"
                                        className="flex size-6 items-center justify-center rounded-full border border-slate-200 text-slate-500 hover:text-slate-900 dark:border-slate-700 dark:text-slate-400"
                                    >
                                        <Plus className="size-3.5" />
                                    </Link>
                                </div>

                                <div className="space-y-3">
                                    {onDutyOperators.length === 0 ? (
                                        <div className="py-4 text-center text-xs text-slate-400">
                                            No staff currently on duty.
                                        </div>
                                    ) : (
                                        onDutyOperators.map((staff) => (
                                            <div
                                                key={staff.name}
                                                className="flex items-center justify-between"
                                            >
                                                <div className="flex items-center gap-2.5">
                                                    <div
                                                        className={`flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${staff.badgeColor}`}
                                                    >
                                                        {staff.initials}
                                                    </div>
                                                    <div className="flex flex-col">
                                                        <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                                                            {staff.name}
                                                        </span>
                                                        <span className="text-[10px] font-medium text-slate-400">
                                                            {staff.role}
                                                        </span>
                                                    </div>
                                                </div>

                                                <Link
                                                    href={bookingsIndex()}
                                                    className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50/60 px-2.5 py-1 text-[10px] font-bold text-[#01B5E5] transition-colors hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950 dark:text-sky-300"
                                                >
                                                    <UserCheck className="size-3" />
                                                    <span>Assign</span>
                                                </Link>
                                            </div>
                                        ))
                                    )}
                                </div>

                                {/* Full Width Button */}
                                <Link
                                    href={staffIndex()}
                                    className="block w-full rounded-2xl bg-sky-50 py-2.5 text-center text-xs font-bold text-[#01B5E5] transition-colors hover:bg-sky-100 dark:bg-sky-950/60 dark:text-sky-300"
                                >
                                    See All Branch Staff
                                </Link>
                            </div>
                        </div>

                        {/* Supplies and inventory status card */}
                        <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-xs sm:rounded-3xl sm:p-6 dark:border-slate-800 dark:bg-slate-900">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <Boxes className="size-4 text-[#01B5E5]" />
                                    <h3 className="text-sm font-extrabold tracking-tight text-slate-900 dark:text-white">
                                        Supplies & Detergent Stock
                                    </h3>
                                </div>
                                <Link
                                    href={suppliesIndex()}
                                    className="text-[11px] font-bold text-[#01B5E5] hover:underline"
                                >
                                    Manage
                                </Link>
                            </div>

                            <div className="mt-4 space-y-3">
                                {supplyItems.length === 0 ? (
                                    <div className="py-4 text-center text-xs text-slate-400">
                                        No supply inventory records found.
                                    </div>
                                ) : (
                                    supplyItems.map((item) => (
                                        <div
                                            key={item.id}
                                            className="rounded-2xl border border-slate-100 bg-slate-50/50 p-3 sm:p-3.5 dark:border-slate-800/80 dark:bg-slate-800/40"
                                        >
                                            <div className="flex items-center justify-between">
                                                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                                                    {item.name}
                                                </span>
                                                <span
                                                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10.5px] font-semibold whitespace-nowrap ${
                                                        item.status ===
                                                        'Low Stock'
                                                            ? 'border-amber-200 bg-amber-500/10 text-amber-600 dark:border-amber-900/50 dark:text-amber-400'
                                                            : 'border-emerald-200 bg-emerald-500/10 text-emerald-600 dark:border-emerald-900/50 dark:text-emerald-400'
                                                    }`}
                                                >
                                                    {item.status ===
                                                        'Low Stock' && (
                                                        <AlertTriangle className="size-3" />
                                                    )}
                                                    {item.status}
                                                </span>
                                            </div>

                                            <div className="mt-2.5 space-y-1.5">
                                                <div className="flex justify-between text-[11px]">
                                                    <span className="text-slate-400">
                                                        Capacity: {item.amount}
                                                    </span>
                                                    <span className="font-bold text-slate-700 dark:text-slate-300">
                                                        {item.level}%
                                                    </span>
                                                </div>
                                                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-700">
                                                    <div
                                                        className={`h-full rounded-full transition-all duration-500 ${item.color}`}
                                                        style={{
                                                            width: `${item.level}%`,
                                                        }}
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}

Dashboard.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard',
            href: dashboard(),
        },
    ],
};
