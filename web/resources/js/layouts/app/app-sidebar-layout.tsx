import { AppContent } from '@/components/app-content';
import AppLogo from '@/components/app-logo';
import OperationStatusBadge from '@/components/operation-status-badge';
import { AppShell } from '@/components/app-shell';
import { AppSidebar } from '@/components/app-sidebar';
import { SidebarTrigger } from '@/components/ui/sidebar';
import type { AppLayoutProps } from '@/types';

export default function AppSidebarLayout({ children }: AppLayoutProps) {
    return (
        <AppShell variant="sidebar">
            <AppSidebar />
            <AppContent
                variant="sidebar"
                className="min-w-0 flex-1 overflow-x-clip bg-white dark:bg-slate-950"
            >
                {/* Mobile Top Navigation Bar */}
                <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-200/80 bg-white/95 px-3.5 backdrop-blur-md md:hidden dark:border-slate-800 dark:bg-slate-900/95">
                    <div className="flex items-center gap-2">
                        <SidebarTrigger className="flex size-8 shrink-0 items-center justify-center border-0 bg-transparent p-0 text-slate-700 shadow-none hover:bg-transparent hover:text-slate-900 focus-visible:ring-0 active:bg-transparent dark:text-slate-200 dark:hover:text-white" />
                        <AppLogo />
                    </div>
                    <OperationStatusBadge />
                </header>
                {children}
            </AppContent>
        </AppShell>
    );
}
