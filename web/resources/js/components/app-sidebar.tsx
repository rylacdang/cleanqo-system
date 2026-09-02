import { Link } from '@inertiajs/react';
import type { InertiaLinkProps } from '@inertiajs/react';
import {
    Activity,
    BarChart3,
    Boxes,
    LayoutGrid,
    LogOut,
    MessageSquareQuote,
    Receipt,
    Settings,
    Tags,
    UserCheck,
    UserPlus,
} from 'lucide-react';
import AppLogo from '@/components/app-logo';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
} from '@/components/ui/sidebar';
import { dashboard, logout } from '@/routes';

interface NavModule {
    title: string;
    href: NonNullable<InertiaLinkProps['href']>;
    icon: React.ComponentType<{ className?: string }>;
    active?: boolean;
}

interface StaffMember {
    name: string;
    role: string;
    initials: string;
    badgeColor: string;
}

const PRIMARY_MODULES: NavModule[] = [
    {
        title: 'Dashboard',
        href: dashboard(),
        icon: LayoutGrid,
        active: true,
    },
    {
        title: 'Transactions',
        href: '#transactions',
        icon: Receipt,
    },
    {
        title: 'Machine Monitor',
        href: '#machines',
        icon: Activity,
    },
    {
        title: 'Supplies Inventory',
        href: '#inventory',
        icon: Boxes,
    },
    {
        title: 'Services & Pricing',
        href: '#services-pricing',
        icon: Tags,
    },
];

const MANAGEMENT_MODULES: NavModule[] = [
    {
        title: 'Staff Management',
        href: '#staff',
        icon: UserCheck,
    },
    {
        title: 'Customer Management',
        href: '#customers',
        icon: UserPlus,
    },
    {
        title: 'Reports & Analytics',
        href: '#reports',
        icon: BarChart3,
    },
    {
        title: 'Feedback & Reviews',
        href: '#feedback',
        icon: MessageSquareQuote,
    },
];

const ON_DUTY_STAFF: StaffMember[] = [
    {
        name: 'Maria Santos',
        role: 'Master Washer',
        initials: 'MS',
        badgeColor: 'bg-[#01B5E5] text-white',
    },
    {
        name: 'Aris Cruz',
        role: 'Dryer Lead',
        initials: 'AC',
        badgeColor: 'bg-sky-500 text-white',
    },
    {
        name: 'John Doe',
        role: 'Logistics Finisher',
        initials: 'JD',
        badgeColor: 'bg-slate-700 text-white',
    },
];

export function AppSidebar() {
    return (
        <Sidebar
            collapsible="offcanvas"
            className="border-r border-slate-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
        >
            {/* BRAND LOGO */}
            <SidebarHeader className="p-0">
                <Link
                    href={dashboard()}
                    prefetch
                    className="flex items-center gap-3"
                >
                    <AppLogo />
                </Link>
            </SidebarHeader>

            <SidebarContent className="mt-6 flex flex-1 scrollbar-none flex-col justify-between overflow-y-auto p-0">
                <div className="space-y-6">
                    {/* OPERATIONS MODULES */}
                    <div>
                        <span className="text-[10px] font-extrabold tracking-wider text-slate-400 uppercase dark:text-slate-500">
                            Operations
                        </span>
                        <div className="mt-2 space-y-1">
                            {PRIMARY_MODULES.map((module) => {
                                const Icon = module.icon;
                                return (
                                    <Link
                                        key={module.title}
                                        href={module.href}
                                        className={`flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-xs font-bold transition-all ${
                                            module.active
                                                ? 'bg-[#01B5E5]/10 text-[#01B5E5]'
                                                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white'
                                        }`}
                                    >
                                        <Icon
                                            className={`size-4 ${module.active ? 'text-[#01B5E5]' : 'text-slate-400'}`}
                                        />
                                        <span>{module.title}</span>
                                    </Link>
                                );
                            })}
                        </div>
                    </div>

                    {/* MANAGEMENT MODULES */}
                    <div>
                        <span className="text-[10px] font-extrabold tracking-wider text-slate-400 uppercase dark:text-slate-500">
                            Management
                        </span>
                        <div className="mt-2 space-y-1">
                            {MANAGEMENT_MODULES.map((module) => {
                                const Icon = module.icon;
                                return (
                                    <a
                                        key={module.title}
                                        href={module.href as string}
                                        className="flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-xs font-semibold text-slate-600 transition-all hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                                    >
                                        <Icon className="size-4 text-slate-400" />
                                        <span>{module.title}</span>
                                    </a>
                                );
                            })}
                        </div>
                    </div>

                    {/* ON-DUTY STAFF (ACTIVE EMPLOYEES) */}
                    <div>
                        <span className="text-[10px] font-extrabold tracking-wider text-slate-400 uppercase dark:text-slate-500">
                            On-Duty Staff
                        </span>
                        <div className="mt-2 space-y-2.5">
                            {ON_DUTY_STAFF.map((staff) => (
                                <div
                                    key={staff.name}
                                    className="flex items-center gap-2.5"
                                >
                                    <div
                                        className={`flex size-7 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${staff.badgeColor}`}
                                    >
                                        {staff.initials}
                                    </div>
                                    <div className="flex flex-col leading-tight">
                                        <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                                            {staff.name}
                                        </span>
                                        <span className="text-[10px] font-medium text-slate-400">
                                            {staff.role}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* SETTINGS & LOGOUT */}
                <div className="mt-6 border-t border-slate-100 pt-4 dark:border-slate-800">
                    <span className="text-[10px] font-extrabold tracking-wider text-slate-400 uppercase dark:text-slate-500">
                        System
                    </span>
                    <div className="mt-2 space-y-1">
                        <a
                            href="/settings/profile"
                            className="flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                        >
                            <Settings className="size-4 text-slate-400" />
                            <span>Setting</span>
                        </a>

                        <Link
                            href={logout()}
                            method="post"
                            as="button"
                            className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-50 dark:hover:bg-rose-950/40"
                        >
                            <LogOut className="size-4" />
                            <span>Logout</span>
                        </Link>
                    </div>
                </div>
            </SidebarContent>

            <SidebarFooter className="p-0" />
        </Sidebar>
    );
}
