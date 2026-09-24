export interface ReportFilters {
    start_date: string;
    end_date: string;
    start_formatted: string;
    end_formatted: string;
    comparison_label: string;
}

export interface PaymentMethodItem {
    method: string;
    label: string;
    count: number;
    total: number;
    percentage: number;
}

export interface FinancialSummary {
    gross_revenue: number;
    unpaid_revenue: number;
    total_revenue: number;
    average_order_value: number;
    growth: number | null;
    payment_methods: PaymentMethodItem[];
}

export interface OperationalMetrics {
    total_bookings: number;
    completed_count: number;
    cancelled_count: number;
    completion_rate: number;
    total_weight_kg: number;
    total_loads: number;
    avg_turnaround_minutes: number | null;
    booking_growth: number | null;
    weight_growth: number | null;
}

export interface TimelinePoint {
    date: string;
    label: string;
    day_name: string;
    revenue: number;
    orders: number;
    weight_kg: number;
}

export interface ServiceModeItem {
    label: string;
    count: number;
    revenue: number;
    weight_kg: number;
    percentage: number;
}

export interface ServiceTierItem {
    service_type: string;
    label: string;
    count: number;
    revenue: number;
    percentage: number;
}

export interface HourlyPeakItem {
    hour: number;
    label: string;
    count: number;
    revenue: number;
}

export interface MachineUtilizationItem {
    id: number;
    name: string;
    code: string;
    type?: 'washer' | 'dryer';
    stack_bay?: number;
    stack_position?: 'top' | 'bottom';
    status: string;
    capacity_kg: number;
    period_cycles: number;
    period_kg: number;
    lifetime_cycles: number;
}

export interface StaffPerformanceItem {
    id: number;
    name: string;
    email: string;
    assigned_count: number;
    completed_count: number;
    total_kg: number;
    avg_turnaround_minutes: number | null;
}

export interface TopSupplyItem {
    id: number | null;
    name: string;
    category: string;
    current_stock: number;
    total_qty: number;
    total_sales: number;
}

export interface ReportData {
    period: 'today' | '7d' | '30d' | 'month' | 'custom';
    filters: ReportFilters;
    financial: FinancialSummary;
    operational: OperationalMetrics;
    growth: {
        gross_revenue: number | null;
        total_bookings: number | null;
        total_weight_kg: number | null;
        average_order_value: number | null;
    };
    timeline: TimelinePoint[];
    service_modes: {
        drop_off: ServiceModeItem;
        self_service: ServiceModeItem;
    };
    service_tiers: ServiceTierItem[];
    hourly_peak: HourlyPeakItem[];
    machine_utilization: MachineUtilizationItem[];
    staff_performance: StaffPerformanceItem[];
    top_supplies: TopSupplyItem[];
}
