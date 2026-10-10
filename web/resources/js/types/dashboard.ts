export interface EquipmentBay {
    id: string;
    name: string;
    code?: string;
    type: 'washer' | 'dryer';
    stack_bay?: number;
    stack_position?: 'top' | 'bottom';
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
    status: 'Running' | 'Paused' | 'Idle' | 'Completed';
}

export interface LaundryQueueItem {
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
    status:
        | 'In Wash'
        | 'Drying'
        | 'Ready for Pickup'
        | 'Completed'
        | 'Pending Queue'
        | 'Assigned'
        | 'Cancelled';
}

export interface DashboardSupplyItem {
    id: string;
    name: string;
    category: string;
    level: number;
    amount: string;
    status: 'Good' | 'Low Stock' | 'Optimal';
    color: string;
}

export interface OnDutyOperator {
    name: string;
    role: string;
    initials: string;
    badgeColor: string;
}

export interface WeeklyIntakeDay {
    day: string;
    kg: string;
    height: string;
    isToday: boolean;
}

export interface DashboardStats {
    today_intake_kg: number;
    daily_goal_kg: number;
    intake_label: string;
    running_machines: number;
    active_machines: number;
    total_machines: number;
    machines_label: string;
    gross_revenue: number;
    gross_revenue_formatted: string;
    orders_count: number;
    orders_label: string;
}

export interface DashboardBranchStatistics {
    capacity_percentage: number;
    active_units: number;
    total_units: number;
    summary_text: string;
    weekly_intake: WeeklyIntakeDay[];
}

export interface DashboardData {
    stats?: DashboardStats;
    branch_statistics?: DashboardBranchStatistics;
    equipment_bays?: EquipmentBay[];
    recent_batches?: LaundryQueueItem[];
    on_duty_operators?: OnDutyOperator[];
    supply_items?: DashboardSupplyItem[];
}

export interface DashboardProps {
    dashboard?: DashboardData;
}
