export type MachineStatus =
    | 'available'
    | 'reserved'
    | 'running'
    | 'completed'
    | 'maintenance'
    | 'out_of_order';

export interface MachineCycle {
    mode: 'wash' | 'dry' | 'wash_and_dry';
    mode_label: string;
    customer_name: string | null;
    order_reference: string | null;
    notes: string | null;
    started_at: string | null;
    started_at_formatted: string | null;
    ends_at: string | null;
    ends_at_formatted: string | null;
    duration_minutes: number;
    remaining_seconds: number;
    remaining_minutes: number;
    remaining_formatted: string;
    progress_percentage: number;
}

export interface MachineItem {
    id: number;
    name: string;
    code: string;
    status: MachineStatus;
    status_label: string;
    status_badge: string;
    capacity_kg: number;
    capacity_formatted: string;
    model_number: string | null;
    serial_number: string | null;
    wash_duration_minutes: number;
    dry_duration_minutes: number;
    current_customer_name?: string | null;
    current_order_reference?: string | null;
    current_cycle: MachineCycle | null;
    total_cycles_count: number;
    last_maintenance_at: string | null;
    last_maintenance_formatted: string | null;
    notes: string | null;
    created_at: string;
    updated_at: string;
}

export interface MachineStatusOption {
    value: string;
    label: string;
    badge: string;
}

export interface CycleModeOption {
    value: string;
    label: string;
    default_minutes: number;
}

export interface MachineOption {
    id: number;
    name: string;
    code: string;
    status: string;
    capacity_kg: string | number;
}

export interface MachineLogItem {
    id: number;
    machine_id: number;
    machine_name: string | null;
    machine_code: string | null;
    action: string;
    cycle_mode: string | null;
    cycle_mode_label: string | null;
    duration_minutes: number | null;
    previous_status: string | null;
    new_status: string | null;
    triggered_by: {
        id: number;
        name: string;
    } | null;
    customer_name: string | null;
    order_reference: string | null;
    notes: string | null;
    started_at: string | null;
    started_at_formatted: string | null;
    completed_at: string | null;
    completed_at_formatted: string | null;
    created_at: string;
    created_at_formatted: string;
}
