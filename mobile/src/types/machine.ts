export type MachineStatus =
  'available' | 'reserved' | 'paused' | 'running' | 'completed' | 'maintenance' | 'out_of_order';

export type MachineCycleMode = 'wash' | 'dry' | 'wash_and_dry' | 'wash_and_dry_and_fold';

export interface MachineCurrentCycle {
  mode: MachineCycleMode;
  mode_label: string;
  customer_name: string | null;
  order_reference: string | null;
  notes: string | null;
  started_at: string | null;
  started_at_formatted: string | null;
  ends_at: string | null;
  ends_at_formatted: string | null;
  duration_minutes: number;
  is_paused?: boolean;
  remaining_seconds: number;
  remaining_minutes: number;
  remaining_formatted: string;
  progress_percentage: number;
}

export type MachineType = 'washer' | 'dryer';
export type StackPosition = 'top' | 'bottom';

export interface MachineItem {
  id: number;
  name: string;
  code: string;
  status: MachineStatus;
  status_label: string;
  status_badge: string;
  capacity_kg: number;
  capacity_formatted: string;
  type?: MachineType;
  type_label?: string;
  stack_bay?: number;
  stack_position?: StackPosition;
  duration_minutes?: number;
  model_number: string | null;
  serial_number: string | null;
  wash_duration_minutes: number;
  dry_duration_minutes: number;
  current_customer_name?: string | null;
  current_order_reference?: string | null;
  current_cycle: MachineCurrentCycle | null;
  total_cycles_count: number;
  last_maintenance_at: string | null;
  last_maintenance_formatted: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface MachineMetrics {
  total: number;
  available: number;
  reserved: number;
  paused?: number;
  running: number;
  completed: number;
  maintenance: number;
  out_of_order: number;
  washers_total?: number;
  washers_available?: number;
  washers_running?: number;
  dryers_total?: number;
  dryers_available?: number;
  dryers_running?: number;
}

export type MachineFilter =
  | 'all'
  | 'washers'
  | 'dryers'
  | 'paused'
  | 'running'
  | 'reserved'
  | 'available'
  | 'completed'
  | 'issues';

export interface UpdateMachineStatusPayload {
  status: MachineStatus;
  notes?: string;
}

export interface MachineMonitorResponse {
  machines: MachineItem[];
  metrics: MachineMetrics;
}
