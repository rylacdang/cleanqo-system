import { authApi } from '@/api/auth';
import { useAuthStore } from '@/store/use-auth-store';
import { AuthData, LoginPayload, RegisterPayload, SocialAuthPayload, User } from '@/types/auth';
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
        // Fast path: cached session restored instantly (~30ms) without blocking on network.
        store.setAuth(cachedUser, token);

        // Silent background verification (stale-while-revalidate)
        authApi
          .getMe()
          .then(async (response) => {
            const freshUser = response.data.user;
            await storage.setUser(freshUser);
            useAuthStore.getState().setUser(freshUser);
          })
          .catch(async (error) => {
            // Only invalidate if the server explicitly rejected credentials (401/403)
            const status =
              error && typeof error === 'object' && 'status' in error ? error.status : null;
            if (status === 401 || status === 403) {
              await storage.clearAll();
              useAuthStore.getState().clearAuth();
            }
          });

        return true;
      }

      // Slow path: token exists but user profile was not cached; fetch before proceeding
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
