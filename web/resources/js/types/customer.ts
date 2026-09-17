export interface CustomerItem {
    id: number;
    name: string;
    email: string;
    role: string;
    role_label: string;
    initials: string;
    created_at: string;
    created_at_formatted: string;
}

export interface CustomerOption {
    id: number;
    name: string;
    email: string;
}
