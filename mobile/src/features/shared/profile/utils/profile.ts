import { getLocale } from '@/store/use-language-store';
import { t } from '@/localization';
import { ApiError, User } from '@/types/auth';
import { AddressForm, ProfileForm, ProfileUpdatePayload } from '@/types/profile';

export const LOYALTY_MEDALS = [
  { name: 'Bronze', points: 10, color: '#C2783C', start: '#E9C8AC', end: '#C9A07F' },
  { name: 'Silver', points: 30, color: '#64748B', start: '#DFE5EA', end: '#AAB8C5' },
  { name: 'Gold', points: 60, color: '#D97706', start: '#F4E3AF', end: '#D6BD78' },
] as const;

export function getLoyaltyMedal(points?: number) {
  return [...LOYALTY_MEDALS].reverse().find((tier) => points != null && points >= tier.points);
}

export function createProfileForm(user: User | null): ProfileForm {
  return {
    name: user?.name ?? '',
    email: user?.email ?? '',
    phone: user?.phone ?? '',
    birthday: user?.birthday ?? '',
  };
}

export function createAddressForm(user: User | null): AddressForm {
  return {
    address_line_1: user?.address_line_1 ?? '',
    address_line_2: user?.address_line_2 ?? '',
    city: user?.city ?? '',
    province: user?.province ?? '',
    postal_code: user?.postal_code ?? '',
  };
}

export function createProfilePayload(form: ProfileForm): Partial<ProfileUpdatePayload> {
  return {
    name: form.name.trim(),
    email: form.email.trim(),
    phone: form.phone.trim() || null,
    birthday: form.birthday.trim() || null,
  };
}

export function createAddressPayload(form: AddressForm): Partial<ProfileUpdatePayload> {
  return {
    address_line_1: form.address_line_1.trim() || null,
    address_line_2: form.address_line_2.trim() || null,
    city: form.city.trim() || null,
    province: form.province.trim() || null,
    postal_code: form.postal_code.trim() || null,
  };
}

export function getProfileError(error: unknown): ApiError {
  if (error && typeof error === 'object' && 'message' in error) {
    return error as ApiError;
  }

  return { message: t('Unable to complete this request. Please try again.') };
}

export function getProfileAddress(user: User | null): string {
  return [user?.address_line_1, user?.address_line_2, user?.city, user?.province, user?.postal_code]
    .filter(Boolean)
    .join(', ');
}

export function getProfileInitials(name?: string): string {
  return (
    name
      ?.trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('') || 'CQ'
  );
}

export function getMemberSince(createdAt?: string | null): string | null {
  if (!createdAt) return null;

  const date = new Date(createdAt);

  return Number.isNaN(date.getTime())
    ? null
    : date.toLocaleDateString(getLocale(), { month: 'long', year: 'numeric' });
}
