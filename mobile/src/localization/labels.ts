import { translate, translateKnownText } from './translate';
import type { TranslationKey } from './translate';
import type { Language } from './preferences';
import { useLanguageStore } from '@/store/use-language-store';

const services: Record<string, TranslationKey> = {
  wash: 'Wash Only',
  dry: 'Dry Only',
  wash_and_dry: 'Wash & Dry',
  wash_and_dry_and_fold: 'Wash, Dry & Fold',
};
const modes: Record<string, TranslationKey> = {
  drop_off: 'Drop-off (Full Service)',
  self_service: 'Self-Service (DIY)',
};
const statuses: Record<string, TranslationKey> = {
  pending: 'Pending Queue',
  assigned: 'Assigned',
  in_progress: 'In Progress',
  washing: 'Washing',
  drying: 'Drying',
  folding: 'Folding',
  ready_for_pickup: 'Ready for Pickup',
  completed: 'Completed',
  cancelled: 'Cancelled',
};
const machines: Record<string, TranslationKey> = {
  available: 'Available',
  reserved: 'Reserved',
  running: 'Running',
  completed: 'Completed',
  maintenance: 'Under Maintenance',
  out_of_order: 'Out of Order',
};
const payments: Record<string, TranslationKey> = { paid: 'Paid', unpaid: 'Unpaid' };

function label(
  mapping: Record<string, TranslationKey>,
  value: string,
  fallback: string | undefined,
  language: Language,
): string {
  return mapping[value]
    ? translate(language, mapping[value])
    : translateKnownText(language, fallback ?? value);
}
export const getServiceTypeLabel = (
  value: string,
  fallback?: string,
  language = useLanguageStore.getState().language,
) => label(services, value, fallback, language);
export const getServiceModeLabel = (
  value: string,
  fallback?: string,
  language = useLanguageStore.getState().language,
) => label(modes, value, fallback, language);
export const getBookingStatusLabel = (
  value: string,
  fallback?: string,
  language = useLanguageStore.getState().language,
) => label(statuses, value, fallback, language);
export const getMachineStatusLabel = (
  value: string,
  fallback?: string,
  language = useLanguageStore.getState().language,
) => label(machines, value, fallback, language);
export const getPaymentStatusLabel = (value: string) =>
  label(payments, value, undefined, useLanguageStore.getState().language);
