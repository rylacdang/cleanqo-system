export interface CustomerItem {
    id: number;
    name: string;
    email: string;
    role: string;
    role_label: string;
    initials: string;
    phone: string | null;
    address: string | null;
    bookings_count: number;
    loyalty_points: number;
    loyalty_priority_eligible: boolean;
    loyalty_priority_threshold: number;
    created_at: string;
    created_at_formatted: string;
}

export interface CustomerOption {
    id: number;
    name: string;
    email: string;
}
