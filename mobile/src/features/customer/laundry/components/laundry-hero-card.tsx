import { themeStyle, themeColor, useTheme } from '@/theme';
import { formatQueuePriority } from '@/features/shared/booking/utils/intake-display';
import { useTranslation } from '@/localization';
import React from 'react';
import { Linking, Text, TouchableOpacity, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { shadows } from '@/constants/shadows';
import { toast } from '@/components/ui/sonner';
import { Booking } from '@/types/booking';
import { getSelfServiceTransition } from '@/features/shared/booking/utils/self-service-transition';
import { machineQueueLabel } from '@/features/shared/booking/utils/machines';
import { STATUS_CONFIG } from '@/features/shared/booking';
import { getCustomerBookingStatusLabel } from '../utils/booking-labels';

interface BookingHeroCardProps {
  booking: Booking;
  onCall?: () => void;
  onMessage?: () => void;
  className?: string;
}

export const BookingHeroCard = React.memo(function BookingHeroCard({
  booking,
  onCall,
  onMessage,
  className,
}: BookingHeroCardProps) {
  useTheme();
  const { t } = useTranslation();
  const priorityLabel = formatQueuePriority(booking);
  const currentStatusConfig = STATUS_CONFIG[booking.status] ?? STATUS_CONFIG.pending;
  const isSelfService = booking.service_mode === 'self_service';

  const getHeroHeadline = () => {
    if (booking.intake_status === 'awaiting_intake' && booking.status === 'pending')
      return t('Awaiting weighing');
    switch (booking.status) {
      case 'pending':
        if (isSelfService) {
          return getSelfServiceTransition(booking) ? t('Ready to Start') : t('Waiting for Machine');
        }
        return t('Intake Confirmed');
      case 'assigned':
        return machineQueueLabel(booking) ? t('Waiting for Machines') : t('Allocated to Bay');
      case 'in_progress':
        return isSelfService ? t('Cycle in Progress') : t('Laundry in Progress');
      case 'washing':
        return t('Washing in Progress');
      case 'drying':
        return t('Drying in Progress');
      case 'folding':
        return isSelfService ? t('Folding in Progress') : t('Folding & Packaging');
      case 'ready_for_pickup':
        return isSelfService ? t('Laundry Ready') : t('Ready for Pickup!');
      case 'completed':
        return isSelfService ? t('Session Finished') : t('Laundry Completed');
      case 'cancelled':
        return t('Booking Cancelled');
      default:
        return currentStatusConfig.label;
    }
  };

  const getMachineDisplay = () => {
    if (booking.assigned_washer && booking.assigned_dryer) {
      return t('Washer {value1} & Dryer {value2}', {
        value1: booking.assigned_washer.code,
        value2: booking.assigned_dryer.code,
      });
    }
    if (booking.assigned_washer) {
      return t('Washer {value1}', { value1: booking.assigned_washer.code });
    }
    if (booking.assigned_dryer) {
      return t('Dryer {value1}', { value1: booking.assigned_dryer.code });
    }
    if (booking.assigned_machine) {
      return t('Bay {value1}', { value1: booking.assigned_machine.code });
    }
    return null;
  };

  const staffPhone = booking.assigned_staff?.phone?.trim();

  const handleCallStaff = () => {
    if (!staffPhone) return;
    if (onCall) {
      onCall();
      return;
    }
    Linking.openURL(`tel:${staffPhone}`).catch(() => {
      toast.info(t('Unable to open phone app'), {
        description: t('Please call {value1} manually.', { value1: staffPhone }),
      });
    });
  };

  const handleMessageStore = () => {
    if (onMessage) {
      onMessage();
      return;
    }
    toast.info(t('Staff messaging coming soon'), {
      description: t(
        'In-app chat between staff and customer will be available in a future update.',
      ),
    });
  };

  return (
    <View
      className={
        className ??
        'mx-5 mt-3.5 overflow-hidden rounded-[26px] bg-white p-5 border border-slate-100 dark:bg-slate-900 dark:border-slate-800'
      }
      style={themeStyle(shadows.card)}
    >
      {/* Header bar: Status badge & Service Mode tag */}
      <View className="flex-row flex-wrap items-center justify-between gap-2">
        <View className="max-w-full flex-row items-center gap-2">
          <View
            className="min-w-0 shrink rounded-full px-3 py-1 border flex-row items-center"
            style={themeStyle({
              backgroundColor: currentStatusConfig.background,
              borderColor: currentStatusConfig.borderColor,
            })}
          >
            <Feather
              name={currentStatusConfig.icon}
              size={12}
              color={themeColor(currentStatusConfig.color)}
            />
            <Text
              numberOfLines={1}
              className="ml-1.5 shrink text-[11px] font-black uppercase tracking-wider"
              style={themeStyle({
                color: currentStatusConfig.color,
                includeFontPadding: false,
              })}
            >
              {getCustomerBookingStatusLabel(booking)}
            </Text>
          </View>

          {priorityLabel ? (
            <View className="min-w-0 shrink flex-row items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-1 dark:border-sky-800 dark:bg-sky-950">
              <Feather name="award" size={12} color={themeColor('#0284C7')} />
              <Text
                numberOfLines={1}
                className="shrink text-[10px] font-bold text-sky-700 dark:text-sky-400"
              >
                {priorityLabel}
              </Text>
            </View>
          ) : null}
        </View>

        <View className="flex-row items-center rounded-full bg-slate-100 px-2.5 py-1 dark:bg-slate-800">
          <Feather
            name={isSelfService ? 'disc' : 'package'}
            size={11}
            color={themeColor('#475569')}
            style={{ marginRight: 4 }}
          />
          <Text className="text-[10px] font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            {isSelfService ? t('Self-Service') : t('Drop-off')}
          </Text>
        </View>
      </View>

      {/* Main Status heading & description with highlighted machine bay */}
      <View className="mt-3.5">
        <Text className="text-2xl font-black text-slate-900 tracking-tight dark:text-slate-100">
          {getHeroHeadline()}
        </Text>
        {machineQueueLabel(booking) ? (
          <Text className="mt-1 text-xs font-bold text-amber-700 dark:text-amber-400">
            {machineQueueLabel(booking)}
            {t('. Assignment is automatic.')}
          </Text>
        ) : null}

        <Text className="mt-1 text-xs font-medium text-slate-500 leading-5 dark:text-slate-400">
          {['in_progress', 'washing', 'drying', 'folding'].includes(booking.status) ? (
            isSelfService ? (
              booking.status === 'folding' ? (
                t('Your laundry is dry. Fold your clothes, then mark them ready.')
              ) : (
                <>
                  {t('Your DIY laundry cycle is active in')}{' '}
                  <Text className="font-black text-slate-900 dark:text-slate-100">
                    {getMachineDisplay() || t('assigned bay')}
                  </Text>
                  .
                </>
              )
            ) : (
              <>
                {booking.status === 'washing' ? (
                  <>
                    {t('Your items are currently being washed')}
                    {booking.assigned_washer ? (
                      <>
                        {' '}
                        {t('in')}{' '}
                        <Text className="font-black text-slate-900 dark:text-slate-100">
                          {booking.assigned_washer.code}
                        </Text>
                      </>
                    ) : null}
                    .
                  </>
                ) : booking.status === 'drying' ? (
                  <>
                    {t('Your items are currently tumble drying')}
                    {booking.assigned_dryer ? (
                      <>
                        {' '}
                        {t('in')}{' '}
                        <Text className="font-black text-slate-900 dark:text-slate-100">
                          {booking.assigned_dryer.code}
                        </Text>
                      </>
                    ) : null}
                    .
                  </>
                ) : booking.status === 'folding' ? (
                  <>
                    {t(
                      'Our staff is carefully folding, inspecting, and packaging your clean laundry.',
                    )}
                  </>
                ) : (
                  <>
                    {t('Our specialist is actively washing, drying, and caring for your items')}
                    {getMachineDisplay() ? (
                      <>
                        {' '}
                        {t('in')}
                        <Text className="font-black text-slate-900 dark:text-slate-100">
                          {getMachineDisplay()}
                        </Text>
                      </>
                    ) : null}
                    .
                  </>
                )}
              </>
            )
          ) : booking.status === 'ready_for_pickup' ? (
            isSelfService ? (
              <>
                {t(
                  'Your laundry is ready. Collect your clothes and tap Finish Session when you are done.',
                )}
              </>
            ) : (
              <>
                {t('Fresh, folded, and bagged! Present reference')}{' '}
                <Text className="font-black text-slate-900 dark:text-slate-100">
                  #{booking.booking_code}
                </Text>{' '}
                {t('at the counter to claim.')}
              </>
            )
          ) : booking.status === 'assigned' ? (
            getMachineDisplay() ? (
              <>
                {t('Queued for')}
                <Text className="font-black text-slate-900 dark:text-slate-100">
                  {getMachineDisplay()}
                </Text>
                {t('. Ready to begin.')}
              </>
            ) : (
              t('Your order is queued and will be loaded into an available bay shortly.')
            )
          ) : booking.intake_status === 'awaiting_intake' && booking.status === 'pending' ? (
            t('Staff will confirm the total after weighing.')
          ) : booking.status === 'pending' ? (
            isSelfService ? (
              getSelfServiceTransition(booking) ? (
                t('Your first machine is assigned. Load your laundry, then tap Start to begin.')
              ) : (
                t(
                  'Your booking is queued. A machine will be assigned automatically when available.',
                )
              )
            ) : (
              t(
                'Your booking ticket is registered. Bring your laundry to our counter anytime to begin.',
              )
            )
          ) : booking.status === 'completed' ? (
            isSelfService ? (
              t('Your self-service session is finished. Thank you for washing with CleanQo!')
            ) : (
              t('Your clothes have been collected. Thank you for washing with CleanQo!')
            )
          ) : booking.status === 'cancelled' ? (
            booking.intake_status === 'awaiting_intake' ? (
              t('Request cancelled before weighing.')
            ) : (
              t('This booking was cancelled and any reserved items were returned to inventory.')
            )
          ) : (
            currentStatusConfig.description
          )}
        </Text>
      </View>

      {/* Quick Communication Hub: Call & Message Buttons */}
      <View className="mt-4 pt-3.5 border-t border-slate-100 dark:border-slate-800">
        <View className="flex-row items-center justify-between mb-2.5">
          <View className="flex-row items-center">
            <Feather name="help-circle" size={13} color={themeColor('#64748B')} />
            <Text className="ml-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
              {t('Need assistance with this order?')}
            </Text>
          </View>
          <Text className="text-[10px] font-bold text-slate-400 dark:text-slate-400">
            {booking.assigned_staff?.name || t('Staff Not Assigned')}
          </Text>
        </View>

        <View className="flex-row gap-2">
          <TouchableOpacity
            onPress={handleCallStaff}
            disabled={!staffPhone}
            accessibilityRole="button"
            accessibilityLabel={staffPhone ? t('Call') : t('No phone number provided')}
            accessibilityState={{ disabled: !staffPhone }}
            style={{ opacity: staffPhone ? 1 : 0.4 }}
            activeOpacity={0.8}
            className="flex-1 flex-row items-center justify-center rounded-xl bg-emerald-50 border border-emerald-200/80 py-2.5 px-3 dark:bg-emerald-950 dark:border-emerald-800/80"
          >
            <Feather name="phone" size={14} color={themeColor('#059669')} />
            <Text className="ml-2 text-xs font-black text-emerald-800 dark:text-emerald-300">
              {t('Call')}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleMessageStore}
            activeOpacity={0.8}
            className="flex-1 flex-row items-center justify-center rounded-xl bg-primary py-2.5 px-3"
          >
            <Feather name="message-square" size={14} color={themeColor('#FFFFFF')} />
            <Text className="ml-2 text-xs font-black text-white">{t('Message')}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
});
