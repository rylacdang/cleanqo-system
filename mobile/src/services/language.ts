import { profileApi } from '@/api/profile';
import { isLanguage, parsePreferences, resolveLanguage } from '@/localization/preferences';
import type { Language } from '@/localization/preferences';
import { useAuthStore } from '@/store/use-auth-store';
import { useLanguageStore } from '@/store/use-language-store';
import type { User } from '@/types/auth';
import { storage } from '@/utils/storage';

let writes: Promise<void> = Promise.resolve();
let hydration: Promise<void> | undefined;
let inFlight: Promise<void> | undefined;

// Serialize snapshots so a slower storage write cannot restore an older choice.
function persist(): Promise<void> {
  const { language, welcomeLanguage, pending } = useLanguageStore.getState();
  const snapshot = JSON.stringify({ language, welcomeLanguage, pending });

  writes = writes
    .catch(() => undefined)
    .then(async () => {
      try {
        await storage.setLanguagePreferences(snapshot);
        useLanguageStore.setState({ storageError: false });
      } catch {
        useLanguageStore.setState({ storageError: true });
      }
    });

  return writes;
}

export const languageService = {
  hydrate(): Promise<void> {
    hydration ??= (async () => {
      try {
        const preferences = parsePreferences(await storage.getLanguagePreferences());

        useLanguageStore.setState({ ...preferences, hydrated: true });
      } catch {
        useLanguageStore.setState({ hydrated: true, storageError: true });
      }
    })();

    return hydration;
  },

  selectWelcome(language: Language): void {
    useLanguageStore.setState((state) => ({
      language,
      welcomeLanguage: language,
      revision: state.revision + 1,
    }));
    void persist();
  },

  activateUser(user: User): User {
    const state = useLanguageStore.getState();
    const language = resolveLanguage(state, user);
    const pending = { ...state.pending };

    if (state.welcomeLanguage) pending[String(user.id)] = language;

    useLanguageStore.setState({
      language,
      pending,
      welcomeLanguage: null,
      activeUserId: user.id,
      revision: state.revision + 1,
      syncError: false,
    });
    void persist();

    return { ...user, preferred_language: language };
  },

  // Refreshes may update account data, but cannot undo an unsaved/newer choice.
  acceptUser(user: User, requestedRevision: number): User {
    const state = useLanguageStore.getState();

    if (state.activeUserId !== user.id) return user;

    if (state.pending[String(user.id)] || state.revision !== requestedRevision) {
      return { ...user, preferred_language: state.language };
    }

    const language = isLanguage(user.preferred_language) ? user.preferred_language : 'en';

    useLanguageStore.setState({ language });
    void persist();

    return user;
  },

  async selectAccount(language: Language): Promise<void> {
    const user = useAuthStore.getState().user;

    if (!user) return;

    useLanguageStore.setState((state) => ({
      language,
      pending: { ...state.pending, [String(user.id)]: language },
      revision: state.revision + 1,
      syncError: false,
    }));
    useAuthStore.getState().setUser({ ...user, preferred_language: language });
    await persist();
    await this.syncPending();
  },

  syncPending(): Promise<void> {
    if (inFlight) return inFlight;

    inFlight = Promise.resolve().then(async () => {
      useLanguageStore.setState({ saving: true });

      try {
        while (true) {
          const session = useAuthStore.getState();
          const state = useLanguageStore.getState();
          const user = session.user;

          if (!user || !session.token || state.activeUserId !== user.id) break;

          const language = state.pending[String(user.id)];

          if (!language) break;

          const revision = state.revision;

          await persist();

          if (useAuthStore.getState().token !== session.token) continue;

          let savedUser: User | undefined;

          try {
            savedUser = await profileApi.updateLanguage(language, session.token);
          } catch {
            if (
              useAuthStore.getState().token === session.token &&
              useLanguageStore.getState().revision === revision
            ) {
              useLanguageStore.setState({ syncError: true });
            }

            if (
              useAuthStore.getState().token !== session.token ||
              useLanguageStore.getState().revision !== revision
            )
              continue;

            break;
          }

          const current = useAuthStore.getState();
          const latest = useLanguageStore.getState();

          if (current.token !== session.token || current.user?.id !== user.id) continue;

          if (latest.revision !== revision) continue;

          const pending = { ...latest.pending };

          delete pending[String(user.id)];
          useLanguageStore.setState({ pending, syncError: false, revision: latest.revision + 1 });

          // Merge only the preference: other profile requests may have newer fields.
          const updatedUser = {
            ...current.user,
            preferred_language: isLanguage(savedUser?.preferred_language)
              ? savedUser.preferred_language
              : language,
          };

          useAuthStore.getState().setUser(updatedUser);
          await storage.setUser(updatedUser);
          await persist();
        }
      } finally {
        useLanguageStore.setState({ saving: false });
        inFlight = undefined;
      }
    });

    return inFlight;
  },

  deactivate(): void {
    useLanguageStore.setState((state) => ({
      activeUserId: null,
      revision: state.revision + 1,
      syncError: false,
    }));
  },
};
