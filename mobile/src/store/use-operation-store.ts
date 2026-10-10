import { create } from 'zustand';
import { operationService } from '@/services/operation';
import { OperationStatus } from '@/types/operation';

interface OperationState {
  status: OperationStatus | null;
  isSubmitting: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  change: (isOpen: boolean) => Promise<void>;
  receive: (status: OperationStatus) => void;
  reset: () => void;
}

export const useOperationStore = create<OperationState>((set, get) => ({
  status: null,
  isSubmitting: false,
  error: null,
  receive: (status) => {
    if (status.version >= (get().status?.version ?? -1)) set({ status, error: null });
  },
  refresh: async () => {
    try {
      get().receive(await operationService.status());
    } catch {
      set({ error: 'Unable to refresh operation availability.' });
    }
  },
  change: async (isOpen) => {
    if (get().isSubmitting) return;

    set({ isSubmitting: true });

    try {
      get().receive(await operationService.change(isOpen));
    } finally {
      set({ isSubmitting: false });
    }
  },
  reset: () => set({ status: null, error: null, isSubmitting: false }),
}));
