import type { LucideIcon } from 'lucide-react';
import { Sparkles, Waves, Wind, Zap } from 'lucide-react';

export type ServiceTypeKey =
    | 'wash'
    | 'dry'
    | 'wash_and_dry'
    | 'wash_and_dry_and_fold';

export interface ServiceTier {
    key: ServiceTypeKey;
    label: string;
    description: string;
    price: number;
    durationMinutes: number;
    isDropOff: boolean;
    icon: LucideIcon;
    badgeBg: string;
    badgeText: string;
}

export const SERVICE_TIERS: ServiceTier[] = [
    {
        key: 'wash',
        label: 'Wash Only',
        description: 'Standard 37-minute cycle.',
        price: 80.0,
        durationMinutes: 37,
        isDropOff: false,
        icon: Waves,
        badgeBg: 'bg-cyan-100 dark:bg-cyan-950',
        badgeText: 'text-cyan-700 dark:text-cyan-300',
    },
    {
        key: 'dry',
        label: 'Dry Only',
        description: '40-minute tumble drying.',
        price: 80.0,
        durationMinutes: 40,
        isDropOff: false,
        icon: Wind,
        badgeBg: 'bg-amber-100 dark:bg-amber-950',
        badgeText: 'text-amber-700 dark:text-amber-300',
    },
    {
        key: 'wash_and_dry',
        label: 'Wash & Dry',
        description: 'Automated combo wash & dry (~77m).',
        price: 160.0,
        durationMinutes: 77,
        isDropOff: false,
        icon: Zap,
        badgeBg: 'bg-sky-100 dark:bg-sky-950',
        badgeText: 'text-[#01B5E5] dark:text-sky-300',
    },
    {
        key: 'wash_and_dry_and_fold',
        label: 'Wash, Dry & Fold',
        description: 'Full staff drop-off service & pack.',
        price: 275.0,
        durationMinutes: 90,
        isDropOff: true,
        icon: Sparkles,
        badgeBg: 'bg-indigo-100 dark:bg-indigo-950',
        badgeText: 'text-indigo-700 dark:text-indigo-300',
    },
];

import type { CustomerOption } from './customer';
import type { MachineOption } from './machine';
import type { StaffOption } from './staff';
import type { SupplyOption } from './supply';

export type { CustomerOption, MachineOption, StaffOption, SupplyOption };

export type BookingStatusKey =
    | 'pending'
    | 'assigned'
    | 'in_progress'
    | 'washing'
    | 'drying'
    | 'folding'
    | 'ready_for_pickup'
    | 'completed'
    | 'cancelled';

export interface StatusOption {
    value: string;
    label: string;
    badge?: string;
}

export interface ServiceTypeOption {
    value: string;
    label: string;
    price_per_load: number;
    badge: string;
}

export interface BookingStatusHistoryItem {
    id: number;
    previous_status?: string | null;
    previous_status_label?: string | null;
    previous_status_badge?: string | null;
    new_status: string;
    new_status_label?: string;
    new_status_badge?: string;
    action: string;
    action_label?: string;
    notes?: string | null;
    actor?: {
        id: number;
        name: string;
    } | null;
    created_at?: string;
    created_at_formatted?: string;
    created_at_human?: string;
}

export interface BookingSupplyLineItem {
    id: number;
    supply_id: number;
    supply_name: string;
    quantity: number;
    unit_price: number;
    subtotal: number;
}

export interface BookingItem {
    pickup_delayed?: boolean;
    pickup_reviewed_at?: string | null;
    id: number;
    booking_code: string;
    queue_priority?: 0 | 1 | 2;
    queue_priority_label?: string;
    customer_name: string;
    customer_phone?: string;
    assigned_staff_id?: number | null;
    assigned_staff?: { id: number; name: string; email: string } | null;
    assigned_machine_id?: number | null;
    assigned_machine?: {
        id: number;
        name: string;
        code: string;
        status: string;
        type?: 'washer' | 'dryer';
        stack_bay?: number;
        stack_position?: 'top' | 'bottom';
    } | null;
    assigned_washer_id?: number | null;
    assigned_washer?: {
        id: number;
        name: string;
        code: string;
        status: string;
        type?: 'washer' | 'dryer';
        stack_bay?: number;
        stack_position?: 'top' | 'bottom';
    } | null;
    assigned_dryer_id?: number | null;
    assigned_dryer?: {
        id: number;
        name: string;
        code: string;
        status: string;
        type?: 'washer' | 'dryer';
        stack_bay?: number;
        stack_position?: 'top' | 'bottom';
    } | null;
    service_mode?: 'drop_off' | 'self_service';
    service_mode_label?: string;
    is_drop_off?: boolean;
    is_self_service?: boolean;
    service_type: string;
    service_type_label: string;
    service_type_short: string;
    service_type_badge: string;
    slot_status: string;
    slot_status_label: string;
    slot_status_badge: string;
    status: string;
    status_label: string;
    status_badge: string;
    can_cancel?: boolean;
    intake_status: 'awaiting_intake' | 'confirmed';
    intake_confirmed_at: string | null;
    weight_kg: number | null;
    loads_count: number | null;
    price_per_load: number;
    total_amount: number | null;
    payment_status: string;
    payment_method: string;
    dropped_off_at?: string;
    dropped_off_formatted?: string;
    estimated_pickup_at?: string;
    estimated_pickup_formatted?: string;
    estimated_pickup_human?: string;
    completed_at?: string;
    completed_formatted?: string;
    claimed_at?: string;
    special_notes?: string;
    items?: BookingSupplyLineItem[];
    supplies_total?: number;
    status_history?: BookingStatusHistoryItem[];
    created_at?: string;
    created_at_formatted?: string;
}
