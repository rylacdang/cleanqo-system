export type UserRole = 'admin' | 'staff' | 'customer';

export interface User {
  id: number;
  name: string;
  email: string;
  phone?: string | null;
  role?: UserRole;
  provider_name?: string | null;
  email_verified_at?: string | null;
  created_at?: string | null;
}

export interface AuthData {
  user: User;
  token: string;
  redirect_to?: string;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data: T;
  errors?: Record<string, string[] | string>;
}

export interface LoginPayload {
  email: string;
  password: string;
  device_name?: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  device_name?: string;
}

export interface SocialAuthPayload {
  provider: 'google' | 'facebook';
  token: string;
  device_name?: string;
}

export interface ApiError {
  message: string;
  errors?: Record<string, string[]>;
  status?: number;
}
