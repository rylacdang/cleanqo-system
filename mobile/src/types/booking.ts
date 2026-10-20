import type { BookingReview } from './review';

export type BookingServiceMode = 'drop_off' | 'self_service';

export type BookingServiceType = 'wash' | 'dry' | 'wash_and_dry' | 'wash_and_dry_and_fold';

export type BookingStatus =
  | 'pending'
  | 'assigned'
  | 'in_progress'
  | 'washing'
  | 'drying'
  | 'folding'
  | 'ready_for_pickup'
  | 'completed'
  | 'cancelled';

export interface BookingHistoryActor {
  id: number;
  name: string;
}

export interface BookingStatusHistory {
  id: number;
  previous_status: BookingStatus | null;
  new_status: BookingStatus;
  action: string;
  notes: string | null;
  actor: BookingHistoryActor | null;
  created_at: string | null;
}

export interface BookingStaff {
  id: number;
  name: string;
  email?: string;
  phone?: string | null;
}

export interface BookingMachine {
  id: number;
  name: string;
  code: string;
  status: string;
  status_label?: string;
  capacity_kg?: number;
  capacity_formatted?: string;
  type?: 'washer' | 'dryer';
  type_label?: string;
  stack_bay?: number;
  stack_position?: 'top' | 'bottom';
}

export interface BookingItem {
  id: number;
  supply_id: number;
  supply_name: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
}

export type { BookingSupplyOption } from './supply';

export interface Booking {
  id: number;
  booking_code: string;
  review?: BookingReview | null;
  can_review?: boolean;
  queue_priority?: 0 | 1 | 2;
  queue_priority_label?: string;
  customer_id: number | null;
  customer_name: string;
  customer_phone: string | null;
  customer_loyalty_points?: number | null;
  assigned_staff_id: number | null;
  assigned_staff: BookingStaff | null;
  assigned_machine_id: number | null;
  assigned_machine: BookingMachine | null;
  assigned_washer_id?: number | null;
  assigned_washer?: BookingMachine | null;
  assigned_dryer_id?: number | null;
  assigned_dryer?: BookingMachine | null;
  service_mode: BookingServiceMode;
  service_mode_label: string;
  is_drop_off: boolean;
  is_self_service: boolean;
  service_type: BookingServiceType;
  service_type_label: string;
  slot_status: string;
  slot_status_label: string;
  status: BookingStatus;
  status_label: string;
  intake_status: 'awaiting_intake' | 'confirmed';
  intake_confirmed_at: string | null;
  weight_kg: number | null;
  loads_count: number | null;
  price_per_load: number;
  total_amount: number | null;
  payment_status: string;
  payment_method: string;
  dropped_off_at: string | null;
  dropped_off_formatted?: string | null;
  pickup_delayed?: boolean;
  pickup_reviewed_at?: string | null;
  estimated_pickup_at: string | null;
  estimated_pickup_formatted?: string | null;
  completed_at: string | null;
  completed_formatted?: string | null;
  claimed_at: string | null;
  accepted_at: string | null;
  special_notes: string | null;
  status_history?: BookingStatusHistory[];
  items?: BookingItem[];
  supplies_total?: number;
  created_at: string | null;
  created_at_formatted?: string | null;
}

export interface StaffBookingCreatePayload {
  customer_name: string;
  customer_phone?: string;
  customer_id?: number;
  service_mode?: BookingServiceMode;
  service_type: BookingServiceType;
  weight_kg: number;
  loads_count?: number;
  assigned_machine_id?: number;
  payment_status?: 'unpaid' | 'paid';
  payment_method?: 'cash' | 'gcash' | 'unpaid';
  estimated_pickup_at?: string;
  special_notes?: string;
  has_available_slot?: boolean;
  items?: { supply_id: number; quantity: number }[];
}

export interface StaffBookingStatusPayload {
  status: BookingStatus;
  notes?: string;
  machine_id?: number;
}

export interface PaginatedBookings {
  data: Booking[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

export interface CustomerBookingCreatePayload {
  service_type: BookingServiceType;
  service_mode?: BookingServiceMode;
  payment_method?: 'cash' | 'gcash' | 'maya';
  special_notes?: string;
  customer_name?: string;
  customer_phone?: string;
  items?: { supply_id: number; quantity: number }[];
}

export interface StaffBookingIntakePayload {
  weight_kg: number;
  loads_count: number;
  items?: { supply_id: number; quantity: number }[];
}
