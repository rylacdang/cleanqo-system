import { Link, usePage } from '@inertiajs/react';
import {
    Activity,
    BarChart3,
    Boxes,
    CalendarCheck,
    LayoutGrid,
    LogOut,
    MessageSquare,
    MessageSquareQuote,
    Settings,
    UserCheck,
    UserPlus,
} from 'lucide-react';
import { dashboard, logout } from '@/routes';
import { index as bookingsIndex } from '@/routes/bookings';
import { index as chatIndex } from '@/routes/chat';
import { index as customersIndex } from '@/routes/customers';
import { index as staffIndex } from '@/routes/staff';
import { edit as editProfile } from '@/routes/profile';
import { index as suppliesIndex } from '@/routes/supplies';
import { index as machinesIndex } from '@/routes/machines';
import { index as reportsIndex } from '@/routes/reports';
import { index as reviewsIndex } from '@/routes/reviews';
import AppLogo from '@/components/app-logo';
import OperationStatusBadge from '@/components/operation-status-badge';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    useSidebar,
} from '@/components/ui/sidebar';

export function AppSidebar() {
    const { url } = usePage();
    const { isMobile, setOpenMobile } = useSidebar();

    const isDashboardActive = url === '/dashboard' || url === '/';
    const isBookingsActive = url.startsWith('/bookings');
    const isChatActive = url.startsWith('/chat');
    const isStaffActive = url.startsWith('/staff');
    const isCustomersActive = url.startsWith('/customers');
    const isMachinesActive = url.startsWith('/machines');
    const isSuppliesActive = url.startsWith('/supplies');
    const isReportsActive = url.startsWith('/reports');
    const isReviewsActive = url.startsWith('/reviews');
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
            <SidebarHeader className="flex-row items-center gap-1.5 p-0">
                <Link
                    href={dashboard()}
                    prefetch
                    onClick={handleNavigate}
                    className="flex shrink-0 items-center py-1 outline-hidden transition-opacity hover:opacity-90"
                >
                    <AppLogo
                        className="flex items-center gap-2.5"
                        iconClassName="size-8.5 sm:size-9 object-contain"
                        textClassName="text-lg sm:text-[19px] font-black tracking-tight text-slate-900 dark:text-white"
                        showBg={false}
                    />
                </Link>
                <OperationStatusBadge />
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
                                href={chatIndex()}
                                prefetch
                                onClick={handleNavigate}
                                className={`flex items-center justify-between rounded-2xl px-3.5 py-2.5 text-xs outline-hidden transition-all focus-visible:ring-2 focus-visible:ring-[#01B5E5]/60 focus-visible:ring-inset ${
                                    isChatActive
                                        ? 'bg-[#01B5E5]/10 font-bold text-[#01B5E5]'
                                        : 'font-semibold text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white'
                                }`}
                            >
                                <div className="flex items-center gap-3">
                                    <MessageSquare
                                        className={`size-4 ${isChatActive ? 'text-[#01B5E5]' : 'text-slate-400'}`}
                                    />
                                    <span>Messages</span>
                                </div>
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

                            <Link
                                href={reviewsIndex()}
                                prefetch
                                onClick={handleNavigate}
                                className={`flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-xs outline-hidden transition-all focus-visible:ring-2 focus-visible:ring-[#01B5E5]/60 focus-visible:ring-inset ${
                                    isReviewsActive
                                        ? 'bg-[#01B5E5]/10 font-bold text-[#01B5E5]'
                                        : 'font-semibold text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white'
                                }`}
                            >
                                <MessageSquareQuote
                                    className={`size-4 ${isReviewsActive ? 'text-[#01B5E5]' : 'text-slate-400'}`}
                                />
                                <span>Feedback & Reviews</span>
                            </Link>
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
