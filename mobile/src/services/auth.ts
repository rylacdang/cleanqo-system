import { authApi } from '@/api/auth';
import { useAuthStore } from '@/store/use-auth-store';
import {
  AuthData,
  LoginPayload,
  RegisterPayload,
  SocialAuthPayload,
  User,
} from '@/types/auth';
import { storage } from '@/utils/storage';

export const authService = {
  /**
   * Log in user and persist session.
   */
  async login(payload: LoginPayload): Promise<AuthData> {
    const response = await authApi.login(payload);
    const { user, token, redirect_to } = response.data;

    await storage.setToken(token);
    await storage.setUser(user);
    useAuthStore.getState().setAuth(user, token);

    return { user, token, redirect_to };
  },

  /**
   * Register a new user and persist session.
   */
  async register(payload: RegisterPayload): Promise<User> {
    const response = await authApi.register(payload);
    const { user, token } = response.data;

    await storage.setToken(token);
    await storage.setUser(user);
    useAuthStore.getState().setAuth(user, token);

    return user;
  },

  /**
   * Log in via social OAuth token and persist session.
   */
  async socialLogin(payload: SocialAuthPayload): Promise<User> {
    const response = await authApi.socialAuth(payload);
    const { user, token } = response.data;

    await storage.setToken(token);
    await storage.setUser(user);
    useAuthStore.getState().setAuth(user, token);

    return user;
  },

  /**
   * Log out and clear session tokens.
   */
  async logout(): Promise<void> {
    try {
      await authApi.logout();
    } catch (error) {
      console.warn('Logout API error:', error);
    } finally {
      await storage.clearAll();
      useAuthStore.getState().clearAuth();
    }
  },

  /**
   * Restore existing session from SecureStore on app launch.
   */
  async restoreSession(): Promise<boolean> {
    const store = useAuthStore.getState();
    store.setLoading(true);

    try {
      const token = await storage.getToken();
      const cachedUser = await storage.getUser();

      if (!token) {
        store.clearAuth();
        return false;
      }

      if (cachedUser) {
        store.setAuth(cachedUser, token);
      }

      // Verify token validity with backend
      const response = await authApi.getMe();
      const freshUser = response.data.user;

      await storage.setUser(freshUser);
      store.setAuth(freshUser, token);
      return true;
    } catch {
      await storage.clearAll();
      store.clearAuth();
      return false;
    } finally {
      store.setLoading(false);
    }
  },
};
