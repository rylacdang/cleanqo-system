import { Appearance } from 'react-native';
import { profileApi } from '@/api/profile';
import { useAuthStore } from '@/store/use-auth-store';
import { useThemeStore } from '@/store/use-theme-store';
import { isTheme, parseThemePreferences, resolveTheme } from '@/theme/preferences';
import type { ThemePreference } from '@/theme/preferences';
import type { User } from '@/types/auth';
import { storage } from '@/utils/storage';

let writes: Promise<void> = Promise.resolve();
let hydration: Promise<void> | undefined;
let inFlight: Promise<void> | undefined;

function apply(preference: ThemePreference): void {
  useThemeStore.setState({
    preference,
    resolved: resolveTheme(preference, Appearance.getColorScheme()),
  });
}

function persist(): Promise<void> {
  const snapshot = JSON.stringify(useThemeStore.getState().pending);

  writes = writes
    .catch(() => undefined)
    .then(async () => {
      try {
        await storage.setThemePreferences(snapshot);

        useThemeStore.setState({ storageError: false });
      } catch {
        useThemeStore.setState({ storageError: true });
      }
    });

  return writes;
}

export const themeService = {
  hydrate(): Promise<void> {
    hydration ??= (async () => {
      try {
        useThemeStore.setState({
          pending: parseThemePreferences(await storage.getThemePreferences()),
        });
      } catch {
        useThemeStore.setState({ storageError: true });
      }

      apply('light');
      useThemeStore.setState({ hydrated: true });
    })();

    return hydration;
  },

  activateUser(user: User): User {
    const state = useThemeStore.getState();
    const preference =
      state.pending[String(user.id)] ?? (isTheme(user.theme) ? user.theme : 'system');

    apply(preference);

    useThemeStore.setState({
      activeUserId: user.id,
      revision: state.revision + 1,
      syncError: false,
    });

    return { ...user, theme: preference };
  },

  acceptUser(user: User, requestedRevision: number): User {
    const state = useThemeStore.getState();

    if (state.activeUserId !== user.id) return user;

    if (state.pending[String(user.id)] || state.revision !== requestedRevision)
      return { ...user, theme: state.preference };

    const preference = isTheme(user.theme) ? user.theme : 'system';

    apply(preference);

    return { ...user, theme: preference };
  },

  async selectAccount(preference: ThemePreference): Promise<void> {
    const { user } = useAuthStore.getState();

    if (!user || useThemeStore.getState().activeUserId !== user.id) return;

    apply(preference);

    useThemeStore.setState((state) => ({
      pending: { ...state.pending, [String(user.id)]: preference },
      revision: state.revision + 1,
      syncError: false,
    }));

    useAuthStore.getState().setUser({ ...user, theme: preference });

    await persist();
    await this.syncPending();
  },

  syncPending(): Promise<void> {
    if (inFlight) return inFlight;

    inFlight = Promise.resolve().then(async () => {
      useThemeStore.setState({ saving: true });

      try {
        while (true) {
          const session = useAuthStore.getState();
          const state = useThemeStore.getState();
          const user = session.user;

          if (!user || !session.token || state.activeUserId !== user.id) break;

          const preference = state.pending[String(user.id)];

          if (!preference) break;

          const revision = state.revision;

          await persist();

          if (useAuthStore.getState().token !== session.token) continue;

          try {
            await profileApi.updateTheme(preference, session.token);
          } catch {
            if (
              useAuthStore.getState().token !== session.token ||
              useThemeStore.getState().revision !== revision
            )
              continue;

            useThemeStore.setState({ syncError: true });
            break;
          }

          const current = useAuthStore.getState();
          const latest = useThemeStore.getState();

          if (
            current.token !== session.token ||
            current.user?.id !== user.id ||
            latest.revision !== revision
          )
            continue;

          const pending = { ...latest.pending };

          delete pending[String(user.id)];

          useThemeStore.setState({ pending, syncError: false, revision: latest.revision + 1 });

          const updatedUser = { ...current.user, theme: preference };

          useAuthStore.getState().setUser(updatedUser);

          await storage.setUser(updatedUser);
          await persist();
        }
      } finally {
        useThemeStore.setState({ saving: false });
        inFlight = undefined;
      }
    });

    return inFlight;
  },

  deactivate(): void {
    // Guest screens use light mode; account preferences are restored on the next login.
    apply('light');

    useThemeStore.setState((state) => ({
      activeUserId: null,
      revision: state.revision + 1,
      syncError: false,
    }));
  },
};
