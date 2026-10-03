import { useShop } from '@/hooks/use-shop';

export default function ShopNotice() {
    const shop = useShop();
    if (shop?.is_open) return null;
    return (
        <div
            role="status"
            className="mx-4 mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-100"
        >
            <p className="font-semibold">
                {shop
                    ? 'Shop temporarily closed'
                    : 'Checking shop availability'}
            </p>
            <p className="mt-1 text-sm">
                {shop
                    ? 'Booking actions and machine countdowns are paused. Existing bookings and chat remain available.'
                    : 'Please wait before making booking changes.'}
            </p>
        </div>
    );
}
