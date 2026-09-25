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

export type ForecastUrgency =
    | 'critical'
    | 'urgent'
    | 'normal'
    | 'safe'
    | 'no_data';

export interface SupplyForecastItem {
    supply_id: number;
    supply_name: string;
    category: string;
    current_stock: number;
    unit: string;
    min_stock_alert: number;
    avg_daily_usage: number;
    estimated_days_until_stockout: number | null;
    recommended_restock_date: string | null;
    suggested_restock_quantity: number | null;
    urgency: ForecastUrgency;
    recommendation: string;
}

export interface SupplyForecastData {
    forecasts: SupplyForecastItem[];
    summary: string;
    generated_at: string;
}

export interface SupplyForecastResponse {
    success: boolean;
    message: string;
    data: SupplyForecastData;
}
