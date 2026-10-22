import { themeKeyboardAppearance, themeStyle, themeColor, useTheme } from '@/theme';
import { OperationNotice } from '@/features/shared/booking/components/operation-notice';
import { useOperationStore } from '@/store/use-operation-store';
import { useTranslation } from '@/localization';
import { isValidPhoneNumber, phoneNumberInput } from '@/utils/phone';
import React, { useRef } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Platform,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { BaseModal } from '@/components/ui/modal';
import { withLazyModal } from '@/components/ui/lazy-modal';
import { shadows } from '@/constants/shadows';
import { Input } from '@/components/ui/input';
import { BookingServiceType } from '@/types/booking';
import { IntakeMachineBaySelector, IntakeSuppliesSelector } from '@/features/shared/booking';
import { MeasuredLoadsFields } from '@/features/shared/booking/components/measured-loads-fields';
import { DropOffPickupNote } from '@/features/shared/booking/components/drop-off-pickup-note';
import { useWalkInIntake } from '../hooks/use-walk-in-intake';

const SERVICE_ICONS: Record<BookingServiceType, keyof typeof Feather.glyphMap> = {
  wash_and_dry_and_fold: 'layers',
  wash_and_dry: 'refresh-cw',
  wash: 'droplet',
  dry: 'wind',
};

export interface WalkInIntakeModalProps {
  visible: boolean;
  onClose: () => void;
}

const WalkInIntakeModalContent = React.memo(function WalkInIntakeModal({
  visible,
  onClose,
}: WalkInIntakeModalProps) {
  useTheme();
  const { t } = useTranslation();
  const operationClosed = useOperationStore((state) => state.status?.is_open !== true);
  const insets = useSafeAreaInsets();
  const {
    customerName,
    customerNameError,
    setCustomerName,
    customerPhone,
    customerPhoneError,
    validateCustomerPhone,
    setCustomerPhone,
    serviceMode,
    setServiceMode,
    availableServiceOptions,
    measurement,
    loadsCount,
    validWeight,
    weightError,
    serviceType,
    setServiceType,
    paymentStatus,
    setPaymentStatus,
    paymentMethod,
    setPaymentMethod,
    specialNotes,
    setSpecialNotes,
    assignedMachineId,
    setAssignedMachineId,
    machines,
    isLoadingMachines,
    refreshMachines,
    ensureInitialLoad,
    isLoadingSupplies,
    selectedSupplies,
    selectedSuppliesCount,
    suppliesTotal,
    categories,
    selectedCategory,
    setSelectedCategory,
    filteredSupplies,
    updateSupplyQty,
    parsedWeight,
    estimatedTotal,
    isMutating,
    submitWalkIn,
  } = useWalkInIntake();

  const lastRefreshRef = useRef<number>(0);
  const listRef = useRef<FlatList<{ key: string; content: React.ReactElement }>>(null);

  // Fetch after the actual entrance, so inventory updates do not compete with native layout.
  const handleOpened = () => {
    if (machines.length === 0) {
      ensureInitialLoad();
      lastRefreshRef.current = Date.now();
      return;
    }

    const now = Date.now();
    if (now - lastRefreshRef.current < 2500) return;
    lastRefreshRef.current = now;

    refreshMachines({ silent: true });
  };

  // Keep controlled values in the intake hook when offscreen sections are unmounted.
  const sections = [
    {
      key: 'customer',
      content: (
        <View
          className="rounded-[22px] bg-white p-4 border border-slate-100 mb-3 dark:bg-slate-900 dark:border-slate-800"
          style={themeStyle(shadows.card)}
        >
          <Text className="text-xs font-bold text-slate-700 mb-2.5 dark:text-slate-200">
            {t('Customer Information')}
          </Text>
          <Input
            label={t('Customer full name')}
            iconName="user"
            value={customerName}
            error={customerNameError}
            onChangeText={setCustomerName}
            placeholder={t('e.g. Maria Santos')}
            autoCapitalize="words"
          />
          <View className="mt-2.5">
            <Input
              label={t('Contact phone (Optional)')}
              iconName="phone"
              value={customerPhone}
              error={customerPhoneError}
              onBlur={validateCustomerPhone}
              onChangeText={(value) => setCustomerPhone(phoneNumberInput(value))}
              placeholder={t('09XXXXXXXXX (11 digits)')}
              maxLength={11}
              keyboardType="phone-pad"
            />
          </View>
        </View>
      ),
    },
    {
      key: 'mode',
      content: (
        <View
          className="rounded-[22px] bg-white p-4 border border-slate-100 mb-3 dark:bg-slate-900 dark:border-slate-800"
          style={themeStyle(shadows.card)}
        >
          <Text className="text-xs font-bold text-slate-700 mb-2 dark:text-slate-200">
            {t('Service Mode')}
          </Text>
          <View className="flex-row gap-2">
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => setServiceMode('drop_off')}
              className={`flex-1 rounded-2xl p-3 border ${
                serviceMode === 'drop_off'
                  ? 'border-primary bg-sky-50/60 dark:bg-sky-950/60'
                  : 'border-slate-100 bg-slate-50/50 dark:border-slate-800 dark:bg-slate-950/50'
              }`}
            >
              <View className="flex-row items-center justify-between">
                <Feather
                  name="package"
                  size={16}
                  color={themeColor(serviceMode === 'drop_off' ? '#01B5E5' : '#64748B')}
                />
                {serviceMode === 'drop_off' && (
                  <View className="h-4 w-4 items-center justify-center rounded-full bg-emerald-500">
                    <Feather name="check" size={10} color={themeColor('#FFFFFF')} />
                  </View>
                )}
              </View>
              <Text
                className={`mt-2 text-xs font-black ${
                  serviceMode === 'drop_off' ? 'text-primary' : 'text-slate-800 dark:text-slate-200'
                }`}
              >
                {t('Drop-off Service')}
              </Text>
              <Text className="text-[10px] text-slate-400 mt-0.5 leading-3 dark:text-slate-400">
                {t('Staff washes & folds')}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => setServiceMode('self_service')}
              className={`flex-1 rounded-2xl p-3 border ${
                serviceMode === 'self_service'
                  ? 'border-primary bg-sky-50/60 dark:bg-sky-950/60'
                  : 'border-slate-100 bg-slate-50/50 dark:border-slate-800 dark:bg-slate-950/50'
              }`}
            >
              <View className="flex-row items-center justify-between">
                <Feather
                  name="cpu"
                  size={16}
                  color={themeColor(serviceMode === 'self_service' ? '#01B5E5' : '#64748B')}
                />
                {serviceMode === 'self_service' && (
                  <View className="h-4 w-4 items-center justify-center rounded-full bg-emerald-500">
                    <Feather name="check" size={10} color={themeColor('#FFFFFF')} />
                  </View>
                )}
              </View>
              <Text
                className={`mt-2 text-xs font-black ${
                  serviceMode === 'self_service'
                    ? 'text-primary'
                    : 'text-slate-800 dark:text-slate-200'
                }`}
              >
                {t('Self-Service (DIY)')}
              </Text>
              <Text className="text-[10px] text-slate-400 mt-0.5 leading-3 dark:text-slate-400">
                {t('Customer operates bay')}
              </Text>
            </TouchableOpacity>
          </View>
          <DropOffPickupNote visible={visible} serviceMode={serviceMode} />
        </View>
      ),
    },
    {
      key: 'service',
      content: (
        <View
          className="rounded-[22px] bg-white p-4 border border-slate-100 mb-3 dark:bg-slate-900 dark:border-slate-800"
          style={themeStyle(shadows.card)}
        >
          <Text className="text-xs font-bold text-slate-700 mb-2.5 dark:text-slate-200">
            {t('Select Service')}
          </Text>
          <View className="flex-row flex-wrap justify-between gap-y-2">
            {availableServiceOptions.map((opt) => {
              const isSelected = serviceType === opt.value;
              return (
                <TouchableOpacity
                  key={opt.value}
                  activeOpacity={0.75}
                  onPress={() => setServiceType(opt.value)}
                  style={{ width: '48%' }}
                  className={`rounded-2xl border p-3 ${
                    isSelected
                      ? 'border-primary bg-sky-50/50 dark:bg-sky-950/50'
                      : 'border-slate-100 bg-slate-50/50 dark:border-slate-800 dark:bg-slate-950/50'
                  }`}
                >
                  <View className="flex-row items-start justify-between">
                    <View
                      className={`h-9 w-9 items-center justify-center rounded-xl ${isSelected ? 'bg-primary' : 'bg-white dark:bg-slate-900'}`}
                    >
                      <Feather
                        name={SERVICE_ICONS[opt.value]}
                        size={17}
                        color={themeColor(isSelected ? '#FFFFFF' : '#0284C7')}
                      />
                    </View>
                    {isSelected ? (
                      <View className="h-5 w-5 items-center justify-center rounded-full bg-emerald-500">
                        <Feather name="check" size={12} color={themeColor('#FFFFFF')} />
                      </View>
                    ) : null}
                  </View>
                  <Text
                    className={`mt-3 text-xs font-black ${isSelected ? 'text-primary-700 dark:text-primary-300' : 'text-slate-800 dark:text-slate-200'}`}
                    numberOfLines={2}
                  >
                    {opt.label}
                  </Text>
                  <View className="mt-1 flex-row items-baseline">
                    <Text className="text-xs font-black text-slate-900 dark:text-slate-100">
                      ₱{opt.price}
                    </Text>
                    <Text className="text-[10px] text-slate-400 font-medium ml-0.5 dark:text-slate-400">
                      /load
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      ),
    },
    {
      key: 'machine',
      content: (
        <IntakeMachineBaySelector
          machines={machines}
          serviceType={serviceType}
          assignedMachineId={assignedMachineId}
          onSelectMachine={setAssignedMachineId}
          isLoadingMachines={isLoadingMachines}
        />
      ),
    },
    {
      key: 'measurement',
      content: (
        <MeasuredLoadsFields measurement={measurement} disabled={isMutating} error={weightError} />
      ),
    },
    {
      key: 'supplies',
      content: (
        <IntakeSuppliesSelector
          isLoadingSupplies={isLoadingSupplies}
          selectedSupplies={selectedSupplies}
          selectedSuppliesCount={selectedSuppliesCount}
          suppliesTotal={suppliesTotal}
          categories={categories}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          filteredSupplies={filteredSupplies}
          onUpdateSupplyQty={updateSupplyQty}
        />
      ),
    },
    {
      key: 'payment',
      content: (
        <View
          className="rounded-[22px] bg-white p-4 border border-slate-100 mb-3 dark:bg-slate-900 dark:border-slate-800"
          style={themeStyle(shadows.card)}
        >
          <Text className="text-xs font-bold text-slate-700 mb-2.5 dark:text-slate-200">
            {t('Payment Details')}
          </Text>

          {/* Payment Status Segmented Pills */}
          <View className="flex-row gap-2 mb-3">
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => setPaymentStatus('paid')}
              className={`flex-1 flex-row items-center justify-center rounded-xl py-2 border ${
                paymentStatus === 'paid'
                  ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950'
                  : 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900'
              }`}
            >
              <Feather
                name="check-circle"
                size={13}
                color={themeColor(paymentStatus === 'paid' ? '#059669' : '#94A3B8')}
              />
              <Text
                className={`ml-1.5 text-xs font-bold ${
                  paymentStatus === 'paid'
                    ? 'text-emerald-800 dark:text-emerald-300'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {t('Paid Now')}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => setPaymentStatus('unpaid')}
              className={`flex-1 flex-row items-center justify-center rounded-xl py-2 border ${
                paymentStatus === 'unpaid'
                  ? 'border-amber-500 bg-amber-50 dark:bg-amber-950'
                  : 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900'
              }`}
            >
              <Feather
                name="clock"
                size={13}
                color={themeColor(paymentStatus === 'unpaid' ? '#D97706' : '#94A3B8')}
              />
              <Text
                className={`ml-1.5 text-xs font-bold ${
                  paymentStatus === 'unpaid'
                    ? 'text-amber-800 dark:text-amber-300'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {t('Pay on Pickup')}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Payment Method Selection: Cash vs GCash only */}
          <Text className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2 dark:text-slate-400">
            {t('Payment Channel')}
          </Text>
          <View className="flex-row gap-2">
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => setPaymentMethod('cash')}
              className={`flex-1 flex-row items-center justify-center rounded-xl py-2.5 border ${
                paymentMethod === 'cash'
                  ? 'border-primary bg-sky-50/50 dark:bg-sky-950/50'
                  : 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900'
              }`}
            >
              <Text
                className={`text-base font-black ${paymentMethod === 'cash' ? 'text-primary' : 'text-slate-500 dark:text-slate-400'}`}
              >
                ₱
              </Text>
              <Text
                className={`ml-1.5 text-xs font-bold ${
                  paymentMethod === 'cash' ? 'text-primary' : 'text-slate-700 dark:text-slate-200'
                }`}
              >
                Cash
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => setPaymentMethod('gcash')}
              className={`flex-1 flex-row items-center justify-center rounded-xl py-2.5 border ${
                paymentMethod === 'gcash'
                  ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-950/50'
                  : 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900'
              }`}
            >
              <Feather
                name="smartphone"
                size={14}
                color={themeColor(paymentMethod === 'gcash' ? '#2563EB' : '#64748B')}
              />
              <Text
                className={`ml-1.5 text-xs font-bold ${
                  paymentMethod === 'gcash'
                    ? 'text-blue-600 dark:text-blue-400'
                    : 'text-slate-700 dark:text-slate-200'
                }`}
              >
                GCash
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      ),
    },
    {
      key: 'notes',
      content: (
        <View
          className="rounded-[22px] bg-white p-4 border border-slate-100 mb-2 dark:bg-slate-900 dark:border-slate-800"
          style={themeStyle(shadows.card)}
        >
          <Text className="text-xs font-bold text-slate-700 mb-2 dark:text-slate-200">
            {t('Notes / Garment Care')}
          </Text>
          <TextInput
            keyboardAppearance={themeKeyboardAppearance()}
            value={specialNotes}
            onChangeText={setSpecialNotes}
            placeholder={t('e.g. Delicates, extra detergent requested, separate colors')}
            multiline
            numberOfLines={2}
            className="min-h-[46px] rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </View>
      ),
    },
  ];

  return (
    <BaseModal
      visible={visible}
      onClose={onClose}
      variant="page-sheet"

      onOpened={handleOpened}
      eyebrow={t('Counter Intake')}
      eyebrowColor="#01B5E5"
      title={t('New Walk-in Ticket')}
      footer={
        <View
          style={themeStyle([
            shadows.card,
            {
              backgroundColor: '#FFFFFF',
              borderTopWidth: 1,
              borderTopColor: '#E2E8F0',
              paddingHorizontal: 20,
              paddingTop: 12,
              paddingBottom: Math.max(insets.bottom, 16) + (Platform.OS === 'android' ? 14 : 8),
            },
          ])}
        >
          <OperationNotice />
          <View className="flex-row items-center justify-between mb-2.5">
            <View>
              <Text className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-400">
                {t('Total Amount')}
              </Text>
              <View className="flex-row items-baseline">
                <Text className="text-2xl font-black text-[#01B5E5]">
                  {validWeight ? `₱${estimatedTotal.toFixed(2)}` : '—'}
                </Text>
              </View>
              {suppliesTotal > 0 && (
                <Text className="text-[10px] font-semibold text-slate-400 dark:text-slate-400">
                  {t('Includes ₱')}
                  {suppliesTotal.toFixed(2)} {t('add-ons')}
                </Text>
              )}
            </View>
            <View className="items-end">
              <View className="flex-row items-center rounded-full bg-primary/10 px-2.5 py-0.5 border border-primary/20">
                <Feather name="check" size={11} color={themeColor('#01B5E5')} />
                <Text className="ml-1 text-xs font-black text-primary">
                  {validWeight
                    ? `${parsedWeight} kg · ${loadsCount} ${t('Load')}`
                    : t('Pending after weighing')}
                </Text>
              </View>
              <Text className="text-[10px] font-semibold text-slate-400 mt-0.5 dark:text-slate-400">
                {assignedMachineId
                  ? t('Preferred machine: {value1}', {
                      value1:
                        machines.find((m) => m.id === assignedMachineId)?.code || t('Selected'),
                    })
                  : t('Automatic machine assignment')}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            disabled={operationClosed || isMutating}
            onPress={() => {
              if (!customerName.trim() || !isValidPhoneNumber(customerPhone)) {
                listRef.current?.scrollToOffset({ offset: 0, animated: true });
              } else if (!validWeight) {
                listRef.current?.scrollToIndex({
                  index: sections.findIndex((section) => section.key === 'measurement'),
                  animated: true,
                });
              }
              submitWalkIn(onClose);
            }}
            activeOpacity={0.85}
            className="h-13 w-full flex-row items-center justify-center rounded-2xl bg-primary"
            style={themeStyle([
              {
                height: 52,
                backgroundColor: '#01B5E5',
                borderRadius: 16,
              },
              shadows.compact,
            ])}
          >
            {isMutating ? (
              <ActivityIndicator size="small" color={themeColor('#FFFFFF')} />
            ) : (
              <View className="flex-row items-center gap-2">
                <Feather name="plus-circle" size={17} color={themeColor('#FFFFFF')} />
                <Text className="text-base font-black text-white tracking-wide">
                  {t('Create Walk-in Booking')}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      }
    >
      <FlatList
        ref={listRef}
        onScrollToIndexFailed={({ index, averageItemLength }) => {
          listRef.current?.scrollToOffset({ offset: index * averageItemLength, animated: true });
        }}
        data={sections}
        keyExtractor={(section) => section.key}
        renderItem={({ item }) => item.content}
        initialNumToRender={3}
        maxToRenderPerBatch={1}
        updateCellsBatchingPeriod={60}
        windowSize={3}
        removeClippedSubviews={false}
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 16, paddingBottom: 24 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior="never"
        automaticallyAdjustContentInsets={false}
      />
    </BaseModal>
  );
});

export const WalkInIntakeModal = withLazyModal(WalkInIntakeModalContent);
