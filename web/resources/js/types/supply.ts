export type SupplyStatus = 'in_stock' | 'low_stock' | 'out_of_stock';

export interface SupplyItem {
    id: number;
    name: string;
    category: string;
    category_label: string;
    stock: number;
    unit: string;
    min_stock_alert: number;
    unit_price: number;
    unit_price_formatted: string;
    is_low_stock: boolean;
    is_out_of_stock: boolean;
    status: SupplyStatus;
    status_label: string;
    created_at: string;
    created_at_formatted: string;
    updated_at: string;
}

export interface SupplyCategoryOption {
    value: string;
    label: string;
}

export interface SupplyOption {
    id: number;
    name: string;
    category: string;
    category_label: string;
    stock: number;
    unit: string;
    unit_price: number;
}
