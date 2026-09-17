import { Link, usePage } from '@inertiajs/react';
import {
    Activity,
    BarChart3,
    Boxes,
    CalendarCheck,
    LayoutGrid,
    LogOut,
    MessageSquareQuote,
    Settings,
    UserCheck,
    UserPlus,
} from 'lucide-react';
import { dashboard, logout } from '@/routes';
import { index as bookingsIndex } from '@/routes/bookings';
import { index as customersIndex } from '@/routes/customers';
import { index as staffIndex } from '@/routes/staff';
import { edit as editProfile } from '@/routes/profile';
import { index as suppliesIndex } from '@/routes/supplies';
import { index as machinesIndex } from '@/routes/machines';
import { index as reportsIndex } from '@/routes/reports';
import AppLogo from '@/components/app-logo';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    useSidebar,
} from '@/components/ui/sidebar';

const ON_DUTY_STAFF = [
    {
        name: 'Maria Santos',
        role: 'Master Washer',
        initials: 'MS',
        badgeColor: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
    },
    {
        name: 'Aris Cruz',
        role: 'Dryer Lead',
        initials: 'AC',
        badgeColor: 'bg-sky-500/10 text-sky-600 dark:text-sky-400',
    },
    {
        name: 'John Doe',
        role: 'Logistics Finisher',
        initials: 'JD',
        badgeColor: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400',
    },
];

export function AppSidebar() {
    const { url } = usePage();
    const { isMobile, setOpenMobile } = useSidebar();

    const isDashboardActive = url === '/dashboard' || url === '/';
    const isBookingsActive = url.startsWith('/bookings');
    const isStaffActive = url.startsWith('/staff');
    const isCustomersActive = url.startsWith('/customers');
    const isMachinesActive = url.startsWith('/machines');
    const isSuppliesActive = url.startsWith('/supplies');
    const isReportsActive = url.startsWith('/reports');
    const isSettingsActive = url.startsWith('/settings');

    const handleNavigate = () => {
        if (isMobile) {
            setOpenMobile(false);
        }
    };

    return (
        <Sidebar
            collapsible="offcanvas"
            className="border-r border-slate-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
        >
            <SidebarHeader className="p-0">
                <Link
                    href={dashboard()}
                    prefetch
                    onClick={handleNavigate}
                    className="flex items-center gap-2.5 py-1 outline-hidden transition-opacity hover:opacity-90"
                >
                    <AppLogo
                        className="flex items-center gap-2.5"
                        iconClassName="size-8.5 sm:size-9 object-contain"
                        textClassName="text-lg sm:text-[19px] font-black tracking-tight text-slate-900 dark:text-white"
                        showBg={false}
                    />
                </Link>
            </SidebarHeader>

            <SidebarContent className="mt-5 flex flex-1 scrollbar-none flex-col justify-between overflow-y-auto px-0.5 sm:mt-6">
                <div className="space-y-6">
                    <div>
                        <span className="text-[10px] font-extrabold tracking-wider text-slate-400 uppercase dark:text-slate-500">
                            Operations
                        </span>
                        <div className="mt-2 space-y-1">
                            <Link
                                href={dashboard()}
                                onClick={handleNavigate}
                                className={`flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-xs outline-hidden transition-all focus-visible:ring-2 focus-visible:ring-[#01B5E5]/60 focus-visible:ring-inset ${
                                    isDashboardActive
                                        ? 'bg-[#01B5E5]/10 font-bold text-[#01B5E5]'
                                        : 'font-semibold text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white'
                                }`}
                            >
                                <LayoutGrid
                                    className={`size-4 ${isDashboardActive ? 'text-[#01B5E5]' : 'text-slate-400'}`}
                                />
                                <span>Dashboard</span>
                            </Link>

                            <Link
                                href={bookingsIndex()}
                                prefetch
                                onClick={handleNavigate}
                                className={`flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-xs outline-hidden transition-all focus-visible:ring-2 focus-visible:ring-[#01B5E5]/60 focus-visible:ring-inset ${
                                    isBookingsActive
                                        ? 'bg-[#01B5E5]/10 font-bold text-[#01B5E5]'
                                        : 'font-semibold text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white'
                                }`}
                            >
                                <CalendarCheck
                                    className={`size-4 ${isBookingsActive ? 'text-[#01B5E5]' : 'text-slate-400'}`}
                                />
                                <span>Bookings</span>
                            </Link>

                            <Link
                                href={machinesIndex()}
                                prefetch
                                onClick={handleNavigate}
                                className={`flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-xs outline-hidden transition-all focus-visible:ring-2 focus-visible:ring-[#01B5E5]/60 focus-visible:ring-inset ${
                                    isMachinesActive
                                        ? 'bg-[#01B5E5]/10 font-bold text-[#01B5E5]'
                                        : 'font-semibold text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white'
                                }`}
                            >
                                <Activity
                                    className={`size-4 ${isMachinesActive ? 'text-[#01B5E5]' : 'text-slate-400'}`}
                                />
                                <span>Machine Monitor</span>
                            </Link>

                            <Link
                                href={suppliesIndex()}
                                prefetch
                                onClick={handleNavigate}
                                className={`flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-xs outline-hidden transition-all focus-visible:ring-2 focus-visible:ring-[#01B5E5]/60 focus-visible:ring-inset ${
                                    isSuppliesActive
                                        ? 'bg-[#01B5E5]/10 font-bold text-[#01B5E5]'
                                        : 'font-semibold text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white'
                                }`}
                            >
                                <Boxes
                                    className={`size-4 ${isSuppliesActive ? 'text-[#01B5E5]' : 'text-slate-400'}`}
                                />
                                <span>Supplies Inventory</span>
                            </Link>
                        </div>
                    </div>

                    <div>
                        <span className="text-[10px] font-extrabold tracking-wider text-slate-400 uppercase dark:text-slate-500">
                            Management
                        </span>
                        <div className="mt-2 space-y-1">
                            <Link
                                href={staffIndex()}
                                prefetch
                                onClick={handleNavigate}
                                className={`flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-xs outline-hidden transition-all focus-visible:ring-2 focus-visible:ring-[#01B5E5]/60 focus-visible:ring-inset ${
                                    isStaffActive
                                        ? 'bg-[#01B5E5]/10 font-bold text-[#01B5E5]'
                                        : 'font-semibold text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white'
                                }`}
                            >
                                <UserCheck
                                    className={`size-4 ${isStaffActive ? 'text-[#01B5E5]' : 'text-slate-400'}`}
                                />
                                <span>Staff</span>
                            </Link>

                            <Link
                                href={customersIndex()}
                                prefetch
                                onClick={handleNavigate}
                                className={`flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-xs outline-hidden transition-all focus-visible:ring-2 focus-visible:ring-[#01B5E5]/60 focus-visible:ring-inset ${
                                    isCustomersActive
                                        ? 'bg-[#01B5E5]/10 font-bold text-[#01B5E5]'
                                        : 'font-semibold text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white'
                                }`}
                            >
                                <UserPlus
                                    className={`size-4 ${isCustomersActive ? 'text-[#01B5E5]' : 'text-slate-400'}`}
                                />
                                <span>Customer</span>
                            </Link>

                            <Link
                                href={reportsIndex()}
                                prefetch
                                onClick={handleNavigate}
                                className={`flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-xs outline-hidden transition-all focus-visible:ring-2 focus-visible:ring-[#01B5E5]/60 focus-visible:ring-inset ${
                                    isReportsActive
                                        ? 'bg-[#01B5E5]/10 font-bold text-[#01B5E5]'
                                        : 'font-semibold text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white'
                                }`}
                            >
                                <BarChart3
                                    className={`size-4 ${isReportsActive ? 'text-[#01B5E5]' : 'text-slate-400'}`}
                                />
                                <span>Reports & Analytics</span>
                            </Link>

                            <a
                                href="#feedback"
                                onClick={handleNavigate}
                                className="flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-xs font-semibold text-slate-600 outline-hidden transition-all hover:bg-slate-50 hover:text-slate-900 focus-visible:ring-2 focus-visible:ring-[#01B5E5]/60 focus-visible:ring-inset dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                            >
                                <MessageSquareQuote className="size-4 text-slate-400" />
                                <span>Feedback & Reviews</span>
                            </a>
                        </div>
                    </div>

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

                <div className="mt-6 border-t border-slate-100 pt-4 dark:border-slate-800">
                    <span className="text-[10px] font-extrabold tracking-wider text-slate-400 uppercase dark:text-slate-500">
                        System
                    </span>
                    <div className="mt-2 space-y-1">
                        <Link
                            href={editProfile()}
                            prefetch
                            onClick={handleNavigate}
                            className={`flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-xs outline-hidden transition-all focus-visible:ring-2 focus-visible:ring-[#01B5E5]/60 focus-visible:ring-inset ${
                                isSettingsActive
                                    ? 'bg-[#01B5E5]/10 font-bold text-[#01B5E5]'
                                    : 'font-semibold text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white'
                            }`}
                        >
                            <Settings
                                className={`size-4 ${isSettingsActive ? 'text-[#01B5E5]' : 'text-slate-400'}`}
                            />
                            <span>Settings</span>
                        </Link>

                        <Link
                            href={logout()}
                            method="post"
                            as="button"
                            onClick={handleNavigate}
                            className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-xs font-semibold text-rose-600 outline-hidden transition-colors hover:bg-rose-50 focus-visible:ring-2 focus-visible:ring-rose-500/50 focus-visible:ring-inset dark:hover:bg-rose-950/40"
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
