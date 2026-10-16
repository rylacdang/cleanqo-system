export const PHONE_NUMBER_ERROR =
  'Phone number must be exactly 11 digits starting with 09, with no spaces or hyphens.';

export function phoneNumberInput(value: string): string {
  return value.replace(/[^0-9]/g, '').slice(0, 11);
}

export function isValidPhoneNumber(value: string): boolean {
  return value === '' || (value.length === 11 && /^09[0-9]{9}$/.test(value));
}
