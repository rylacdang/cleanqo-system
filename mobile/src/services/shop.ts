import { apiClient } from '@/api/client';
import { ApiResponse } from '@/types/auth';
import { ShopStatus } from '@/types/shop';
import { Booking } from '@/types/booking';

export const shopService = {
  async status(): Promise<ShopStatus> {
    return (await apiClient.get<ApiResponse<ShopStatus>>('shop/status')).data.data;
  },
  async change(isOpen: boolean): Promise<ShopStatus> {
    return (await apiClient.post<ApiResponse<ShopStatus>>(`shop/${isOpen ? 'reopen' : 'close'}`))
      .data.data;
  },
  async reviewPickup(id: number, estimate?: string): Promise<Booking> {
    return (
      await apiClient.patch<ApiResponse<Booking>>(`bookings/${id}/pickup-review`, {
        estimated_pickup_at: estimate || null,
      })
    ).data.data;
  },
};
