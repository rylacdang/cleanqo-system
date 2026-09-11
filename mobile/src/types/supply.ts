export type SupplyCategory =
  'detergent' | 'softener' | 'bleach' | 'stain_remover' | 'scent_booster' | 'other' | string;

export interface SupplyItem {
  id: number;
  name: string;
  category: SupplyCategory;
  category_label: string;
  stock: number;
  unit: string;
  min_stock_alert?: number;
  unit_price: number;
  unit_price_formatted?: string;
  is_low_stock?: boolean;
  is_out_of_stock?: boolean;
  status?: string;
  status_label?: string;
  created_at?: string;
  created_at_formatted?: string;
  updated_at?: string;
}

export type BookingSupplyOption = SupplyItem;
