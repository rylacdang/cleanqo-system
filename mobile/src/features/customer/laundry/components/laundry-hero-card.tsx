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
  const currentStatusConfig = STATUS_CONFIG[booking.status] ?? STATUS_CONFIG.pending;
  const isSelfService = booking.service_mode === 'self_service';

  const getHeroHeadline = () => {
    switch (booking.status) {
      case 'pending':
        if (isSelfService) {
          return getSelfServiceTransition(booking) ? 'Ready to Start' : 'Waiting for Machine';
        }
        return 'Intake Confirmed';
      case 'assigned':
        return machineQueueLabel(booking) ? 'Waiting for Machines' : 'Allocated to Bay';
      case 'in_progress':
        return isSelfService ? 'Cycle in Progress' : 'Laundry in Progress';
      case 'washing':
        return 'Washing in Progress';
      case 'drying':
        return 'Drying in Progress';
      case 'folding':
        return isSelfService ? 'Folding in Progress' : 'Folding & Packaging';
      case 'ready_for_pickup':
        return isSelfService ? 'Laundry Ready' : 'Ready for Pickup!';
      case 'completed':
        return isSelfService ? 'Session Finished' : 'Laundry Completed';
      case 'cancelled':
        return 'Booking Cancelled';
      default:
        return currentStatusConfig.label;
    }
  };

  const getMachineDisplay = () => {
    if (booking.assigned_washer && booking.assigned_dryer) {
      return `Washer ${booking.assigned_washer.code} & Dryer ${booking.assigned_dryer.code}`;
    }
    if (booking.assigned_washer) {
      return `Washer ${booking.assigned_washer.code}`;
    }
    if (booking.assigned_dryer) {
      return `Dryer ${booking.assigned_dryer.code}`;
    }
    if (booking.assigned_machine) {
      return `Bay ${booking.assigned_machine.code}`;
    }
    return null;
  };

  const STORE_HOTLINE = '09171234567';

  const handleCallStore = () => {
    if (onCall) {
      onCall();
      return;
    }
    Linking.openURL(`tel:${STORE_HOTLINE}`).catch(() => {
      toast.info('Store Hotline', {
        description: `Please call our counter hotline at ${STORE_HOTLINE}.`,
      });
    });
  };

  const handleMessageStore = () => {
    if (onMessage) {
      onMessage();
      return;
    }
    toast.info('Staff messaging coming soon', {
      description: 'In-app chat between staff and customer will be available in a future update.',
    });
  };

  return (
    <View
      className={
        className ??
        'mx-5 mt-3.5 overflow-hidden rounded-[26px] bg-white p-5 border border-slate-100'
      }
      style={shadows.card}
    >
      {/* Header bar: Status badge & Service Mode tag */}
      <View className="flex-row items-center justify-between">
        <View
          className="self-start rounded-full px-3 py-1 border flex-row items-center"
          style={{
            backgroundColor: currentStatusConfig.background,
            borderColor: currentStatusConfig.borderColor,
          }}
        >
          <Feather name={currentStatusConfig.icon} size={12} color={currentStatusConfig.color} />
          <Text
            numberOfLines={1}
            className="ml-1.5 text-[11px] font-black uppercase tracking-wider"
            style={{
              color: currentStatusConfig.color,
              includeFontPadding: false,
            }}
          >
            {getCustomerBookingStatusLabel(booking)}
          </Text>
        </View>

        <View className="flex-row items-center rounded-full bg-slate-100 px-2.5 py-1">
          <Feather
            name={isSelfService ? 'disc' : 'package'}
            size={11}
            color="#475569"
            style={{ marginRight: 4 }}
          />
          <Text className="text-[10px] font-extrabold uppercase tracking-wider text-slate-600">
            {isSelfService ? 'Self-Service' : 'Drop-off'}
          </Text>
        </View>
      </View>

      {/* Main Status heading & description with highlighted machine bay */}
      <View className="mt-3.5">
        <Text className="text-2xl font-black text-slate-900 tracking-tight">
          {getHeroHeadline()}
        </Text>
        {machineQueueLabel(booking) ? (
          <Text className="mt-1 text-xs font-bold text-amber-700">
            {machineQueueLabel(booking)}. Assignment is automatic.
          </Text>
        ) : null}

        <Text className="mt-1 text-xs font-medium text-slate-500 leading-5">
          {['in_progress', 'washing', 'drying', 'folding'].includes(booking.status) ? (
            isSelfService ? (
              booking.status === 'folding' ? (
                'Your laundry is dry. Fold your clothes, then mark them ready.'
              ) : (
                <>
                  Your DIY laundry cycle is active in{' '}
                  <Text className="font-black text-slate-900">
                    {getMachineDisplay() || 'assigned bay'}
                  </Text>
                  .
                </>
              )
            ) : (
              <>
                {booking.status === 'washing' ? (
                  <>
                    Your items are currently being washed
                    {booking.assigned_washer ? (
                      <>
                        {' '}
                        in{' '}
                        <Text className="font-black text-slate-900">
                          {booking.assigned_washer.code}
                        </Text>
                      </>
                    ) : null}
                    .
                  </>
                ) : booking.status === 'drying' ? (
                  <>
                    Your items are currently tumble drying
                    {booking.assigned_dryer ? (
                      <>
                        {' '}
                        in{' '}
                        <Text className="font-black text-slate-900">
                          {booking.assigned_dryer.code}
                        </Text>
                      </>
                    ) : null}
                    .
                  </>
                ) : booking.status === 'folding' ? (
                  <>Our staff is carefully folding, inspecting, and packaging your clean laundry.</>
                ) : (
                  <>
                    Our specialist is actively washing, drying, and caring for your items
                    {getMachineDisplay() ? (
                      <>
                        {' '}
                        in <Text className="font-black text-slate-900">{getMachineDisplay()}</Text>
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
                Your laundry is ready. Collect your clothes and tap Finish Session when you are
                done.
              </>
            ) : (
              <>
                Fresh, folded, and bagged! Present reference{' '}
                <Text className="font-black text-slate-900">#{booking.booking_code}</Text> at the
                counter to claim.
              </>
            )
          ) : booking.status === 'assigned' ? (
            getMachineDisplay() ? (
              <>
                Queued for <Text className="font-black text-slate-900">{getMachineDisplay()}</Text>.
                Ready to begin.
              </>
            ) : (
              'Your order is queued and will be loaded into an available bay shortly.'
            )
          ) : booking.status === 'pending' ? (
            isSelfService ? (
              getSelfServiceTransition(booking) ? (
                'Your first machine is assigned. Load your laundry, then tap Start to begin.'
              ) : (
                'Your booking is queued. A machine will be assigned automatically when available.'
              )
            ) : (
              'Your booking ticket is registered. Bring your laundry to our counter anytime to begin.'
            )
          ) : booking.status === 'completed' ? (
            isSelfService ? (
              'Your self-service session is finished. Thank you for washing with CleanQo!'
            ) : (
              'Your clothes have been collected. Thank you for washing with CleanQo!'
            )
          ) : booking.status === 'cancelled' ? (
            'This booking was cancelled and any reserved items were returned to inventory.'
          ) : (
            currentStatusConfig.description
          )}
        </Text>
      </View>

      {/* Quick Communication Hub: Call & Message Buttons */}
      <View className="mt-4 pt-3.5 border-t border-slate-100">
        <View className="flex-row items-center justify-between mb-2.5">
          <View className="flex-row items-center">
            <Feather name="help-circle" size={13} color="#64748B" />
            <Text className="ml-1.5 text-xs font-semibold text-slate-500">
              Need assistance with this order?
            </Text>
          </View>
          <Text className="text-[10px] font-bold text-slate-400">CleanQo Counter</Text>
        </View>

        <View className="flex-row gap-2">
          <TouchableOpacity
            onPress={handleCallStore}
            activeOpacity={0.8}
            className="flex-1 flex-row items-center justify-center rounded-xl bg-emerald-50 border border-emerald-200/80 py-2.5 px-3"
          >
            <Feather name="phone" size={14} color="#059669" />
            <Text className="ml-2 text-xs font-black text-emerald-800">Call</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleMessageStore}
            activeOpacity={0.8}
            className="flex-1 flex-row items-center justify-center rounded-xl bg-primary py-2.5 px-3"
          >
            <Feather name="message-square" size={14} color="#FFFFFF" />
            <Text className="ml-2 text-xs font-black text-white">Message</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
});
