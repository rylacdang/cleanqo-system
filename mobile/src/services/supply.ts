import { suppliesApi } from '@/api/supplies';
import { SupplyItem } from '@/types/supply';

export const supplyService = {
  /**
   * Load available retail supplies for booking add-on selection.
   */
  async getSupplies(): Promise<SupplyItem[]> {
    return suppliesApi.list();
  },
};
