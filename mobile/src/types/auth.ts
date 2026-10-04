export type UserRole = 'admin' | 'staff' | 'customer';

export interface User {
  id: number;
  name: string;
  email: string;
  phone?: string | null;
  avatar_path?: string | null;
  birthday?: string | null;
  address_line_1?: string | null;
  address_line_2?: string | null;
  city?: string | null;
  province?: string | null;
  postal_code?: string | null;
  preferred_language?: 'en' | 'tl';
  theme?: 'system' | 'light' | 'dark';
  timezone?: string;
  has_password?: boolean;
  role?: UserRole;
  loyalty_points?: number;
  loyalty_priority_eligible?: boolean;
  loyalty_priority_threshold?: number;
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
