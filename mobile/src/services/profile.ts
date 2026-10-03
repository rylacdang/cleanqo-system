import { t } from '@/localization';
import { languageService } from '@/services/language';
import { useLanguageStore } from '@/store/use-language-store';
import { authApi } from '@/api/auth';
import { profileApi } from '@/api/profile';
import { useAuthStore } from '@/store/use-auth-store';
import { User } from '@/types/auth';
import { PasswordUpdatePayload, ProfileUpdatePayload } from '@/types/profile';
import { storage } from '@/utils/storage';

async function persistUser(user: User, token: string | null, revision: number): Promise<User> {
  const session = useAuthStore.getState();
  if (
    !token ||
    session.token !== token ||
    session.user?.id !== user.id ||
    useLanguageStore.getState().activeUserId !== user.id
  ) {
    throw new Error(t('Your session has changed. Please sign in again.'));
  }

  user = languageService.acceptUser(user, revision);
  await storage.setUser(user);
  if (useAuthStore.getState().token === token) {
    useAuthStore.getState().setUser(languageService.acceptUser(user, revision));
  }
  return user;
}

export const profileService = {
  async getProfile(): Promise<User> {
    const token = useAuthStore.getState().token;
    const revision = useLanguageStore.getState().revision;
    const response = await authApi.getMe();
    return persistUser(response.data.user, token, revision);
  },

  async updateProfile(payload: Partial<ProfileUpdatePayload>): Promise<User> {
    const token = useAuthStore.getState().token;
    const revision = useLanguageStore.getState().revision;
    const user = await profileApi.update(payload);
    return persistUser(user, token, revision);
  },

  async updatePassword(payload: PasswordUpdatePayload): Promise<void> {
    await profileApi.updatePassword(payload);
  },

  async deleteAccount(password: string): Promise<void> {
    const token = useAuthStore.getState().token;
    await profileApi.deleteAccount(password);
    if (useAuthStore.getState().token !== token) {
      throw new Error(t('Your session has changed. Please sign in again.'));
    }
    languageService.deactivate();
    await storage.clearAll();
    useAuthStore.getState().clearAuth();
  },
};
