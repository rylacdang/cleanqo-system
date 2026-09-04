import { Head, usePage } from '@inertiajs/react';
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
    Thermometer,
    UserCheck,
    Wind,
} from 'lucide-react';
import { useState } from 'react';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { dashboard } from '@/routes';

interface EquipmentBay {
    id: string;
    name: string;
    type: 'washer' | 'dryer';
    capacity: string;
    tag: string;
    tagColor: string;
    title: string;
    operator: string;
    operatorInitials: string;
    operatorBadgeColor: string;
    progress: number;
    timeRemaining: string;
    temp: string;
    status: 'Running' | 'Idle' | 'Completed';
}

interface LaundryQueueItem {
    id: string;
    ticketNo: string;
    customer: string;
    operator: string;
    operatorInitials: string;
    operatorBadgeColor: string;
    date: string;
    serviceTag: string;
    serviceColor: string;
    weightOrPieces: string;
    status: 'In Wash' | 'Drying' | 'Ready for Pickup';
}

interface SupplyItem {
    id: string;
    name: string;
    category: string;
    level: number;
    amount: string;
    status: 'Good' | 'Low Stock' | 'Optimal';
    color: string;
}

const EQUIPMENT_BAYS: EquipmentBay[] = [
    {
        id: 'W-01',
        name: 'Washer Bay 01',
        type: 'washer',
        capacity: '15 KG',
        tag: 'WASH & RINSE',
        tagColor:
            'bg-[#01B5E5]/10 text-[#01B5E5] dark:bg-[#01B5E5]/20 dark:text-sky-300',
        title: 'Heavy Eco Rinse & High Spin Cycle',
        operator: 'Maria Santos',
        operatorInitials: 'MS',
        operatorBadgeColor: 'bg-[#01B5E5] text-white',
        progress: 76,
        timeRemaining: '14 mins left',
        temp: '40°C Warm',
        status: 'Running',
    },
    {
        id: 'D-01',
        name: 'Turbo Dryer 01',
        type: 'dryer',
        capacity: '15 KG',
        tag: 'HIGH HEAT DRY',
        tagColor: 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300',
        title: 'Anti-Crease High Heat Tumble',
        operator: 'Aris Cruz',
        operatorInitials: 'AC',
        operatorBadgeColor: 'bg-sky-600 text-white',
        progress: 88,
        timeRemaining: '8 mins left',
        temp: '65°C High',
        status: 'Running',
    },
    {
        id: 'W-02',
        name: 'Washer Bay 02',
        type: 'washer',
        capacity: '20 KG',
        tag: 'DELICATES & SOAK',
        tagColor:
            'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
        title: 'Fabric Softener Enzyme Deep Soak',
        operator: 'Maria Santos',
        operatorInitials: 'MS',
        operatorBadgeColor: 'bg-[#01B5E5] text-white',
        progress: 42,
        timeRemaining: '24 mins left',
        temp: '30°C Mild',
        status: 'Running',
    },
];

const RECENT_BATCHES: LaundryQueueItem[] = [
    {
        id: '1',
        ticketNo: 'CQ-1081',
        customer: 'Elena Rostova',
        operator: 'Maria Santos',
        operatorInitials: 'MS',
        operatorBadgeColor: 'bg-[#01B5E5] text-white',
        date: 'Today, 2:30 PM',
        serviceTag: 'WASH, DRY & FOLD',
        serviceColor: 'bg-[#01B5E5]/10 text-[#01B5E5]',
        weightOrPieces: '8.4 KG Garments',
        status: 'In Wash',
    },
    {
        id: '2',
        ticketNo: 'CQ-1082',
        customer: 'Marcus Vance',
        operator: 'Aris Cruz',
        operatorInitials: 'AC',
        operatorBadgeColor: 'bg-sky-600 text-white',
        date: 'Today, 3:15 PM',
        serviceTag: 'DRY CLEANING',
        serviceColor:
            'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300',
        weightOrPieces: '3 Pcs Business Suits',
        status: 'Drying',
    },
    {
        id: '3',
        ticketNo: 'CQ-1083',
        customer: 'Gabriel Santos',
        operator: 'John Doe',
        operatorInitials: 'JD',
        operatorBadgeColor: 'bg-slate-700 text-white',
        date: 'Today, 1:40 PM',
        serviceTag: 'COMFORTER & LINENS',
        serviceColor:
            'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
        weightOrPieces: '12.0 KG Heavy Comforter',
        status: 'Ready for Pickup',
    },
];

const SUPPLY_ITEMS: SupplyItem[] = [
    {
        id: '1',
        name: 'Eco-Surfactant Liquid Detergent',
        category: 'Main Wash Liquid',
        level: 78,
        amount: '39L / 50L',
        status: 'Good',
        color: 'bg-[#01B5E5]',
    },
    {
        id: '2',
        name: 'Lavender Fabric Conditioner',
        category: 'Softener & Fragrance',
        level: 24,
        amount: '12L / 50L',
        status: 'Low Stock',
        color: 'bg-amber-500',
    },
    {
        id: '3',
        name: 'Oxygen Color-Safe Brightener',
        category: 'Stain & Brightening',
        level: 92,
        amount: '46L / 50L',
        status: 'Optimal',
        color: 'bg-emerald-500',
    },
];

const ON_DUTY_OPERATORS = [
    {
        name: 'Maria Santos',
        role: 'Master Washer Lead',
        initials: 'MS',
        badgeColor: 'bg-[#01B5E5] text-white',
    },
    {
        name: 'Aris Cruz',
        role: 'Dryer Specialist',
        initials: 'AC',
        badgeColor: 'bg-sky-600 text-white',
    },
    {
        name: 'John Doe',
        role: 'Logistics & Packaging',
        initials: 'JD',
        badgeColor: 'bg-slate-700 text-white',
    },
];

export default function Dashboard() {
    const page = usePage();
    const { auth } = page.props;
    const userName = auth.user?.name || 'Cleanqo Admin';
    const [searchQuery, setSearchQuery] = useState('');

    return (
        <>
            <Head title="Dashboard" />

            <div className="min-h-screen bg-white p-3 text-slate-800 antialiased sm:p-5 lg:p-8 dark:bg-slate-950 dark:text-slate-100">
                <div className="grid grid-cols-1 gap-5 lg:gap-6 xl:grid-cols-12">
                    {/* CENTER MAIN COLUMN (8 cols) */}
                    <div className="space-y-5 lg:space-y-6 xl:col-span-8">
                        {/* TOP SEARCH & UTILITY ROW (FULLY RESPONSIVE) */}
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            {/* Mobile Hamburger + Pill Search */}
                            <div className="flex flex-1 items-center gap-2">
                                <SidebarTrigger className="flex size-10 shrink-0 items-center justify-center rounded-full border border-slate-200/80 bg-white text-slate-600 shadow-xs md:hidden dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300" />

                                <div className="relative max-w-xl flex-1">
                                    <Search className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
                                    <input
                                        type="text"
                                        placeholder="Search ticket #, customer, machines..."
                                        value={searchQuery}
                                        onChange={(e) =>
                                            setSearchQuery(e.target.value)
                                        }
                                        className="w-full rounded-full border border-slate-200/80 bg-white py-2.5 pr-4 pl-10 text-xs font-medium text-slate-800 shadow-xs transition-colors outline-none placeholder:text-slate-400 focus:border-[#01B5E5] dark:border-slate-800 dark:bg-slate-900 dark:text-white"
                                    />
                                </div>
                            </div>

                            {/* Utility Buttons: Mail, Bell, Profile */}
                            <div className="flex items-center justify-end gap-2.5 sm:gap-3">
                                <button
                                    type="button"
                                    aria-label="Messages"
                                    className="flex size-9 items-center justify-center rounded-full border border-slate-200/80 bg-white text-slate-600 shadow-xs transition-colors hover:text-[#01B5E5] sm:size-10 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
                                >
                                    <Mail className="size-4" />
                                </button>

                                <button
                                    type="button"
                                    aria-label="Notifications"
                                    className="relative flex size-9 items-center justify-center rounded-full border border-slate-200/80 bg-white text-slate-600 shadow-xs transition-colors hover:text-[#01B5E5] sm:size-10 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
                                >
                                    <Bell className="size-4" />
                                    <span className="absolute top-2 right-2 size-2 rounded-full bg-rose-500 ring-2 ring-white dark:ring-slate-900" />
                                </button>

                                {/* User Profile Pill */}
                                <div className="flex items-center gap-2 rounded-full border border-slate-200/80 bg-white py-1 pr-3 pl-1 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                                    <div className="flex size-7 items-center justify-center rounded-full bg-[#01B5E5]/15 p-1 sm:size-8">
                                        <img
                                            src="/img/cleanqo.avif"
                                            alt="Cleanqo Avatar"
                                            className="size-5 object-contain"
                                        />
                                    </div>
                                    <span className="hidden text-xs font-bold text-slate-800 sm:inline dark:text-slate-200">
                                        {userName}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* HERO BANNER - CLEANQO HOLY SPIRIT BRANCH */}
                        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#01B5E5] via-[#009BC4] to-[#007EA7] p-5 text-white shadow-md sm:rounded-3xl sm:p-7 lg:p-8">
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
                                    src="/img/dynamic-pose-action.avif"
                                    alt="Cleanqo Laundry Mascot"
                                    className="h-44 w-auto object-contain drop-shadow-2xl sm:h-52 md:h-56 lg:h-64"
                                />
                            </div>

                            <div className="relative z-10 max-w-xs space-y-3 sm:max-w-md lg:max-w-lg">
                                <div className="inline-flex items-center gap-2 rounded-full bg-white/25 px-3 py-1 text-[10px] font-extrabold tracking-wider text-white uppercase backdrop-blur-xs sm:text-[11px]">
                                    <span>CLEANQO</span>
                                    <span>•</span>
                                    <span>HOLY SPIRIT BRANCH</span>
                                </div>
                                <h1 className="text-xl leading-snug font-black tracking-tight text-white sm:text-2xl lg:text-3xl">
                                    Effortless Laundry Care & Daily Branch
                                    Operations
                                </h1>
                                <p className="text-xs font-medium text-white/90">
                                    Live tracking of garment intake,
                                    washer/dryer cycles, and customer pickups.
                                </p>

                                <div className="pt-2">
                                    <button
                                        type="button"
                                        className="inline-flex items-center gap-3 rounded-full bg-slate-950 px-5 py-2.5 text-xs font-bold text-white shadow-lg transition-transform hover:scale-105 active:scale-95"
                                    >
                                        <span>New Batch Intake</span>
                                        <span className="flex size-5 items-center justify-center rounded-full bg-white text-slate-950">
                                            <ArrowRight className="size-3 stroke-[3]" />
                                        </span>
                                    </button>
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
                                            184.5 KG / 250 KG Goal
                                        </span>
                                        <h4 className="text-xs font-black text-slate-800 dark:text-slate-200">
                                            Daily Load Intake
                                        </h4>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    aria-label="Options"
                                    className="text-slate-400 hover:text-slate-600"
                                >
                                    <MoreVertical className="size-4" />
                                </button>
                            </div>

                            {/* Card 2: 10 Total Machines Status */}
                            <div className="flex items-center justify-between rounded-2xl border border-slate-100 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                                <div className="flex items-center gap-3">
                                    <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-sky-50 text-sky-600 dark:bg-sky-950 dark:text-sky-400">
                                        <Cpu className="size-5" />
                                    </div>
                                    <div>
                                        <span className="text-[10px] font-semibold text-slate-400">
                                            8 / 10 Active Units
                                        </span>
                                        <h4 className="text-xs font-black text-slate-800 dark:text-slate-200">
                                            Machines Running
                                        </h4>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    aria-label="Options"
                                    className="text-slate-400 hover:text-slate-600"
                                >
                                    <MoreVertical className="size-4" />
                                </button>
                            </div>

                            {/* Card 3: Today's Revenue */}
                            <div className="flex items-center justify-between rounded-2xl border border-slate-100 bg-white p-4 shadow-xs sm:col-span-2 lg:col-span-1 dark:border-slate-800 dark:bg-slate-900">
                                <div className="flex items-center gap-3">
                                    <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400">
                                        <Droplets className="size-5" />
                                    </div>
                                    <div>
                                        <span className="text-[10px] font-semibold text-slate-400">
                                            82 Invoiced Batches
                                        </span>
                                        <h4 className="text-xs font-black text-slate-800 dark:text-slate-200">
                                            ₱24,650.00 Sales
                                        </h4>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    aria-label="Options"
                                    className="text-slate-400 hover:text-slate-600"
                                >
                                    <MoreVertical className="size-4" />
                                </button>
                            </div>
                        </div>

                        {/* SECTION 1: "ACTIVE MACHINE BAYS" */}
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
                                        aria-label="Previous"
                                        className="flex size-7 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-xs transition-colors hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400"
                                    >
                                        <ChevronLeft className="size-4" />
                                    </button>
                                    <button
                                        type="button"
                                        aria-label="Next"
                                        className="flex size-7 items-center justify-center rounded-full bg-[#01B5E5] text-white shadow-xs transition-colors hover:bg-[#009BC4]"
                                    >
                                        <ChevronRight className="size-4" />
                                    </button>
                                </div>
                            </div>

                            {/* 3 Visual Machine Cards */}
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                {EQUIPMENT_BAYS.map((bay) => (
                                    <div
                                        key={bay.id}
                                        className="group rounded-2xl border border-slate-100 bg-white p-4 shadow-xs transition-all hover:border-[#01B5E5]/30 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
                                    >
                                        {/* Machine Header */}
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-2">
                                                <div className="flex size-9 items-center justify-center rounded-xl bg-[#01B5E5]/10 text-[#01B5E5]">
                                                    {bay.type === 'washer' ? (
                                                        <RefreshCw className="size-4 animate-spin [animation-duration:8s]" />
                                                    ) : (
                                                        <Wind className="size-4 animate-pulse" />
                                                    )}
                                                </div>
                                                <div>
                                                    <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                                                        {bay.name}
                                                    </h3>
                                                    <span className="text-[10px] text-slate-400">
                                                        Capacity: {bay.capacity}
                                                    </span>
                                                </div>
                                            </div>

                                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                                                <span className="size-1.5 animate-pulse rounded-full bg-emerald-500" />
                                                {bay.status}
                                            </span>
                                        </div>

                                        {/* Cycle Description */}
                                        <div className="mt-3 space-y-1">
                                            <span
                                                className={`inline-block rounded-md px-2 py-0.5 text-[9px] font-extrabold tracking-wider uppercase ${bay.tagColor}`}
                                            >
                                                {bay.tag}
                                            </span>
                                            <p className="line-clamp-1 text-xs font-bold text-slate-800 dark:text-slate-200">
                                                {bay.title}
                                            </p>
                                        </div>

                                        {/* Progress Bar & Timer */}
                                        <div className="mt-3 space-y-1.5">
                                            <div className="flex justify-between text-[11px]">
                                                <span className="font-semibold text-slate-500">
                                                    Progress
                                                </span>
                                                <span className="font-bold text-[#01B5E5]">
                                                    {bay.progress}%
                                                </span>
                                            </div>
                                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                                                <div
                                                    className="h-full rounded-full bg-[#01B5E5] transition-all duration-500"
                                                    style={{
                                                        width: `${bay.progress}%`,
                                                    }}
                                                />
                                            </div>
                                        </div>

                                        {/* Footer: Operator & Temp */}
                                        <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-[11px] dark:border-slate-800">
                                            <div className="flex items-center gap-1.5 text-slate-500">
                                                <Clock className="size-3 text-slate-400" />
                                                <span>{bay.timeRemaining}</span>
                                            </div>
                                            <div className="flex items-center gap-1 text-slate-500">
                                                <Thermometer className="size-3 text-[#01B5E5]" />
                                                <span>{bay.temp}</span>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* SECTION 2: "RECENT CUSTOMER BATCHES" */}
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
                                <a
                                    href="#all-batches"
                                    className="text-xs font-bold text-[#01B5E5] hover:underline"
                                >
                                    See all batches
                                </a>
                            </div>

                            {/* Batches Table Container (Smooth Horizontal Scroll on Mobile) */}
                            <div className="overflow-hidden rounded-2xl border border-slate-100 bg-white p-3 shadow-xs sm:p-4 dark:border-slate-800 dark:bg-slate-900">
                                <div className="overflow-x-auto">
                                    <table className="w-full min-w-[500px] text-left text-xs">
                                        <thead>
                                            <tr className="border-b border-slate-100 text-[10px] font-bold tracking-wider text-slate-400 uppercase dark:border-slate-800">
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
                                            {RECENT_BATCHES.map((batch) => (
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
                                                                <span className="font-bold text-slate-800 dark:text-slate-200">
                                                                    {
                                                                        batch.customer
                                                                    }
                                                                </span>
                                                                <span className="text-[10px] font-semibold text-[#01B5E5]">
                                                                    {
                                                                        batch.ticketNo
                                                                    }{' '}
                                                                    •{' '}
                                                                    {batch.date}
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </td>

                                                    {/* Service Type Tag */}
                                                    <td className="py-3">
                                                        <span
                                                            className={`inline-block rounded-md px-2 py-0.5 text-[10px] font-bold ${batch.serviceColor}`}
                                                        >
                                                            {batch.serviceTag}
                                                        </span>
                                                    </td>

                                                    {/* Description */}
                                                    <td className="py-3 font-semibold text-slate-700 dark:text-slate-300">
                                                        {batch.weightOrPieces}
                                                    </td>

                                                    {/* Status Badge */}
                                                    <td className="py-3">
                                                        <span
                                                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                                                batch.status ===
                                                                'Ready for Pickup'
                                                                    ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                                                                    : 'bg-[#01B5E5]/10 text-[#01B5E5]'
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
                                                        <button
                                                            type="button"
                                                            aria-label="View Details"
                                                            className="inline-flex size-7 items-center justify-center rounded-full border border-slate-200 text-slate-600 transition-colors hover:border-[#01B5E5] hover:text-[#01B5E5] dark:border-slate-700 dark:text-slate-300"
                                                        >
                                                            <ArrowUpRight className="size-3.5" />
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* RIGHT COLUMN: BRANCH STATISTICS + SUPPLIES STOCK (4 cols) */}
                    <div className="space-y-5 lg:space-y-6 xl:col-span-4">
                        {/* CARD 1: BRANCH STATISTICS */}
                        <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-xs sm:rounded-3xl sm:p-6 dark:border-slate-800 dark:bg-slate-900">
                            {/* Header */}
                            <div className="flex items-center justify-between">
                                <h3 className="text-sm font-extrabold tracking-tight text-slate-900 sm:text-base dark:text-white">
                                    Branch Statistics
                                </h3>
                                <button
                                    type="button"
                                    aria-label="Options"
                                    className="text-slate-400 hover:text-slate-600"
                                >
                                    <MoreHorizontal className="size-4" />
                                </button>
                            </div>

                            {/* CIRCULAR PROGRESS RING */}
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
                                            strokeDasharray="80, 100"
                                            strokeWidth="2.5"
                                            strokeLinecap="round"
                                            stroke="currentColor"
                                            fill="none"
                                            d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                                        />
                                    </svg>

                                    {/* Center Cleanqo Brand Mark Emblem */}
                                    <div className="absolute inset-0 flex items-center justify-center">
                                        <div className="flex size-16 items-center justify-center rounded-full bg-sky-50 p-2.5 shadow-xs ring-4 ring-white sm:size-18 sm:p-3 dark:bg-sky-950 dark:ring-slate-900">
                                            <img
                                                src="/img/cleanqo.avif"
                                                alt="Cleanqo Emblem"
                                                className="size-9 object-contain sm:size-11"
                                            />
                                        </div>
                                    </div>

                                    {/* Badge on Ring */}
                                    <span className="absolute top-0 right-1 rounded-full bg-[#01B5E5] px-1.5 py-0.5 text-[9px] font-black text-white shadow-xs">
                                        80%
                                    </span>
                                </div>

                                <div className="mt-4">
                                    <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">
                                        Good Afternoon, {userName} 👋
                                    </h4>
                                    <p className="mt-1 text-[11px] font-medium text-slate-400">
                                        Holy Spirit branch is running at 80%
                                        capacity (8/10 units active).
                                    </p>
                                </div>
                            </div>

                            {/* WEEKLY INTAKE LOAD CHART */}
                            <div className="mt-5 rounded-2xl bg-slate-50/80 p-3.5 sm:mt-6 sm:p-4 dark:bg-slate-800/50">
                                <div className="mb-3 flex items-center justify-between text-[10px] font-bold text-slate-400">
                                    <span>Weekly Intake (KG)</span>
                                    <span className="font-extrabold text-[#01B5E5]">
                                        Goal: 250 KG/day
                                    </span>
                                </div>
                                <div className="flex h-28 items-end justify-between gap-2 px-1 sm:gap-3">
                                    {[
                                        {
                                            day: 'Mon',
                                            kg: '142 KG',
                                            height: '55%',
                                            isToday: false,
                                        },
                                        {
                                            day: 'Tue',
                                            kg: '198 KG',
                                            height: '78%',
                                            isToday: false,
                                        },
                                        {
                                            day: 'Wed',
                                            kg: '120 KG',
                                            height: '48%',
                                            isToday: false,
                                        },
                                        {
                                            day: 'Thu',
                                            kg: '215 KG',
                                            height: '85%',
                                            isToday: false,
                                        },
                                        {
                                            day: 'Today',
                                            kg: '184.5 KG',
                                            height: '74%',
                                            isToday: true,
                                        },
                                    ].map((item) => (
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
                                    ))}
                                </div>
                            </div>

                            {/* ON-DUTY OPERATORS LIST */}
                            <div className="mt-5 space-y-3.5 sm:mt-6 sm:space-y-4">
                                <div className="flex items-center justify-between">
                                    <h4 className="text-xs font-extrabold tracking-tight text-slate-900 dark:text-white">
                                        On-Duty Branch Staff
                                    </h4>
                                    <button
                                        type="button"
                                        aria-label="Add Operator"
                                        className="flex size-6 items-center justify-center rounded-full border border-slate-200 text-slate-500 hover:text-slate-900 dark:border-slate-700 dark:text-slate-400"
                                    >
                                        <Plus className="size-3.5" />
                                    </button>
                                </div>

                                <div className="space-y-3">
                                    {ON_DUTY_OPERATORS.map((staff) => (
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

                                            <button
                                                type="button"
                                                className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50/60 px-2.5 py-1 text-[10px] font-bold text-[#01B5E5] transition-colors hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950 dark:text-sky-300"
                                            >
                                                <UserCheck className="size-3" />
                                                <span>Assign</span>
                                            </button>
                                        </div>
                                    ))}
                                </div>

                                {/* Full Width Button */}
                                <button
                                    type="button"
                                    className="w-full rounded-2xl bg-sky-50 py-2.5 text-xs font-bold text-[#01B5E5] transition-colors hover:bg-sky-100 dark:bg-sky-950/60 dark:text-sky-300"
                                >
                                    See All Branch Staff
                                </button>
                            </div>
                        </div>

                        {/* CARD 2: SUPPLIES & INVENTORY STATUS */}
                        <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-xs sm:rounded-3xl sm:p-6 dark:border-slate-800 dark:bg-slate-900">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <Boxes className="size-4 text-[#01B5E5]" />
                                    <h3 className="text-sm font-extrabold tracking-tight text-slate-900 dark:text-white">
                                        Supplies & Detergent Stock
                                    </h3>
                                </div>
                                <a
                                    href="#inventory"
                                    className="text-[11px] font-bold text-[#01B5E5] hover:underline"
                                >
                                    Manage
                                </a>
                            </div>

                            <div className="mt-4 space-y-3">
                                {SUPPLY_ITEMS.map((item) => (
                                    <div
                                        key={item.id}
                                        className="rounded-2xl border border-slate-100 bg-slate-50/50 p-3 sm:p-3.5 dark:border-slate-800/80 dark:bg-slate-800/40"
                                    >
                                        <div className="flex items-center justify-between">
                                            <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                                                {item.name}
                                            </span>
                                            <span
                                                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-extrabold ${
                                                    item.status === 'Low Stock'
                                                        ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                                                        : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                                                }`}
                                            >
                                                {item.status ===
                                                    'Low Stock' && (
                                                    <AlertTriangle className="size-2.5" />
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
                                ))}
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
