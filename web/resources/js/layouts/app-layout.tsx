import { ShopProvider } from '@/hooks/use-shop';
import ShopNotice from '@/components/shop-notice';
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
        <ShopProvider>
            <AppLayoutTemplate breadcrumbs={breadcrumbs}>
                <ShopNotice />
                {children}
            </AppLayoutTemplate>
        </ShopProvider>
    );
}
