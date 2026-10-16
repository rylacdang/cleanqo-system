import { themeService } from '@/services/theme';
import { useThemeStore } from '@/store/use-theme-store';
import { languageService } from '@/services/language';
import { useLanguageStore } from '@/store/use-language-store';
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
    const { user: accountUser, token, redirect_to } = response.data;
    const user = themeService.activateUser(languageService.activateUser(accountUser));

    await storage.setToken(token);
    await storage.setUser(user);
    useAuthStore.getState().setAuth(user, token);
    void languageService.syncPending();
    void themeService.syncPending();

    return { user, token, redirect_to };
  },

  /**
   * Register a new user and persist session.
   */
  async register(payload: RegisterPayload): Promise<User> {
    const response = await authApi.register(payload);
    const { user: accountUser, token } = response.data;
    const user = themeService.activateUser(languageService.activateUser(accountUser));

    await storage.setToken(token);
    await storage.setUser(user);
    if (!user.role || user.role === 'customer') {
      await storage.setCustomerGuideProgress(user.id, 0);
    }
    useAuthStore.getState().setAuth(user, token);
    void languageService.syncPending();
    void themeService.syncPending();

    return user;
  },

  /**
   * Log in via social OAuth token and persist session.
   */
  async socialLogin(payload: SocialAuthPayload): Promise<User> {
    const response = await authApi.socialAuth(payload);
    const { user: accountUser, token } = response.data;
    const user = themeService.activateUser(languageService.activateUser(accountUser));

    await storage.setToken(token);
    await storage.setUser(user);
    useAuthStore.getState().setAuth(user, token);
    void languageService.syncPending();
    void themeService.syncPending();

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
      languageService.deactivate();
      themeService.deactivate();
      await storage.clearAll();
      useAuthStore.getState().clearAuth();
    }
  },

  /**
   * Restore existing session from SecureStore on app launch.
   */
  async restoreSession(): Promise<boolean> {
    await Promise.all([languageService.hydrate(), themeService.hydrate()]);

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
        const localizedUser = themeService.activateUser(languageService.activateUser(cachedUser));

        store.setAuth(localizedUser, token);

        const requestedRevision = useLanguageStore.getState().revision;
        const themeRevision = useThemeStore.getState().revision;

        void languageService.syncPending();
        void themeService.syncPending();

        // Silent background verification (stale-while-revalidate)
        authApi
          .getMe()
          .then(async (response) => {
            if (
              useAuthStore.getState().token !== token ||
              useLanguageStore.getState().activeUserId !== cachedUser.id
            )
              return;

            const freshUser = themeService.acceptUser(
              languageService.acceptUser(response.data.user, requestedRevision),
              themeRevision,
            );

            await storage.setUser(freshUser);

            if (useAuthStore.getState().token === token) {
              useAuthStore
                .getState()
                .setUser(
                  themeService.acceptUser(
                    languageService.acceptUser(freshUser, requestedRevision),
                    themeRevision,
                  ),
                );
            }
          })
          .catch(async (error) => {
            // Only invalidate if the server explicitly rejected credentials (401/403)
            const status =
              error && typeof error === 'object' && 'status' in error ? error.status : null;

            if ((status === 401 || status === 403) && useAuthStore.getState().token === token) {
              languageService.deactivate();
              themeService.deactivate();
              await storage.clearAll();
              useAuthStore.getState().clearAuth();
            }
          });

        return true;
      }

      // Slow path: token exists but user profile was not cached; fetch before proceeding
      const response = await authApi.getMe();
      const freshUser = themeService.activateUser(languageService.activateUser(response.data.user));

      await storage.setUser(freshUser);
      store.setAuth(freshUser, token);
      void languageService.syncPending();
      void themeService.syncPending();

      return true;
    } catch {
      themeService.deactivate();
      await storage.clearAll();
      store.clearAuth();

      return false;
    } finally {
      store.setLoading(false);
    }
  },
};
