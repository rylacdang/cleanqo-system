import { create } from 'zustand';
import { shopService } from '@/services/shop';
import { ShopStatus } from '@/types/shop';

interface ShopState {
  status: ShopStatus | null;
  isSubmitting: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  change: (isOpen: boolean) => Promise<void>;
  receive: (status: ShopStatus) => void;
  reset: () => void;
}

export const useShopStore = create<ShopState>((set, get) => ({
  status: null,
  isSubmitting: false,
  error: null,
  receive: (status) => {
    if (status.version >= (get().status?.version ?? -1)) set({ status, error: null });
  },
  refresh: async () => {
    try {
      get().receive(await shopService.status());
    } catch {
      set({ error: 'Unable to refresh shop availability.' });
    }
  },
  change: async (isOpen) => {
    if (get().isSubmitting) return;
    set({ isSubmitting: true });
    try {
      get().receive(await shopService.change(isOpen));
    } finally {
      set({ isSubmitting: false });
    }
  },
  reset: () => set({ status: null, error: null, isSubmitting: false }),
}));
