import { apiClient } from '@/api/client';
import { ApiResponse, User } from '@/types/auth';
import { PasswordUpdatePayload, ProfileUpdatePayload } from '@/types/profile';

export const profileApi = {
  async updateLanguage(preferred_language: 'en' | 'tl', token: string): Promise<User> {
    const response = await apiClient.patch<ApiResponse<{ user: User }>>(
      'settings/preferences',
      {
        preferred_language,
      },
      { headers: { Authorization: `Bearer ${token}` } },
    );
    return response.data.data.user;
  },

  async update(payload: Partial<ProfileUpdatePayload>): Promise<User> {
    const response = await apiClient.patch<ApiResponse<{ user: User }>>('profile', payload);
    return response.data.data.user;
  },

  async updatePassword(payload: PasswordUpdatePayload): Promise<void> {
    await apiClient.put('settings/password', payload);
  },

  async deleteAccount(password: string): Promise<void> {
    await apiClient.delete('profile', { data: { password } });
  },
};
