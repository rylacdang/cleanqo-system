import { machinesApi } from '@/api/machines';
import { MachineItem, MachineMonitorResponse, UpdateMachineStatusPayload } from '@/types/machine';

export const machineService = {
  /**
   * Load all machine bays and current operational metrics.
   */
  async getMachines(): Promise<MachineMonitorResponse> {
    return machinesApi.list();
  },

  /**
   * Load details for a single machine bay.
   */
  async getMachine(id: number): Promise<MachineItem> {
    return machinesApi.get(id);
  },

  /**
   * Update machine status (e.g., mark as available/unloaded, put into maintenance, out of order).
   */
  async updateMachineStatus(id: number, payload: UpdateMachineStatusPayload): Promise<MachineItem> {
    return machinesApi.updateStatus(id, payload);
  },
};
