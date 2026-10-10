import { apiClient } from '@/api/client';
import { ApiResponse } from '@/types/auth';
import { MachineItem, MachineMonitorResponse, UpdateMachineStatusPayload } from '@/types/machine';

export const machinesApi = {
  /**
   * Retrieve all machines with live operational metrics.
   */
  async list(): Promise<MachineMonitorResponse> {
    const response = await apiClient.get<ApiResponse<MachineMonitorResponse>>('machines');

    return response.data.data;
  },

  /**
   * Retrieve live monitoring details for a specific machine by staff.
   */
  async get(id: number): Promise<MachineItem> {
    const response = await apiClient.get<ApiResponse<MachineItem>>(`staff/machines/${id}`);

    return response.data.data;
  },

  /**
   * Update a machine's operational status (available, maintenance, out of order, etc.) by staff.
   */
  async updateStatus(id: number, payload: UpdateMachineStatusPayload): Promise<MachineItem> {
    const response = await apiClient.patch<ApiResponse<MachineItem>>(
      `staff/machines/${id}/status`,
      payload,
    );

    return response.data.data;
  },
};
