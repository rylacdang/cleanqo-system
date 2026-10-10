import { apiClient } from '@/api/client';
import {
  ApiResponse,
  AuthData,
  LoginPayload,
  RegisterPayload,
  SocialAuthPayload,
  User,
} from '@/types/auth';

export const authApi = {
  /**
   * Log in user with credentials.
   */
  async login(payload: LoginPayload): Promise<ApiResponse<AuthData>> {
    const response = await apiClient.post<ApiResponse<AuthData>>('auth/login', payload);

    return response.data;
  },

  /**
   * Register a new user.
   */
  async register(payload: RegisterPayload): Promise<ApiResponse<AuthData>> {
    const response = await apiClient.post<ApiResponse<AuthData>>('auth/register', payload);

    return response.data;
  },

  /**
   * Authenticate via third-party OAuth token.
   */
  async socialAuth(payload: SocialAuthPayload): Promise<ApiResponse<AuthData>> {
    const response = await apiClient.post<ApiResponse<AuthData>>(
      `auth/social/${payload.provider}`,
      {
        token: payload.token,
        device_name: payload.device_name,
      },
    );

    return response.data;
  },

  /**
   * Log out and revoke active access token.
   */
  async logout(): Promise<ApiResponse<null>> {
    const response = await apiClient.post<ApiResponse<null>>('auth/logout');

    return response.data;
  },

  /**
   * Retrieve currently authenticated user profile.
   */
  async getMe(): Promise<ApiResponse<{ user: User }>> {
    const response = await apiClient.get<ApiResponse<{ user: User }>>('auth/me');

    return response.data;
  },
};
