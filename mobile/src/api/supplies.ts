import { apiClient } from '@/api/client';
import { ApiResponse } from '@/types/auth';
import { SupplyItem } from '@/types/supply';

export const suppliesApi = {
  /**
   * Retrieve in-stock retail supplies and detergents for booking add-ons.
   */
  async list(): Promise<SupplyItem[]> {
    const response = await apiClient.get<ApiResponse<SupplyItem[]>>('supplies');

    return response.data.data;
  },
};
