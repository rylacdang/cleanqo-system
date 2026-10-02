export interface ProfileUpdatePayload {
  name: string;
  email: string;
  phone: string | null;
  birthday: string | null;
  address_line_1: string | null;
  address_line_2: string | null;
  city: string | null;
  province: string | null;
  postal_code: string | null;
}

export interface PasswordUpdatePayload {
  current_password: string;
  password: string;
  password_confirmation: string;
}

export type ProfileForm = Record<'name' | 'email' | 'phone' | 'birthday', string>;
export type AddressForm = Record<
  'address_line_1' | 'address_line_2' | 'city' | 'province' | 'postal_code',
  string
>;
export type ProfileSecurityAction = 'password' | 'delete';
