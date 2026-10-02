import { create } from 'zustand';
import { User } from '@/types/auth';

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isProfileLoaded: boolean;

  setAuth: (user: User, token: string) => void;
  setUser: (user: User) => void;
  clearAuth: () => void;
  setLoading: (isLoading: boolean) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,
  isAuthenticated: false,
  isLoading: true,
  isProfileLoaded: false,

  setAuth: (user, token) =>
    set({
      user,
      token,
      isAuthenticated: true,
      isLoading: false,
      isProfileLoaded: false,
    }),

  setUser: (user) =>
    set((state) => ({
      user,
      isAuthenticated: !!state.token,
      isProfileLoaded: true,
    })),

  clearAuth: () =>
    set({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,
      isProfileLoaded: false,
    }),

  setLoading: (isLoading) =>
    set({
      isLoading,
    }),
}));
