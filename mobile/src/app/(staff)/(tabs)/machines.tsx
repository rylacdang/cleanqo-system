import { themeKeyboardAppearance, themeBarStyle, themeColor, useTheme } from '@/theme';
import { OperationStatusBadge } from '@/features/shared/home/components/operation-status-badge';
import { useTranslation, localizeSystemError } from '@/localization';
import React, { useCallback, useMemo, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import {
  RefreshControl,
  FlatList,
  StatusBar,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useScreenFocusEffect } from '@/hooks/use-screen-focus-effect';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Feather from '@expo/vector-icons/Feather';
import { MachineGridSkeleton, MetricsSkeleton } from '@/components/ui/skeleton';
import { DeferredScreen } from '@/components/navigation/deferred-screen';
import { toast } from '@/components/ui/sonner';
import { useStaffMachineStore } from '@/store/use-staff-machine-store';
import { MachineItem, UpdateMachineStatusPayload } from '@/types/machine';
import {
  MachineCard,
  MachineFilterTabs,
  MachineMetricCard,
  MachineStatusModal,
} from '@/features/staff/machines';

export default function StaffMachinesScreen() {
  useTheme();
  const { t } = useTranslation();
  return (
    <DeferredScreen title={t('Machines')} columns={2}>
      <StaffMachinesContent />
    </DeferredScreen>
  );
}

function StaffMachinesContent() {
  useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const {
    machines,
    metrics,
    filter,
    searchQuery,
    selectedMachine,
    isStatusModalOpen,
    isMutating,
    error,
    loadMachines,
    updateStatus,
    setFilter,
    setSearchQuery,
    openStatusModal,
    closeStatusModal,
    markCycleFinished,
    clearError,
    lastFetchedAt,
  } = useStaffMachineStore(
    useShallow((state) => ({
      machines: state.machines,
      metrics: state.metrics,
      filter: state.filter,
      searchQuery: state.searchQuery,
      selectedMachine: state.selectedMachine,
      isStatusModalOpen: state.isStatusModalOpen,
      isMutating: state.isMutating,
      error: state.error,
      loadMachines: state.loadMachines,
      updateStatus: state.updateStatus,
      setFilter: state.setFilter,
      setSearchQuery: state.setSearchQuery,
      openStatusModal: state.openStatusModal,
      closeStatusModal: state.closeStatusModal,
      markCycleFinished: state.markCycleFinished,
      clearError: state.clearError,
      lastFetchedAt: state.lastFetchedAt,
    })),
  );

  const [localSearch, setLocalSearch] = useState(searchQuery);
  const [isManualRefreshing, setIsManualRefreshing] = useState(false);

  // Poll machine monitor every 20 seconds while screen is actively focused.
  // The poller always forces (live monitor) but stays silent; the focus load
  // is cache-first via the store so revisits render instantly.
  useScreenFocusEffect(
    useCallback(() => {
      loadMachines().catch(() => undefined);

      const interval = setInterval(() => {
        loadMachines({ silent: true, force: true }).catch(() => undefined);
      }, 20000);

      return () => clearInterval(interval);
    }, [loadMachines]),
  );

  const hasCache = lastFetchedAt !== null;
  const isInitialLoading = !hasCache && machines.length === 0 && !error;

  const attentionCount = useMemo(
    () => metrics.completed + metrics.maintenance + metrics.out_of_order,
    [metrics],
  );

  // Filter machines based on selected tab and search input
  const filteredMachines = useMemo(() => {
    const q = localSearch.trim().toLowerCase();

    return machines.filter((machine) => {
      // Filter by tab
      if (filter === 'washers') {
        const isWasher = machine.type === 'washer' || machine.code.startsWith('W');
        if (!isWasher) return false;
      }
      if (filter === 'dryers') {
        const isDryer = machine.type === 'dryer' || machine.code.startsWith('D');
        if (!isDryer) return false;
      }
      if (filter === 'paused' && machine.status !== 'paused') return false;
      if (filter === 'running' && machine.status !== 'running') return false;
      if (filter === 'available' && machine.status !== 'available') return false;
      if (filter === 'completed' && machine.status !== 'completed') return false;
      if (
        filter === 'issues' &&
        machine.status !== 'maintenance' &&
        machine.status !== 'out_of_order'
      ) {
        return false;
      }
      if (filter === 'reserved' && machine.status !== 'reserved') return false;

      // Filter by search query
      if (q) {
        const matchCode = machine.code.toLowerCase().includes(q);
        const matchName = machine.name.toLowerCase().includes(q);
        const matchModel = (machine.model_number || '').toLowerCase().includes(q);
        const matchCustomer = (machine.current_customer_name || '').toLowerCase().includes(q);
        const matchOrder = (machine.current_order_reference || '').toLowerCase().includes(q);

        return matchCode || matchName || matchModel || matchCustomer || matchOrder;
      }

      return true;
    });
  }, [machines, filter, localSearch]);

  const handleStatusSubmit = useCallback(
    async (id: number, payload: UpdateMachineStatusPayload) => {
      try {
        await updateStatus(id, payload);
        toast.success(t('Machine Updated'), {
          description: t('Status successfully adjusted to {value1}.', {
            value1: payload.status.replace(/_/g, ' '),
          }),
        });
      } catch {
        if (useStaffMachineStore.getState().isStatusModalOpen) return;

        toast.error(t('Update Failed'), {
          description:
            useStaffMachineStore.getState().error || t('Failed to adjust machine status.'),
        });
      }
    },
    [updateStatus, t],
  );

  const handleQuickUnload = useCallback(
    (machine: MachineItem) => {
      handleStatusSubmit(machine.id, {
        status: 'available',
        notes: t('Unloaded and marked available for next customer.'),
      });
    },
    [handleStatusSubmit, t],
  );

  const handleCycleFinished = useCallback(
    (machineId: number) => {
      const target = useStaffMachineStore.getState().machines.find((m) => m.id === machineId);
      if (!target || target.status !== 'running') return;
      const name = target
        ? `${target.code} (${target.name})`
        : t('Machine #{value1}', { value1: machineId });

      toast.success(t('Cycle Completed'), {
        description: t('{value1} has finished its cycle and is ready for unload.', {
          value1: name,
        }),
      });

      markCycleFinished(machineId);
    },
    [markCycleFinished, t],
  );

  const handleRefresh = async () => {
    setIsManualRefreshing(true);
    try {
      await loadMachines({ force: true });
    } finally {
      setIsManualRefreshing(false);
    }
  };

  return (
    <View className="flex-1 bg-[#F4F6F9] dark:bg-[#020617]" style={{ paddingTop: insets.top }}>
      <StatusBar barStyle={themeBarStyle('dark-content')} />
      <FlatList
        data={isInitialLoading ? [] : filteredMachines}
        keyExtractor={(machine) => String(machine.id)}
        numColumns={2}
        initialNumToRender={1}
        maxToRenderPerBatch={1}
        windowSize={5}
        extraData={isMutating}
        columnWrapperStyle={{
          paddingHorizontal: 20,
          justifyContent: 'space-between',
          marginBottom: 14,
        }}
        renderItem={({ item: machine }) => (
          <View style={{ width: '48.5%' }}>
            <MachineCard
              machine={machine}
              onAdjustStatus={openStatusModal}
              onQuickUnload={handleQuickUnload}
              onCycleFinished={handleCycleFinished}
              isMutating={isMutating}
            />
          </View>
        )}
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior="never"
        automaticallyAdjustContentInsets={false}
        refreshControl={
          <RefreshControl
            refreshing={isManualRefreshing}
            onRefresh={handleRefresh}
            tintColor={themeColor('#01B5E5')}
            colors={['#01B5E5']}
            progressBackgroundColor={themeColor('#FFFFFF', 'background')}
          />
        }
        ListHeaderComponent={
          <>
            {/* Top Header */}
            <View className="px-5 pb-2 pt-3">
              <View className="flex-row flex-wrap items-center gap-x-2 gap-y-1">
                <Text className="max-w-full shrink text-[28px] font-black tracking-tight text-slate-900 dark:text-slate-100">
                  {t('Machines')}
                </Text>
                <OperationStatusBadge />
              </View>

              {/* Search Bar */}
              <View className="mt-3 flex-row items-center rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 dark:border-slate-700 dark:bg-slate-900">
                <Feather name="search" size={16} color={themeColor('#94A3B8')} />
                <TextInput
                  keyboardAppearance={themeKeyboardAppearance()}
                  value={localSearch}
                  onChangeText={(text) => {
                    setLocalSearch(text);
                    setSearchQuery(text);
                  }}
                  placeholder={t('Search bays, customers, orders...')}
                  placeholderTextColor={themeColor('#94A3B8')}
                  className="ml-2.5 flex-1 text-xs font-semibold text-slate-800 dark:text-slate-200"
                />
                {localSearch ? (
                  <TouchableOpacity
                    onPress={() => {
                      setLocalSearch('');
                      setSearchQuery('');
                    }}
                    activeOpacity={0.7}
                    className="p-1"
                  >
                    <Feather name="x" size={14} color={themeColor('#94A3B8')} />
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>

            {/* Metric Summary Stat Cards */}
            {isInitialLoading ? (
              <MetricsSkeleton cards={4} />
            ) : (
              <View className="mx-5 mt-3 flex-row gap-2">
                <MachineMetricCard
                  label={t('In Cycle')}
                  value={metrics.running}
                  icon="play"
                  color={themeColor('#01B5E5')}
                />
                <MachineMetricCard
                  label={t('Ready')}
                  value={metrics.available}
                  icon="check-circle"
                  color={themeColor('#10B981')}
                />
                <MachineMetricCard
                  label={t('Attention')}
                  value={attentionCount}
                  icon="alert-triangle"
                  color={themeColor('#F59E0B')}
                  subLabel={t('{value1} done', { value1: metrics.completed })}
                />
                <MachineMetricCard
                  label={t('Total')}
                  value={metrics.total}
                  icon="cpu"
                  color={themeColor('#64748B')}
                />
              </View>
            )}

            {/* Status Filter Tabs */}
            <MachineFilterTabs
              filter={filter}
              onSelectFilter={setFilter}
              counts={{
                all: metrics.total,
                washers:
                  metrics.washers_total ??
                  machines.filter((m) => m.type === 'washer' || m.code.startsWith('W')).length,
                dryers:
                  metrics.dryers_total ??
                  machines.filter((m) => m.type === 'dryer' || m.code.startsWith('D')).length,
                running: metrics.running,
                paused: metrics.paused ?? 0,
                available: metrics.available,
                completed: metrics.completed,
                issues: metrics.maintenance + metrics.out_of_order,
              }}
            />

            {/* Machines List Section (2 Columns) */}
            <View className="px-5 pt-5">
              <View className="mb-3 flex-row items-end justify-between">
                <View>
                  <Text className="text-lg font-black text-slate-900 dark:text-slate-100">
                    {t('Commercial Bays')}
                  </Text>
                  <Text className="mt-0.5 text-xs font-semibold text-slate-400 dark:text-slate-400">
                    {t('5 Stacked Bays • 10 Units')}
                  </Text>
                </View>
                <Text className="text-xs font-black text-primary">
                  {filteredMachines.length} {t('of')} {machines.length} {t('shown')}
                </Text>
              </View>

              {/* Error Banner */}
              {error ? (
                <TouchableOpacity
                  onPress={hasCache ? clearError : () => handleRefresh().catch(() => undefined)}
                  className="mb-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 dark:border-rose-800 dark:bg-rose-950"
                >
                  <Text className="text-sm font-bold text-rose-700 dark:text-rose-400">
                    {localizeSystemError(error)}
                  </Text>
                  <Text className="mt-1 text-xs font-semibold text-rose-500">
                    {hasCache ? t('Tap to dismiss') : t('Tap to retry')}
                  </Text>
                </TouchableOpacity>
              ) : null}

              {/* Machines Cards (2-Column Grid) */}
            </View>
          </>
        }
        ListEmptyComponent={
          <View className="px-5">
            {isInitialLoading ? (
              <MachineGridSkeleton />
            ) : (
              <View className="items-center rounded-[24px] border border-dashed border-slate-200 bg-white px-6 py-12 dark:border-slate-700 dark:bg-slate-900">
                <View className="h-14 w-14 items-center justify-center rounded-2xl bg-primary/10">
                  <Feather name="disc" size={25} color={themeColor('#01B5E5')} />
                </View>
                <Text className="mt-4 text-base font-black text-slate-900 dark:text-slate-100">
                  {t('No machines match filter')}
                </Text>
                <Text className="mt-1 text-center text-sm font-medium text-slate-400 dark:text-slate-400">
                  {t('Try selecting a different filter tab or clearing your search.')}
                </Text>
              </View>
            )}
          </View>
        }
      />

      {/* Adjust Status Modal */}
      <MachineStatusModal
        visible={isStatusModalOpen}
        machine={selectedMachine}
        error={error}
        onClose={closeStatusModal}
        onSubmit={handleStatusSubmit}
        isMutating={isMutating}
      />
    </View>
  );
}
