import { OperationProvider } from '@/hooks/use-operation';
import OperationNotice from '@/components/operation-notice';
import AppLayoutTemplate from '@/layouts/app/app-sidebar-layout';
import type { BreadcrumbItem } from '@/types';

export default function AppLayout({
    breadcrumbs = [],
    children,
}: {
    breadcrumbs?: BreadcrumbItem[];
    children: React.ReactNode;
}) {
    return (
        <OperationProvider>
            <AppLayoutTemplate breadcrumbs={breadcrumbs}>
                <OperationNotice />
                {children}
            </AppLayoutTemplate>
        </OperationProvider>
    );
}
