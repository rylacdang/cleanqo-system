import { authApi } from '@/api/auth';
import { profileApi } from '@/api/profile';
import { useAuthStore } from '@/store/use-auth-store';
import { User } from '@/types/auth';
import { PasswordUpdatePayload, ProfileUpdatePayload } from '@/types/profile';
import { storage } from '@/utils/storage';

async function persistUser(user: User, token: string | null): Promise<User> {
  const session = useAuthStore.getState();
  if (!token || session.token !== token || session.user?.id !== user.id) {
    throw new Error('Your session has changed. Please sign in again.');
  }

  await storage.setUser(user);
  if (useAuthStore.getState().token === token) {
    useAuthStore.getState().setUser(user);
  }
  return user;
}

export const profileService = {
  async getProfile(): Promise<User> {
    const token = useAuthStore.getState().token;
    const response = await authApi.getMe();
    return persistUser(response.data.user, token);
  },

  async updateProfile(payload: Partial<ProfileUpdatePayload>): Promise<User> {
    const token = useAuthStore.getState().token;
    const user = await profileApi.update(payload);
    return persistUser(user, token);
  },

  async updatePassword(payload: PasswordUpdatePayload): Promise<void> {
    await profileApi.updatePassword(payload);
  },

  async deleteAccount(password: string): Promise<void> {
    const token = useAuthStore.getState().token;
    await profileApi.deleteAccount(password);
    if (useAuthStore.getState().token !== token) {
      throw new Error('Your session has changed. Please sign in again.');
    }
    await storage.clearAll();
    useAuthStore.getState().clearAuth();
  },
};
