import { apiClient } from '@/api/client';
import { ApiResponse } from '@/types/auth';
import { OperationStatus } from '@/types/operation';
import { Booking } from '@/types/booking';

export const operationService = {
  async status(): Promise<OperationStatus> {
    return (await apiClient.get<ApiResponse<OperationStatus>>('operation/status')).data.data;
  },
  async change(isOpen: boolean): Promise<OperationStatus> {
    return (
      await apiClient.post<ApiResponse<OperationStatus>>(`operation/${isOpen ? 'reopen' : 'close'}`)
    ).data.data;
  },
  async reviewPickup(id: number, estimate?: string): Promise<Booking> {
    return (
      await apiClient.patch<ApiResponse<Booking>>(`bookings/${id}/pickup-review`, {
        estimated_pickup_at: estimate || null,
      })
    ).data.data;
  },
};
