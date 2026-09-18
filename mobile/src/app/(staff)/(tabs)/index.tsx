import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import Feather from '@expo/vector-icons/Feather';
import { shadows } from '@/constants/shadows';
import { useFocusEffect, useRouter } from 'expo-router';
import { useAuthStore } from '@/store/use-auth-store';
import { toast } from '@/components/ui/sonner';
import { useStaffBookingStore } from '@/store/use-staff-booking-store';
import { useStaffMachineStore } from '@/store/use-staff-machine-store';
import { Booking, BookingStatus } from '@/types/booking';
import { MachineItem, UpdateMachineStatusPayload } from '@/types/machine';
import { WalkInIntakeModal } from '@/features/staff-booking';
import { MachineStatusModal } from '@/features/machines';
import { STATUS_CONFIG, nextStatus } from '@/features/shared-booking';

const MASCOT_FRONTAL = require('../../../../assets/images/mascots/frontal-standing-post.avif');

const TURNOVER_PRIORITY: Record<BookingStatus, number> = {
  in_progress: 0,
  assigned: 1,
  pending: 2,
  ready_for_pickup: 3,
  completed: 4,
  cancelled: 5,
};

export default function StaffHomeScreen() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);

  const {
    queue,
    pagination,
    isLoading: isBookingsLoading,
    isMutating: isBookingMutating,
    error: bookingError,
    loadQueue,
    updateStatus: updateBookingStatus,
    clearError: clearBookingError,
  } = useStaffBookingStore();

  const {
    machines,
    metrics,
    isLoading: isMachinesLoading,
    isMutating: isMachineMutating,
    error: machineError,
    loadMachines,
    updateStatus: updateMachineStatus,
    setFilter: setMachineFilter,
    selectedMachine,
    isStatusModalOpen,
    openStatusModal,
    closeStatusModal,
    clearError: clearMachineError,
  } = useStaffMachineStore();

  const [showIntake, setShowIntake] = useState(false);
  const [showStartPicker, setShowStartPicker] = useState(false);
  const [showReleaseSheet, setShowReleaseSheet] = useState(false);
  const [releaseActingId, setReleaseActingId] = useState<number | null>(null);

  // Lightweight summary load: first page of queue + machine monitor, on focus only.
  useFocusEffect(
    useCallback(() => {
      loadQueue(15).catch(() => undefined);
      loadMachines().catch(() => undefined);
    }, [loadQueue, loadMachines]),
  );

  const safeQueue = useMemo(() => (Array.isArray(queue) ? queue : []), [queue]);
  const safeMachines = useMemo(() => (Array.isArray(machines) ? machines : []), [machines]);

  const displayTotal = pagination?.total ?? safeQueue.length;

  const totalKg = useMemo(
    () => safeQueue.reduce((sum, b) => sum + (Number(b.weight_kg) || 0), 0),
    [safeQueue],
  );

  const unassignedBookings = useMemo(
    () => safeQueue.filter((b) => b.status === 'pending' && !b.assigned_staff_id),
    [safeQueue],
  );

  const readyBookings = useMemo(
    () => safeQueue.filter((b) => b.status === 'ready_for_pickup'),
    [safeQueue],
  );

  const turnoverList = useMemo(() => {
    const active = safeQueue.filter((b) => b.status !== 'completed' && b.status !== 'cancelled');
    return [...active]
      .sort((a, b) => {
        const pa = TURNOVER_PRIORITY[a.status] ?? 9;
        const pb = TURNOVER_PRIORITY[b.status] ?? 9;
        if (pa !== pb) return pa - pb;
        const ta = a.created_at ? new Date(a.created_at).getTime() : 0;
        const tb = b.created_at ? new Date(b.created_at).getTime() : 0;
        return ta - tb;
      })
      .slice(0, 5);
  }, [safeQueue]);

  const nextUp: Booking | null = useMemo(() => {
    if (unassignedBookings.length) {
      return [...unassignedBookings].sort((a, b) => {
        const ta = a.created_at ? new Date(a.created_at).getTime() : 0;
        const tb = b.created_at ? new Date(b.created_at).getTime() : 0;
        return ta - tb;
      })[0];
    }
    return turnoverList[0] ?? null;
  }, [unassignedBookings, turnoverList]);

  const startableMachines = useMemo(
    () => safeMachines.filter((m) => m.status === 'available' || m.status === 'reserved'),
    [safeMachines],
  );

  const releaseQueue = useMemo(() => {
    return safeQueue
      .filter((b) => b.status === 'in_progress' || b.status === 'ready_for_pickup')
      .sort((a, b) => {
        // in_progress first (needs packing), then ready_for_pickup (needs handover)
        if (a.status !== b.status) return a.status === 'in_progress' ? -1 : 1;
        const ta = a.created_at ? new Date(a.created_at).getTime() : 0;
        const tb = b.created_at ? new Date(b.created_at).getTime() : 0;
        return ta - tb;
      });
  }, [safeQueue]);

  const attentionCount = unassignedBookings.length + readyBookings.length + metrics.completed;

  const bayCapsules = useMemo(
    () => [
      {
        id: 'available' as const,
        label: 'Available',
        count: String(metrics.available),
        sub: 'Ready bays',
        icon: 'check-circle' as const,
        color: '#10B981',
        bgColor: '#D1FAE5',
      },
      {
        id: 'running' as const,
        label: 'In Cycle',
        count: String(metrics.running),
        sub: 'Running',
        icon: 'play' as const,
        color: '#0284C7',
        bgColor: '#E0F2FE',
      },
      {
        id: 'completed' as const,
        label: 'Ready',
        count: String(metrics.completed),
        sub: 'To unload',
        icon: 'package' as const,
        color: '#D97706',
        bgColor: '#FEF3C7',
      },
    ],
    [metrics],
  );

  const isRefreshing = isBookingsLoading || isMachinesLoading;

  const onRefresh = useCallback(() => {
    loadQueue(15).catch(() => undefined);
    loadMachines().catch(() => undefined);
  }, [loadQueue, loadMachines]);

  const staffName = user?.name || 'Sandra Alex';
  const firstName = staffName.split(' ')[0];

  const getInitials = (name?: string | null) => {
    if (!name) return 'SA';
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  const getGreeting = () => {
    const currentHour = new Date().getHours();
    if (currentHour < 12) {
      return 'Good morning';
    }
    if (currentHour < 18) {
      return 'Good afternoon';
    }
    return 'Good evening';
  };

  const initials = getInitials(staffName);
  const greeting = getGreeting();

  const goToBookingDetail = (id: number) => {
    router.push({ pathname: '/(staff)/booking/[id]', params: { id: String(id) } });
  };

  const goToMachines = (filter?: 'available' | 'running' | 'completed' | 'all') => {
    if (filter) {
      setMachineFilter(filter);
    }
    router.push('/(staff)/(tabs)/machines');
  };

  const handleMachineStatusSubmit = async (id: number, payload: UpdateMachineStatusPayload) => {
    try {
      await updateMachineStatus(id, payload);
      toast.success('Machine updated', {
        description: `Bay status set to ${payload.status.replace(/_/g, ' ')}.`,
      });
    } catch {
      toast.error('Machine update failed', {
        description: useStaffMachineStore.getState().error || 'Could not update bay status.',
      });
    }
  };

  const handleReleaseBooking = async (booking: Booking) => {
    const target: BookingStatus | undefined =
      booking.status === 'in_progress'
        ? 'ready_for_pickup'
        : booking.status === 'ready_for_pickup'
          ? 'completed'
          : nextStatus[booking.status];
    if (!target) return;
    setReleaseActingId(booking.id);
    try {
      await updateBookingStatus(booking.id, { status: target });
      toast.success(
        target === 'ready_for_pickup' ? 'Marked ready for pickup' : 'Handover completed',
        {
          description: `${booking.booking_code} • ${booking.customer_name} moved to ${target.replace(/_/g, ' ')}.`,
        },
      );
    } catch {
      toast.error('Release failed', {
        description:
          useStaffBookingStore.getState().error || 'Could not update this booking right now.',
      });
    } finally {
      setReleaseActingId(null);
    }
  };

  const handlePickStartMachine = (machine: MachineItem) => {
    setShowStartPicker(false);
    // Small delay so the picker dismiss animation finishes before the status modal opens.
    setTimeout(() => openStatusModal(machine), 150);
  };

  const heroSubtitle =
    isRefreshing && !safeQueue.length
      ? 'Loading today’s queue…'
      : `${displayTotal} booking${displayTotal === 1 ? '' : 's'} • ${totalKg.toFixed(1)} KG in queue`;

  const nextUpConfig = nextUp ? STATUS_CONFIG[nextUp.status] : null;
  const nextUpBay = nextUp?.assigned_machine?.code ?? 'Unassigned bay';
  const nextUpWhen = nextUp?.estimated_pickup_formatted ?? nextUp?.created_at_formatted ?? 'Today';

  return (
    <SafeAreaView className="flex-1 bg-[#F4F6F9]" edges={['top']}>
      <StatusBar barStyle="dark-content" />

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 115 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            tintColor="#01B5E5"
            colors={['#01B5E5']}
          />
        }
      >
        {/* Top header: avatar + greeting + name on left; notification bell on right */}
        <View className="flex-row items-center justify-between px-5 pt-3 pb-3">
          <View className="flex-row items-center gap-3">
            <TouchableOpacity
              accessibilityLabel="Open staff profile"
              onPress={() => router.push('/(staff)/(tabs)/profile')}
              activeOpacity={0.8}
              style={styles.headerAvatar}
            >
              <Text style={styles.headerAvatarText}>{initials}</Text>
            </TouchableOpacity>

            <View className="justify-center">
              <Text style={styles.headerGreetingText}>{greeting}</Text>
              <Text style={styles.headerNameText}>{firstName}</Text>
            </View>
          </View>

          <TouchableOpacity
            accessibilityLabel="Station notifications"
            onPress={() =>
              Alert.alert(
                'Station updates',
                `${unassignedBookings.length} unassigned booking(s)\n${readyBookings.length} ready for pickup\n${metrics.completed} machine(s) finished and waiting to unload.`,
              )
            }
            activeOpacity={0.8}
            style={styles.headerActionButton}
          >
            <Feather name="bell" size={19} color="#475569" />
            {attentionCount > 0 ? (
              <View style={styles.notificationBadge}>
                <Text style={styles.notificationBadgeText}>
                  {attentionCount > 99 ? '99+' : String(attentionCount)}
                </Text>
              </View>
            ) : null}
          </TouchableOpacity>
        </View>

        {/* Hero banner card */}
        <View className="px-5 pt-8">
          <View style={styles.heroCard}>
            <View style={styles.heroMascotPopout}>
              <View style={styles.heroMascotBodyClip} pointerEvents="none">
                <Image
                  source={MASCOT_FRONTAL}
                  accessibilityLabel="Cleanqo staff mascot"
                  style={[styles.heroMascotImage, styles.heroMascotBodyImage]}
                  contentFit="contain"
                />
              </View>
            </View>

            <View style={styles.heroContentRight}>
              <Text className="text-[17px] font-black text-white leading-tight">
                {"Today's Booking Queue"}
              </Text>
              <Text className="text-xs font-semibold text-white/90 mt-1">{heroSubtitle}</Text>

              <TouchableOpacity
                onPress={() => router.push('/(staff)/(tabs)/bookings')}
                activeOpacity={0.85}
                style={styles.heroButton}
              >
                <Text style={styles.heroButtonText}>View Bookings</Text>
                <View style={styles.heroButtonArrowCircle}>
                  <Feather name="arrow-right" size={11} color="#020617" />
                </View>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Live error banners */}
        {bookingError ? (
          <View className="px-5 pt-3">
            <TouchableOpacity
              onPress={clearBookingError}
              className="rounded-2xl border border-rose-200 bg-rose-50 p-3.5"
              activeOpacity={0.8}
            >
              <Text className="text-xs font-bold text-rose-700">{bookingError}</Text>
              <Text className="mt-0.5 text-[11px] font-semibold text-rose-500">
                Tap to dismiss, pull to retry
              </Text>
            </TouchableOpacity>
          </View>
        ) : null}
        {machineError ? (
          <View className="px-5 pt-2">
            <TouchableOpacity
              onPress={clearMachineError}
              className="rounded-2xl border border-rose-200 bg-rose-50 p-3.5"
              activeOpacity={0.8}
            >
              <Text className="text-xs font-bold text-rose-700">{machineError}</Text>
              <Text className="mt-0.5 text-[11px] font-semibold text-rose-500">
                Tap to dismiss, pull to retry
              </Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {/* Machine bay statistics cards (live metrics, non-interactive) */}
        <View className="px-5 pt-4">
          <View className="flex-row gap-2.5">
            {bayCapsules.map((bay) => (
              <View key={bay.id} style={styles.bayStatusCard}>
                <View
                  className="h-8 w-8 rounded-xl items-center justify-center"
                  style={{ backgroundColor: bay.bgColor }}
                >
                  <Feather name={bay.icon} size={16} color={bay.color} />
                </View>

                <Text className="text-[19px] font-black text-slate-900 tracking-tight mt-3 mb-0.5">
                  {isMachinesLoading && !safeMachines.length ? '–' : bay.count}
                </Text>

                <Text className="text-xs font-semibold text-slate-400">{bay.label}</Text>
                <Text className="text-[10px] font-semibold text-slate-300">{bay.sub}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Operations hub header */}
        <View className="px-5 pt-5 pb-2">
          <Text className="text-xl font-black text-slate-900 tracking-tight">Operations Hub</Text>
          <Text className="text-xs font-semibold text-slate-400 mt-0.5">
            Next ticket, bay availability and quick station actions
          </Text>
        </View>

        {/* Operations bento grid */}
        <View className="px-5 pt-1.5">
          <View className="flex-row gap-3">
            {/* Left column: next-up ticket card (live) */}
            <TouchableOpacity
              activeOpacity={0.9}
              onPress={() =>
                nextUp ? goToBookingDetail(nextUp.id) : router.push('/(staff)/(tabs)/bookings')
              }
              style={styles.leftBentoCard}
            >
              <View style={styles.badgePillMint}>
                <Text style={styles.badgePillMintText}>{nextUpConfig?.label ?? 'Next ticket'}</Text>
              </View>

              <View className="mt-3.5">
                {nextUp ? (
                  <>
                    <Text
                      className="text-lg font-black text-teal-950 leading-tight"
                      numberOfLines={2}
                    >
                      {nextUp.service_type_label}
                    </Text>
                    <Text className="text-xs font-semibold text-teal-800/80 mt-2" numberOfLines={1}>
                      {nextUpWhen}
                    </Text>
                    <Text
                      className="text-xs font-semibold text-teal-800/80 mt-0.5"
                      numberOfLines={1}
                    >
                      {Number(nextUp.weight_kg || 0).toFixed(1)} KG • {nextUp.loads_count || 1} load
                    </Text>
                    <Text className="text-xs font-bold text-teal-950 mt-1" numberOfLines={1}>
                      {nextUpBay}
                    </Text>
                  </>
                ) : (
                  <>
                    <Text className="text-lg font-black text-teal-950 leading-tight">
                      Queue is{'\n'}clear
                    </Text>
                    <Text className="text-xs font-semibold text-teal-800/80 mt-2">
                      No active tickets right now.
                    </Text>
                    <Text className="text-xs font-bold text-teal-950 mt-1">
                      Tap to open bookings
                    </Text>
                  </>
                )}
              </View>

              <View className="flex-row items-center gap-2.5 mt-5 pt-3 border-t border-teal-900/10">
                <View
                  className="h-9 w-9 rounded-full bg-white items-center justify-center border border-teal-200"
                  style={shadows.compact}
                >
                  <Text className="text-xs font-black text-teal-800">
                    {nextUp ? getInitials(nextUp.customer_name) : 'CQ'}
                  </Text>
                </View>
                <View className="flex-1">
                  <Text className="text-[10px] font-semibold text-teal-700">
                    {nextUp ? nextUp.booking_code : 'Customer'}
                  </Text>
                  <Text className="text-xs font-black text-teal-950" numberOfLines={1}>
                    {nextUp ? nextUp.customer_name : 'No one waiting'}
                  </Text>
                </View>
              </View>
            </TouchableOpacity>

            {/* Right column: live availability + quick actions */}
            <View style={styles.rightColumnContainer}>
              <TouchableOpacity
                activeOpacity={0.9}
                onPress={() => goToMachines('all')}
                style={styles.topRightBentoCard}
              >
                <View className="flex-row items-center justify-between mb-2">
                  <View style={styles.badgePillCool}>
                    <Text style={styles.badgePillCoolText}>{metrics.total} Combo Bays</Text>
                  </View>

                  <View
                    className="w-8 h-8 rounded-xl bg-sky-200/70 items-center justify-center"
                    style={shadows.compact}
                  >
                    <Feather name="disc" size={16} color="#0284C7" />
                  </View>
                </View>

                <Text className="text-base font-black text-slate-900 leading-tight">
                  {metrics.available} Available{'\n'}Bays
                </Text>
                <Text className="text-[11px] font-semibold text-slate-800/80 mt-1.5">
                  {metrics.running} In-Use (Wash & Dry)
                </Text>
                <Text className="text-[11px] font-semibold text-slate-800/80">
                  {metrics.total} Units Total
                </Text>
                <Text className="text-[11px] font-bold text-slate-900 mt-0.5">
                  {metrics.completed > 0
                    ? `${metrics.completed} finished • ready to unload`
                    : 'Ready for load'}
                </Text>
              </TouchableOpacity>

              {/* Quick actions: intake / start cycle / release */}
              <View style={styles.bottomRightBentoCard}>
                <TouchableOpacity
                  accessibilityLabel="New walk-in booking"
                  onPress={() => setShowIntake(true)}
                  activeOpacity={0.7}
                  style={styles.lavenderActionCircle}
                >
                  <Feather name="plus" size={18} color="#6D28D9" />
                </TouchableOpacity>

                <TouchableOpacity
                  accessibilityLabel="Start machine cycle"
                  onPress={() => setShowStartPicker(true)}
                  activeOpacity={0.7}
                  style={styles.lavenderActionCircle}
                >
                  <Feather name="play" size={17} color="#6D28D9" />
                </TouchableOpacity>

                <TouchableOpacity
                  accessibilityLabel="Mark booking ready or complete"
                  onPress={() => setShowReleaseSheet(true)}
                  activeOpacity={0.7}
                  style={styles.lavenderActionCircle}
                >
                  <Feather name="package" size={17} color="#6D28D9" />
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>

        {/* Active turnover (live queue) */}
        <View className="px-5 pt-5">
          <View className="flex-row items-center justify-between mb-3">
            <View className="flex-1 pr-2">
              <Text numberOfLines={1} className="text-base font-extrabold text-slate-900">
                Active Turnover
              </Text>
              <Text className="text-[11px] font-semibold text-slate-400 mt-0.5">
                {turnoverList.length
                  ? `${turnoverList.length} ticket${turnoverList.length === 1 ? '' : 's'} needing action`
                  : 'Nothing in progress'}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => router.push('/(staff)/(tabs)/bookings')}
              activeOpacity={0.7}
            >
              <Text className="text-xs font-bold text-primary">View all</Text>
            </TouchableOpacity>
          </View>

          <View className="gap-2.5">
            {isBookingsLoading && !turnoverList.length ? (
              <View style={styles.taskCard} className="justify-center">
                <ActivityIndicator size="small" color="#01B5E5" />
                <Text className="ml-2.5 text-xs font-semibold text-slate-400">
                  Loading live queue…
                </Text>
              </View>
            ) : turnoverList.length ? (
              turnoverList.map((booking) => {
                const config = STATUS_CONFIG[booking.status];
                return (
                  <View key={booking.id} style={styles.taskCard}>
                    <View className="flex-1 pr-2">
                      <Text className="text-sm font-extrabold text-slate-900" numberOfLines={1}>
                        {booking.booking_code} · {booking.service_type_label}
                      </Text>
                      <View className="flex-row items-center gap-1.5 mt-1">
                        <Text className="text-xs font-semibold text-slate-600" numberOfLines={1}>
                          {booking.customer_name}
                        </Text>
                        <Text className="text-xs text-slate-400">•</Text>
                        <Text className="text-xs text-slate-400">
                          {Number(booking.weight_kg || 0).toFixed(1)} KG
                        </Text>
                        <Text className="text-xs text-slate-400">•</Text>
                        <Text className="text-xs text-slate-400" numberOfLines={1}>
                          {booking.assigned_machine?.code ?? 'Unassigned'}
                        </Text>
                      </View>
                    </View>

                    <View className="flex-row items-center gap-2">
                      <View
                        className="rounded-full px-2.5 py-1"
                        style={{ backgroundColor: config?.background ?? '#F1F5F9', maxWidth: 120 }}
                      >
                        <Text
                          className="text-[11px] font-extrabold"
                          style={{ color: config?.color ?? '#475569' }}
                          numberOfLines={1}
                        >
                          {config?.label ?? booking.status_label}
                        </Text>
                      </View>

                      <TouchableOpacity
                        onPress={() => goToBookingDetail(booking.id)}
                        activeOpacity={0.7}
                        style={styles.taskActionBtn}
                      >
                        <Feather name="arrow-right" size={14} color="#334155" />
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })
            ) : (
              <View className="items-center rounded-[20px] border border-dashed border-slate-200 bg-white px-6 py-8">
                <View className="h-12 w-12 items-center justify-center rounded-2xl bg-primary/10">
                  <Feather name="inbox" size={22} color="#01B5E5" />
                </View>
                <Text className="mt-3 text-sm font-black text-slate-900">Queue is clear</Text>
                <Text className="mt-1 text-center text-xs font-medium text-slate-400">
                  New drop-offs will appear here. Tap + to create a walk-in ticket.
                </Text>
              </View>
            )}
          </View>
        </View>
      </ScrollView>

      {/* Quick action 1: walk-in booking form */}
      <WalkInIntakeModal
        visible={showIntake}
        onClose={() => {
          setShowIntake(false);
          loadMachines(true).catch(() => undefined);
        }}
      />

      {/* Quick action 2: pick a startable bay, then adjust its status */}
      <Modal
        visible={showStartPicker}
        transparent
        animationType="fade"
        onRequestClose={() => setShowStartPicker(false)}
      >
        <View style={styles.sheetOverlay}>
          <TouchableOpacity
            activeOpacity={1}
            onPress={() => setShowStartPicker(false)}
            style={{ flex: 1 }}
          />
          <View style={styles.sheetContainer}>
            <View className="items-center mb-3">
              <View style={styles.sheetHandle} />
            </View>
            <View className="flex-row items-center justify-between mb-1">
              <View>
                <Text className="text-base font-black text-slate-900">Start a machine</Text>
                <Text className="text-xs font-semibold text-slate-400 mt-0.5">
                  {startableMachines.length
                    ? `${startableMachines.length} bay(s) available or reserved`
                    : 'No bays ready to start'}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setShowStartPicker(false)}
                activeOpacity={0.7}
                className="h-8 w-8 items-center justify-center rounded-full bg-slate-100"
              >
                <Feather name="x" size={16} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingVertical: 12, gap: 8 }}
              style={{ maxHeight: 340 }}
            >
              {startableMachines.length ? (
                startableMachines.map((machine) => (
                  <TouchableOpacity
                    key={machine.id}
                    onPress={() => handlePickStartMachine(machine)}
                    activeOpacity={0.8}
                    style={styles.pickerRow}
                  >
                    <View style={styles.pickerCodeBadge}>
                      <Text style={styles.pickerCodeText}>{machine.code}</Text>
                    </View>
                    <View className="flex-1 px-2.5">
                      <Text className="text-xs font-black text-slate-900" numberOfLines={1}>
                        {machine.name}
                      </Text>
                      <Text
                        className="text-[11px] font-semibold text-slate-400 mt-0.5"
                        numberOfLines={1}
                      >
                        {machine.capacity_formatted} •{' '}
                        {machine.status === 'reserved' ? 'Reserved' : 'Available'}
                      </Text>
                    </View>
                    <View style={styles.pickerPlayBtn}>
                      <Feather name="play" size={13} color="#FFFFFF" />
                    </View>
                  </TouchableOpacity>
                ))
              ) : (
                <View className="items-center rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-6 py-8">
                  <Feather name="disc" size={22} color="#94A3B8" />
                  <Text className="mt-2 text-sm font-black text-slate-700">All bays are busy</Text>
                  <Text className="mt-1 text-center text-xs font-medium text-slate-400">
                    Check the Machines tab for running cycles or completed loads to unload.
                  </Text>
                  <TouchableOpacity
                    onPress={() => {
                      setShowStartPicker(false);
                      goToMachines('all');
                    }}
                    activeOpacity={0.8}
                    className="mt-3 rounded-xl bg-slate-900 px-4 py-2.5"
                  >
                    <Text className="text-xs font-bold text-white">Open Machines</Text>
                  </TouchableOpacity>
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      <MachineStatusModal
        visible={isStatusModalOpen}
        machine={selectedMachine}
        onClose={closeStatusModal}
        onSubmit={handleMachineStatusSubmit}
        isMutating={isMachineMutating}
      />

      {/* Quick action 3: mark bookings ready / complete handover */}
      <Modal
        visible={showReleaseSheet}
        transparent
        animationType="fade"
        onRequestClose={() => setShowReleaseSheet(false)}
      >
        <View style={styles.sheetOverlay}>
          <TouchableOpacity
            activeOpacity={1}
            onPress={() => setShowReleaseSheet(false)}
            style={{ flex: 1 }}
          />
          <View style={styles.sheetContainer}>
            <View className="items-center mb-3">
              <View style={styles.sheetHandle} />
            </View>
            <View className="flex-row items-center justify-between mb-1">
              <View className="flex-1 pr-2">
                <Text className="text-base font-black text-slate-900">Ready for release</Text>
                <Text className="text-xs font-semibold text-slate-400 mt-0.5">
                  {releaseQueue.length
                    ? 'Mark washed loads ready, then complete pickup handover'
                    : 'No loads waiting for release'}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setShowReleaseSheet(false)}
                activeOpacity={0.7}
                className="h-8 w-8 items-center justify-center rounded-full bg-slate-100"
              >
                <Feather name="x" size={16} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingVertical: 12, gap: 8 }}
              style={{ maxHeight: 380 }}
            >
              {releaseQueue.length ? (
                releaseQueue.map((booking) => {
                  const isReadyStage = booking.status === 'ready_for_pickup';
                  const acting = releaseActingId === booking.id;
                  const busy = isBookingMutating && acting;
                  return (
                    <View key={booking.id} style={styles.pickerRow}>
                      <View className="flex-1 pr-2">
                        <Text className="text-xs font-black text-slate-900" numberOfLines={1}>
                          {booking.booking_code} · {booking.customer_name}
                        </Text>
                        <Text
                          className="text-[11px] font-semibold text-slate-400 mt-0.5"
                          numberOfLines={1}
                        >
                          {booking.service_type_label} • {Number(booking.weight_kg || 0).toFixed(1)}{' '}
                          KG • {booking.assigned_machine?.code ?? 'No bay'}
                        </Text>
                        <View
                          className="self-start rounded-full px-2 py-0.5 mt-1.5"
                          style={{
                            backgroundColor: STATUS_CONFIG[booking.status]?.background ?? '#F1F5F9',
                          }}
                        >
                          <Text
                            className="text-[10px] font-extrabold"
                            style={{ color: STATUS_CONFIG[booking.status]?.color ?? '#475569' }}
                          >
                            {STATUS_CONFIG[booking.status]?.label ?? booking.status_label}
                          </Text>
                        </View>
                      </View>
                      <TouchableOpacity
                        disabled={isBookingMutating}
                        onPress={() => handleReleaseBooking(booking)}
                        activeOpacity={0.8}
                        style={[
                          styles.releaseActionBtn,
                          { backgroundColor: isReadyStage ? '#047857' : '#6D28D9' },
                        ]}
                      >
                        {busy ? (
                          <ActivityIndicator size="small" color="#FFFFFF" />
                        ) : (
                          <>
                            <Feather
                              name={isReadyStage ? 'check' : 'package'}
                              size={13}
                              color="#FFFFFF"
                            />
                            <Text style={styles.releaseActionText}>
                              {isReadyStage ? 'Complete' : 'Mark Ready'}
                            </Text>
                          </>
                        )}
                      </TouchableOpacity>
                    </View>
                  );
                })
              ) : (
                <View className="items-center rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-6 py-8">
                  <Feather name="package" size={22} color="#94A3B8" />
                  <Text className="mt-2 text-sm font-black text-slate-700">Nothing to release</Text>
                  <Text className="mt-1 text-center text-xs font-medium text-slate-400">
                    Loads in progress will show up here once washing finishes.
                  </Text>
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  headerAvatar: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#E0F2FE',
    borderWidth: 1,
    borderColor: '#BAE6FD',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerAvatarText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0284C7',
    letterSpacing: 0.5,
  },
  headerGreetingText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#64748B',
    marginBottom: 1,
  },
  headerNameText: {
    fontSize: 17,
    fontWeight: '900',
    color: '#0F172A',
    letterSpacing: -0.3,
  },
  headerActionButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
    position: 'relative',
  },
  notificationBadge: {
    position: 'absolute',
    top: -3,
    right: -3,
    minWidth: 17,
    height: 17,
    borderRadius: 8.5,
    backgroundColor: '#01B5E5',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  notificationBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '900',
    lineHeight: 11,
  },
  heroCard: {
    backgroundColor: '#01B5E5',
    borderRadius: 26,
    paddingTop: 14,
    paddingBottom: 8,
    paddingRight: 16,
    minHeight: 132,
    position: 'relative',
    shadowColor: '#01B5E5',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 2,
    justifyContent: 'center',
    overflow: 'visible',
  },
  heroMascotPopout: {
    position: 'absolute',
    left: -48,
    top: -74,
    bottom: 0,
    width: 245,
    justifyContent: 'flex-end',
    alignItems: 'center',
    zIndex: 10,
  },
  heroMascotBodyClip: {
    position: 'absolute',
    left: 48,
    right: 0,
    top: 0,
    bottom: 0,
    overflow: 'hidden',
  },
  heroMascotImage: {
    position: 'absolute',
    left: -96,
    top: 0,
    width: 350,
    height: 350,
  },
  heroMascotBodyImage: {
    top: -50,
  },
  heroContentRight: {
    marginLeft: 176,
    justifyContent: 'center',
    zIndex: 5,
  },
  heroButton: {
    backgroundColor: '#020617',
    paddingLeft: 14,
    paddingRight: 6,
    paddingVertical: 6,
    borderRadius: 20,
    alignSelf: 'flex-start',
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    shadowColor: '#020617',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  heroButtonText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  heroButtonArrowCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bayStatusCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 14,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 3,
    elevation: 1,
  },
  leftBentoCard: {
    flex: 1,
    backgroundColor: '#CCFBF1',
    borderRadius: 26,
    padding: 16,
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#99F6E4',
    shadowColor: '#0D9488',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  rightColumnContainer: {
    flex: 1,
    justifyContent: 'space-between',
    gap: 12,
  },
  badgePillMint: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255, 255, 255, 0.65)',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(13, 148, 136, 0.2)',
  },
  badgePillMintText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0F766E',
  },
  topRightBentoCard: {
    backgroundColor: '#E0F2FE',
    borderRadius: 24,
    padding: 14,
    borderWidth: 1,
    borderColor: '#BAE6FD',
    shadowColor: '#0284C7',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  badgePillCool: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    paddingHorizontal: 9,
    paddingVertical: 2.5,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(2, 132, 199, 0.2)',
  },
  badgePillCoolText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#0369A1',
  },
  bottomRightBentoCard: {
    backgroundColor: '#EDE9FE',
    borderRadius: 24,
    paddingHorizontal: 12,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#DDD6FE',
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  lavenderActionCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 0,
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  taskCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 14,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 3,
    elevation: 1,
  },
  taskActionBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetOverlay: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.55)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 26,
    maxHeight: '80%',
  },
  sheetHandle: {
    width: 44,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#E2E8F0',
  },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#F1F5F9',
    borderRadius: 18,
    padding: 12,
  },
  pickerCodeBadge: {
    backgroundColor: '#01B5E5',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 6,
    minWidth: 52,
    alignItems: 'center',
  },
  pickerCodeText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.4,
  },
  pickerPlayBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#01B5E5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  releaseActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minWidth: 104,
    justifyContent: 'center',
  },
  releaseActionText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#FFFFFF',
  },
});
