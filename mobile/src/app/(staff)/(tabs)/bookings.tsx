import React, { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StatusBar,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Feather from '@expo/vector-icons/Feather';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useStaffBookingStore } from '@/store/use-staff-booking-store';
import { Booking, BookingServiceType, BookingStatus } from '@/types/booking';

type QueueFilter = 'all' | 'unclaimed' | 'mine';

const SERVICE_TYPES: Array<{ value: BookingServiceType; label: string }> = [
  { value: 'wash_and_dry_and_fold', label: 'Wash, dry & fold' },
  { value: 'wash_and_dry', label: 'Wash & dry' },
  { value: 'wash', label: 'Wash only' },
  { value: 'dry', label: 'Dry only' },
];

const nextStatus: Partial<Record<BookingStatus, BookingStatus>> = {
  assigned: 'in_progress',
  in_progress: 'ready_for_pickup',
  ready_for_pickup: 'completed',
};

const statusCopy: Record<BookingStatus, { color: string; background: string }> = {
  pending: { color: '#B45309', background: '#FEF3C7' },
  assigned: { color: '#0369A1', background: '#E0F2FE' },
  in_progress: { color: '#0369A1', background: '#E0F2FE' },
  ready_for_pickup: { color: '#7C3AED', background: '#EDE9FE' },
  completed: { color: '#047857', background: '#D1FAE5' },
  cancelled: { color: '#BE123C', background: '#FFE4E6' },
};

function formatDate(value: string | null): string {
  if (!value) return 'No pickup time set';
  return new Date(value).toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

interface BookingCardProps {
  booking: Booking;
  onPress: (booking: Booking) => void;
  onClaim: (booking: Booking) => void;
  onAdvance: (booking: Booking) => void;
  busy: boolean;
}

function BookingCard({ booking, onPress, onClaim, onAdvance, busy }: BookingCardProps) {
  const status = statusCopy[booking.status] ?? { color: '#64748B', background: '#F1F5F9' };
  const actionStatus = nextStatus[booking.status];
  const actionLabel =
    actionStatus === 'in_progress'
      ? 'Start work'
      : actionStatus === 'ready_for_pickup'
        ? 'Mark ready'
        : 'Complete';

  return (
    <TouchableOpacity
      activeOpacity={0.92}
      onPress={() => onPress(booking)}
      className="mb-3 overflow-hidden rounded-[24px] border border-slate-100 bg-white shadow-sm"
    >
      <View className="flex-row">
        <View className="w-1.5 bg-primary" />
        <View className="flex-1 p-4">
          <View className="flex-row items-start justify-between">
            <View className="flex-1 pr-3">
              <Text className="text-[11px] font-black uppercase tracking-[1.5px] text-slate-400">
                {booking.booking_code}
              </Text>
              <Text className="mt-1 text-[18px] font-black text-slate-900" numberOfLines={1}>
                {booking.customer_name}
              </Text>
            </View>
            <View className="flex-row items-center gap-1.5">
              <View
                className="rounded-full px-2.5 py-1"
                style={{ backgroundColor: status.background }}
              >
                <Text className="text-[10px] font-extrabold" style={{ color: status.color }}>
                  {booking.status_label}
                </Text>
              </View>
              <Feather name="chevron-right" size={16} color="#94A3B8" />
            </View>
          </View>

          <View className="mt-3 flex-row flex-wrap gap-x-4 gap-y-2">
            <View className="flex-row items-center">
              <Feather
                name={booking.service_mode === 'self_service' ? 'user' : 'truck'}
                size={13}
                color={booking.service_mode === 'self_service' ? '#7C3AED' : '#0284C7'}
              />
              <Text className="ml-1.5 text-xs font-bold text-slate-700">
                {booking.service_mode_label || (booking.service_mode === 'self_service' ? 'Self Service' : 'Drop-off')}
              </Text>
            </View>
            <View className="flex-row items-center">
              <Feather name="droplet" size={13} color="#01B5E5" />
              <Text className="ml-1.5 text-xs font-bold text-slate-600">
                {booking.service_type_label}
              </Text>
            </View>
            <View className="flex-row items-center">
              <Feather name="package" size={13} color="#94A3B8" />
              <Text className="ml-1.5 text-xs font-semibold text-slate-500">
                {booking.weight_kg} kg · {booking.loads_count} load{booking.loads_count === 1 ? '' : 's'}
              </Text>
            </View>
          </View>

          <View className="mt-3 flex-row items-center border-t border-slate-100 pt-3">
            <Feather name="clock" size={14} color="#94A3B8" />
            <Text className="ml-1.5 flex-1 text-xs font-semibold text-slate-500">
              Pickup {formatDate(booking.estimated_pickup_at)}
            </Text>
            <Text className="text-sm font-black text-slate-900">
              ₱{Number(booking.total_amount || 0).toFixed(2)}
            </Text>
          </View>

          {booking.special_notes ? (
            <Text className="mt-2 text-xs italic text-slate-500" numberOfLines={2}>
              “{booking.special_notes}”
            </Text>
          ) : null}

          <View className="mt-3 flex-row items-center gap-2">
            {booking.service_mode === 'self_service' ? (
              <View className="flex-1 flex-row items-center rounded-2xl bg-purple-50 px-3.5 py-2.5 border border-purple-200/60">
                <Feather name="activity" size={13} color="#7C3AED" />
                <Text className="ml-2 text-xs font-bold text-purple-900">
                  Customer DIY • Monitoring
                </Text>
              </View>
            ) : booking.status === 'pending' && !booking.assigned_staff_id ? (
              <Button
                label="Claim booking"
                size="md"
                loading={busy}
                onPress={() => onClaim(booking)}
                className="flex-1"
              />
            ) : actionStatus && booking.assigned_staff_id ? (
              <Button
                label={actionLabel}
                size="md"
                loading={busy}
                onPress={() => onAdvance(booking)}
                className="flex-1"
              />
            ) : null}
            <TouchableOpacity
              onPress={() => onPress(booking)}
              activeOpacity={0.8}
              className="h-11 px-3.5 items-center justify-center rounded-2xl bg-slate-100 border border-slate-200/60"
            >
              <View className="flex-row items-center">
                <Text className="text-xs font-black text-slate-700 mr-1">Statuses</Text>
                <Feather name="arrow-right" size={13} color="#334155" />
              </View>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

interface MetricProps {
  label: string;
  value: number;
  icon: keyof typeof Feather.glyphMap;
  color: string;
}

function Metric({ label, value, icon, color }: MetricProps) {
  return (
    <View className="flex-1 rounded-2xl border border-slate-100 bg-white p-3 shadow-sm">
      <Feather name={icon} size={16} color={color} />
      <Text className="mt-2 text-2xl font-black text-slate-900">{value}</Text>
      <Text className="mt-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-400">
        {label}
      </Text>
    </View>
  );
}

export default function StaffBookingsScreen() {
  const router = useRouter();
  const {
    queue,
    isLoading,
    isMutating,
    error,
    loadQueue,
    claimBooking,
    createWalkIn,
    updateStatus,
    clearError,
  } = useStaffBookingStore();

  const [filter, setFilter] = useState<QueueFilter>('all');
  const [showIntake, setShowIntake] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [weight, setWeight] = useState('8');
  const [serviceType, setServiceType] = useState<BookingServiceType>('wash_and_dry_and_fold');

  useFocusEffect(
    useCallback(() => {
      loadQueue().catch(() => undefined);
    }, [loadQueue]),
  );

  const safeQueue = useMemo(() => (Array.isArray(queue) ? queue : []), [queue]);

  const unclaimedCount = useMemo(
    () =>
      safeQueue.filter(
        (booking) => !booking.assigned_staff_id,
      ).length,
    [safeQueue],
  );

  const mineCount = useMemo(
    () => safeQueue.filter((booking) => booking.assigned_staff_id !== null).length,
    [safeQueue],
  );

  const filteredQueue = useMemo(() => {
    return safeQueue.filter((booking) => {
      if (filter === 'unclaimed') {
        return !booking.assigned_staff_id;
      }
      if (filter === 'mine') {
        return booking.assigned_staff_id !== null;
      }
      return true;
    });
  }, [filter, safeQueue]);

  const handleError = (operation: () => Promise<unknown>) =>
    operation().catch(() =>
      Alert.alert(
        'Booking update failed',
        useStaffBookingStore.getState().error || 'The booking operation could not be completed.',
      ),
    );

  const submitWalkIn = () => {
    const parsedWeight = Number(weight);
    if (!customerName.trim() || !Number.isFinite(parsedWeight) || parsedWeight < 0.5) {
      Alert.alert(
        'Check the intake details',
        'Enter a customer name and a weight of at least 0.5 kg.',
      );
      return;
    }

    handleError(async () => {
      await createWalkIn({
        customer_name: customerName.trim(),
        customer_phone: customerPhone.trim() || undefined,
        service_type: serviceType,
        service_mode: 'drop_off',
        weight_kg: parsedWeight,
        has_available_slot: false,
      });
      setCustomerName('');
      setCustomerPhone('');
      setWeight('8');
      setServiceType('wash_and_dry_and_fold');
      setShowIntake(false);
    });
  };

  const advanceBooking = (booking: Booking) => {
    const status = nextStatus[booking.status];
    if (status) {
      handleError(() => updateStatus(booking.id, { status }));
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-[#F4F6F9]" edges={['top']}>
      <StatusBar barStyle="dark-content" />
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={() => loadQueue().catch(() => undefined)}
            tintColor="#01B5E5"
            colors={['#01B5E5']}
          />
        }
      >
        <View className="px-5 pb-3 pt-4">
          <View className="flex-row items-center justify-between">
            <View>
              <Text className="text-xs font-black uppercase tracking-[2px] text-primary">
                Operations ledger
              </Text>
              <Text className="mt-1 text-[30px] font-black tracking-tight text-slate-900">
                Bookings
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => setShowIntake(true)}
              activeOpacity={0.8}
              className="h-12 w-12 items-center justify-center rounded-2xl bg-primary shadow-sm"
            >
              <Feather name="plus" size={24} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
          <Text className="mt-1 text-sm font-semibold text-slate-500">
            Keep the intake line moving, one ticket at a time.
          </Text>
        </View>

        <View className="mx-5 mt-3 flex-row gap-2.5">
          <Metric
            label="In queue"
            value={safeQueue.length}
            icon="layers"
            color="#01B5E5"
          />
          <Metric
            label="Unclaimed"
            value={unclaimedCount}
            icon="inbox"
            color="#F59E0B"
          />
          <Metric
            label="Assigned"
            value={mineCount}
            icon="user-check"
            color="#10B981"
          />
        </View>

        <View className="mt-5 px-5">
          <View className="flex-row rounded-2xl bg-white p-1.5 shadow-sm">
            {(
              [
                ['all', 'All'],
                ['unclaimed', 'Needs claim'],
                ['mine', 'My work'],
              ] as const
            ).map(([value, label]) => (
              <TouchableOpacity
                key={value}
                onPress={() => setFilter(value)}
                activeOpacity={0.8}
                className={`flex-1 items-center rounded-xl py-2.5 ${
                  filter === value ? 'bg-slate-900' : 'bg-transparent'
                }`}
              >
                <Text
                  className={`text-xs font-extrabold ${
                    filter === value ? 'text-white' : 'text-slate-500'
                  }`}
                >
                  {label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View className="px-5 pt-5">
          <View className="mb-3 flex-row items-end justify-between">
            <View>
              <Text className="text-lg font-black text-slate-900">Today’s work</Text>
              <Text className="mt-0.5 text-xs font-semibold text-slate-400">
                Drop-off tickets at this station
              </Text>
            </View>
            <Text className="text-xs font-black text-primary">
              {filteredQueue.length} shown
            </Text>
          </View>

          {error ? (
            <TouchableOpacity
              onPress={clearError}
              className="mb-3 rounded-2xl border border-rose-200 bg-rose-50 p-4"
            >
              <Text className="text-sm font-bold text-rose-700">{error}</Text>
              <Text className="mt-1 text-xs font-semibold text-rose-500">Tap to dismiss</Text>
            </TouchableOpacity>
          ) : null}

          {filteredQueue.length ? (
            filteredQueue.map((booking) => (
              <BookingCard
                key={booking.id}
                booking={booking}
                onPress={(item) =>
                  router.push({
                    pathname: '/(staff)/booking/[id]',
                    params: { id: String(item.id) },
                  })
                }
                onClaim={(item) => handleError(() => claimBooking(item.id))}
                onAdvance={advanceBooking}
                busy={isMutating}
              />
            ))
          ) : (
            <View className="items-center rounded-[24px] border border-dashed border-slate-200 bg-white px-6 py-12">
              <View className="h-14 w-14 items-center justify-center rounded-2xl bg-primary/10">
                <Feather name="inbox" size={25} color="#01B5E5" />
              </View>
              <Text className="mt-4 text-base font-black text-slate-900">The line is clear</Text>
              <Text className="mt-1 text-center text-sm font-medium text-slate-400">
                New drop-offs will appear here when they are ready.
              </Text>
            </View>
          )}
        </View>
      </ScrollView>

      <Modal
        visible={showIntake}
        animationType="slide"
        onRequestClose={() => setShowIntake(false)}
      >
        <SafeAreaView className="flex-1 bg-[#F4F6F9]" edges={['top', 'bottom']}>
          <KeyboardAvoidingView
            className="flex-1"
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            <ScrollView
              contentContainerStyle={{ padding: 20 }}
              keyboardShouldPersistTaps="handled"
            >
              <View className="mb-6 flex-row items-center justify-between">
                <View>
                  <Text className="text-xs font-black uppercase tracking-[2px] text-primary">
                    Counter intake
                  </Text>
                  <Text className="mt-1 text-3xl font-black text-slate-900">New walk-in</Text>
                </View>
                <TouchableOpacity
                  onPress={() => setShowIntake(false)}
                  className="h-10 w-10 items-center justify-center rounded-full bg-white"
                >
                  <Feather name="x" size={20} color="#334155" />
                </TouchableOpacity>
              </View>

              <View className="rounded-[26px] bg-white p-5 shadow-sm">
                <Input
                  label="Customer name"
                  iconName="user"
                  value={customerName}
                  onChangeText={setCustomerName}
                  placeholder="e.g. Maria Santos"
                  autoCapitalize="words"
                />
                <Input
                  label="Phone (optional)"
                  iconName="phone"
                  value={customerPhone}
                  onChangeText={setCustomerPhone}
                  placeholder="09XX XXX XXXX"
                  keyboardType="phone-pad"
                />
                <Input
                  label="Laundry weight (kg)"
                  iconName="package"
                  value={weight}
                  onChangeText={setWeight}
                  placeholder="8"
                  keyboardType="decimal-pad"
                />

                <Text className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Service
                </Text>
                <View className="mb-5 flex-row flex-wrap gap-2">
                  {SERVICE_TYPES.map((service) => (
                    <TouchableOpacity
                      key={service.value}
                      onPress={() => setServiceType(service.value)}
                      activeOpacity={0.8}
                      className={`rounded-xl border px-3 py-2.5 ${
                        serviceType === service.value
                          ? 'border-primary bg-primary/10'
                          : 'border-slate-200 bg-slate-50'
                      }`}
                    >
                      <Text
                        className={`text-xs font-bold ${
                          serviceType === service.value
                            ? 'text-primary-700'
                            : 'text-slate-600'
                        }`}
                      >
                        {service.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <Button
                  label="Create walk-in booking"
                  loading={isMutating}
                  onPress={submitWalkIn}
                  leftIcon={<Feather name="check" size={18} color="#FFFFFF" />}
                />
              </View>

              <Text className="mt-4 px-2 text-center text-xs font-medium leading-5 text-slate-400">
                This booking is assigned to you automatically. Machine reservation and cycle start
                remain separate steps.
              </Text>
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}
