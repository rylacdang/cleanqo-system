import { t } from '@/localization';
import { create } from 'zustand';
import { isFresh, RefreshOptions } from '@/constants/cache';
import { machineService } from '@/services/machine';
import {
  MachineFilter,
  MachineItem,
  MachineMetrics,
  UpdateMachineStatusPayload,
} from '@/types/machine';

const defaultMetrics: MachineMetrics = {
  total: 0,
  available: 0,
  reserved: 0,
  running: 0,
  completed: 0,
  maintenance: 0,
  out_of_order: 0,
};

export interface LoadMachinesOptions extends RefreshOptions {
  /**
   * Refresh without flipping the blocking `isLoading` flag. Defaults to
   * true automatically once machines are cached.
   */
  silent?: boolean;
}

interface StaffMachineState {
  machines: MachineItem[];
  metrics: MachineMetrics;
  filter: MachineFilter;
  searchQuery: string;
  selectedMachine: MachineItem | null;
  isStatusModalOpen: boolean;
  isLoading: boolean;
  isRefreshing: boolean;
  isMutating: boolean;
  error: string | null;
  lastFetchedAt: number | null;

  loadMachines: (opts?: LoadMachinesOptions) => Promise<void>;
  updateStatus: (id: number, payload: UpdateMachineStatusPayload) => Promise<MachineItem>;
  setFilter: (filter: MachineFilter) => void;
  setSearchQuery: (query: string) => void;
  openStatusModal: (machine: MachineItem) => void;
  closeStatusModal: () => void;
  markCycleFinished: (id: number) => void;
  clearError: () => void;
}

const getErrorMessage = (error: unknown): string => {
  if (error && typeof error === 'object' && 'message' in error) {
    return String(error.message);
  }

  return t('Unable to complete the machine operation.');
};

export const useStaffMachineStore = create<StaffMachineState>((set, get) => ({
  machines: [],
  metrics: defaultMetrics,
  filter: 'all',
  searchQuery: '',
  selectedMachine: null,
  isStatusModalOpen: false,
  isLoading: false,
  isRefreshing: false,
  isMutating: false,
  error: null,
  lastFetchedAt: null,

  /**
   * Load all machine bays and calculate metrics from server.
   *
   * Cache-first: revisits within STALE_TIME_MS return instantly with no
   * fetch. Stale revisits refresh silently so the bay grid never flashes —
   * `isLoading` only flips on a true cold load. The 20s live monitor passes
   * `{ silent: true, force: true }` to keep polling regardless of staleness.
   */
  loadMachines: async (opts) => {
    const state = get();

    if (state.isLoading || state.isRefreshing) return;

    if (!opts?.force && state.machines.length > 0 && isFresh(state.lastFetchedAt)) return;

    const silent = opts?.silent ?? state.machines.length > 0;

    set(silent ? { isRefreshing: true, error: null } : { isLoading: true, error: null });

    try {
      const result = await machineService.getMachines();
      const machinesList = Array.isArray(result?.machines)
        ? result.machines
        : Array.isArray(result)
          ? result
          : [];
      const metricsData = result?.metrics ?? defaultMetrics;

      set({
        machines: machinesList,
        selectedMachine: get().selectedMachine
          ? (machinesList.find((machine) => machine.id === get().selectedMachine?.id) ?? null)
          : null,
        metrics: metricsData,
        isLoading: false,
        isRefreshing: false,
        lastFetchedAt: Date.now(),
      });
    } catch (error) {
      set({ isLoading: false, isRefreshing: false, error: getErrorMessage(error) });

      throw error;
    }
  },

  /**
   * Adjust machine operational status and update local state seamlessly.
   */
  updateStatus: async (id: number, payload: UpdateMachineStatusPayload) => {
    set({ isMutating: true, error: null });

    try {
      const updated = await machineService.updateMachineStatus(id, payload);

      // Re-fetch machines & metrics silently to keep server counts 100% synchronized
      const currentList = get().machines;
      const nextList = currentList.map((m) => (m.id === id ? updated : m));

      set({
        machines: nextList,
        selectedMachine: null,
        isStatusModalOpen: false,
        isMutating: false,
      });

      // Background reload to guarantee freshest metrics & logs
      get()
        .loadMachines({ silent: true, force: true })
        .catch(() => undefined);

      return updated;
    } catch (error) {
      set({ isMutating: false, error: getErrorMessage(error) });

      throw error;
    }
  },

  setFilter: (filter: MachineFilter) => {
    set({ filter });
  },

  setSearchQuery: (query: string) => {
    set({ searchQuery: query });
  },

  openStatusModal: (machine: MachineItem) => {
    set({ selectedMachine: machine, isStatusModalOpen: true, error: null });
  },

  closeStatusModal: () => {
    set({ selectedMachine: null, isStatusModalOpen: false });
  },

  /**
   * Optimistically update local machine status to completed when countdown finishes.
   */
  markCycleFinished: (id: number) => {
    const list = get().machines;
    const target = list.find((m) => m.id === id);

    if (!target || target.status !== 'running') return;

    const updated: MachineItem = {
      ...target,
      status: 'completed',
      status_label: 'Completed',
      status_badge: 'bg-amber-500/10 text-amber-600 border-amber-500/20 dark:text-amber-400',
      current_cycle: target.current_cycle
        ? {
            ...target.current_cycle,
            remaining_seconds: 0,
            remaining_minutes: 0,
            remaining_formatted: t('Finished'),
            progress_percentage: 100,
          }
        : null,
    };

    set({
      machines: list.map((m) => (m.id === id ? updated : m)),
    });

    // Debounced silent reload from server to sync backend state
    setTimeout(() => {
      get()
        .loadMachines({ silent: true, force: true })
        .catch(() => undefined);
    }, 1500);
  },

  clearError: () => {
    set({ error: null });
  },
}));
