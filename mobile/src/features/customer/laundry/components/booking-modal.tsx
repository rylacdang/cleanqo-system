import { themeKeyboardAppearance, themeStyle, themeColor, useTheme } from '@/theme';
import { OperationNotice } from '@/features/shared/booking/components/operation-notice';
import { useOperationStore } from '@/store/use-operation-store';
import { useTranslation } from '@/localization';
import { phoneNumberInput } from '@/utils/phone';
import React, { useEffect } from 'react';
import { ActivityIndicator, Platform, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Feather from '@expo/vector-icons/Feather';
import { BaseModal } from '@/components/ui/modal';
import { withLazyModal } from '@/components/ui/lazy-modal';
import { shadows } from '@/constants/shadows';
import { Input } from '@/components/ui/input';
import { BookingServiceType } from '@/types/booking';
import { IntakeSuppliesSelector } from '@/features/shared/booking';
import { DropOffPickupNote } from '@/features/shared/booking/components/drop-off-pickup-note';
import { useCustomerBooking } from '../hooks/use-customer-booking';

const SERVICE_ICONS: Record<BookingServiceType, keyof typeof Feather.glyphMap> = {
  wash_and_dry_and_fold: 'layers',
  wash_and_dry: 'refresh-cw',
  wash: 'droplet',
  dry: 'wind',
};

export interface CustomerBookingModalProps {
  visible: boolean;
  initialServiceType?: BookingServiceType;
  onClose: () => void;
  onSuccess?: () => void;
}

const CustomerBookingModalContent = React.memo(function CustomerBookingModal({
  visible,
  initialServiceType,
  onClose,
  onSuccess,
}: CustomerBookingModalProps) {
  useTheme();
  const { t } = useTranslation();
  const operationClosed = useOperationStore((state) => state.status?.is_open !== true);
  const insets = useSafeAreaInsets();
  const {
    user,
    serviceType,
    setServiceType,
    serviceMode,
    setServiceMode,
    availableServiceOptions,
    customerPhone,
    customerPhoneError,
    validateCustomerPhone,
    setCustomerPhone,
    isDefaultPhone,
    isSavingPhone,
    saveDefaultPhone,
    paymentMethod,
    setPaymentMethod,
    specialNotes,
    setSpecialNotes,
    isLoadingSupplies,
    ensureInitialDataLoaded,
    selectedSupplies,
    selectedSuppliesCount,
    suppliesTotal,
    selectedService,
    categories,
    selectedCategory,
    setSelectedCategory,
    filteredSupplies,
    updateSupplyQty,
    isMutating,
    submitBooking,
  } = useCustomerBooking({ initialServiceType, visible });

  // Load optional add-ons in the background without delaying the form.
  useEffect(() => {
    if (visible) {
      ensureInitialDataLoaded();
    }
  }, [visible, ensureInitialDataLoaded]);

  const handleSuccessfulSubmit = () => {
    onClose();
    if (onSuccess) {
      onSuccess();
    }
  };

  return (
    <BaseModal
      visible={visible}
      onClose={onClose}
      variant="page-sheet"

      eyebrow={t('Fast Booking')}
      eyebrowColor="#01B5E5"
      title={t('Book Laundry Service')}
      scrollable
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
          <View className="mb-3">
            <Text className="text-xs font-bold text-slate-500 dark:text-slate-400">
              {t('Price per load')}
            </Text>
            <Text className="text-2xl font-black text-[#01B5E5]">
              ₱{selectedService.price.toFixed(2)}
            </Text>
            <Text className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {t('Staff will confirm the total after weighing.')}
            </Text>
            {suppliesTotal > 0 && (
              <Text className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {t('Requested add-ons')}: ₱{suppliesTotal.toFixed(2)}
              </Text>
            )}
          </View>

          <TouchableOpacity
            disabled={operationClosed || isMutating || isSavingPhone}
            onPress={() => submitBooking(handleSuccessfulSubmit)}
            activeOpacity={0.85}
            className="h-13 w-full flex-row items-center justify-center rounded-2xl bg-[#01B5E5]"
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
                <Feather name="calendar" size={17} color={themeColor('#FFFFFF')} />
                <Text className="text-base font-black text-white tracking-wide">
                  {t('Confirm Laundry Booking')}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      }
    >
      {/* Customer Contact Card */}
      <View
        className="rounded-[22px] bg-white p-4 border border-slate-100 mb-3 dark:bg-slate-900 dark:border-slate-800"
        style={themeStyle(shadows.card)}
      >
        <View className="flex-row items-center justify-between mb-2.5">
          <Text className="text-xs font-bold text-slate-700 dark:text-slate-200">
            {t('Customer Details')}
          </Text>
          <View className="flex-row items-center rounded-full bg-sky-50 px-2.5 py-0.5 border border-sky-100 dark:bg-sky-950 dark:border-sky-800">
            <Feather name="user" size={10} color={themeColor('#0284C7')} />
            <Text className="ml-1 text-[11px] font-extrabold text-sky-700 dark:text-sky-400">
              {user?.name || t('Customer')}
            </Text>
          </View>
        </View>

        <Input
          label={
            serviceMode === 'self_service'
              ? t('Contact phone (Optional)')
              : t('Contact phone (Optional for pickup SMS)')
          }
          iconName="phone"
          value={customerPhone}
          error={customerPhoneError}
          onBlur={validateCustomerPhone}
          onChangeText={(value) => setCustomerPhone(phoneNumberInput(value))}
          placeholder={t('09XXXXXXXXX (11 digits)')}
          maxLength={11}
          keyboardType="phone-pad"
          editable={!isSavingPhone && !isMutating}
        />
        <View className="-mt-2 flex-row justify-end">
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={t(isDefaultPhone ? 'Default number' : 'Use as default')}
            accessibilityState={{
              disabled: !customerPhone.trim() || isDefaultPhone || isSavingPhone || isMutating,
              busy: isSavingPhone,
            }}
            disabled={!customerPhone.trim() || isDefaultPhone || isSavingPhone || isMutating}
            onPress={saveDefaultPhone}
            activeOpacity={0.7}
            className="min-h-9 flex-row items-center gap-1.5 rounded-lg px-2 py-2"
            style={{ opacity: !customerPhone.trim() || isMutating ? 0.45 : 1 }}
          >
            {isSavingPhone ? (
              <ActivityIndicator size="small" color={themeColor('#01B5E5')} />
            ) : (
              <Feather
                name={isDefaultPhone ? 'check-circle' : 'bookmark'}
                size={14}
                color={themeColor(isDefaultPhone ? '#64748B' : '#01B5E5')}
              />
            )}
            <Text
              className={`text-xs font-semibold ${isDefaultPhone ? 'text-slate-500 dark:text-slate-400' : 'text-primary'}`}
            >
              {t(
                isSavingPhone
                  ? 'Saving number…'
                  : isDefaultPhone
                    ? 'Default number'
                    : 'Use as default',
              )}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Service Mode Segmented Control */}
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
                ? 'border-[#01B5E5] bg-sky-50/60 dark:bg-sky-950/60'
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
                serviceMode === 'drop_off'
                  ? 'text-[#0284C7] dark:text-[#38BDF8]'
                  : 'text-slate-800 dark:text-slate-200'
              }`}
            >
              {t('Drop-off Service')}
            </Text>
            <Text className="text-[10px] text-slate-400 mt-0.5 leading-3 dark:text-slate-400">
              {t('Staff washes & folds for you')}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setServiceMode('self_service')}
            className={`flex-1 rounded-2xl p-3 border ${
              serviceMode === 'self_service'
                ? 'border-[#01B5E5] bg-sky-50/60 dark:bg-sky-950/60'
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
                  ? 'text-[#0284C7] dark:text-[#38BDF8]'
                  : 'text-slate-800 dark:text-slate-200'
              }`}
            >
              {t('Self-Service')}
            </Text>
            <Text className="text-[10px] text-slate-400 mt-0.5 leading-3 dark:text-slate-400">
              {t('Use machines on-site')}
            </Text>
          </TouchableOpacity>
        </View>
        <DropOffPickupNote visible={visible} serviceMode={serviceMode} />
      </View>

      {/* Service Selection Card */}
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
                    ? 'border-[#01B5E5] bg-sky-50/50 dark:bg-sky-950/50'
                    : 'border-slate-100 bg-slate-50/50 dark:border-slate-800 dark:bg-slate-950/50'
                }`}
              >
                <View className="flex-row items-start justify-between">
                  <View
                    className={`h-9 w-9 items-center justify-center rounded-xl ${
                      isSelected ? 'bg-[#01B5E5]' : 'bg-white dark:bg-slate-900'
                    }`}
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
                  className={`mt-3 text-xs font-black ${
                    isSelected
                      ? 'text-cyan-800 dark:text-cyan-300'
                      : 'text-slate-800 dark:text-slate-200'
                  }`}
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

      {/* Detergents & Add-ons Section */}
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

      {/* Payment Channel Preference */}
      <View
        className="rounded-[22px] bg-white p-4 border border-slate-100 mb-3 dark:bg-slate-900 dark:border-slate-800"
        style={themeStyle(shadows.card)}
      >
        <Text className="text-xs font-bold text-slate-700 mb-2.5 dark:text-slate-200">
          {t('Payment Method')}
        </Text>

        <View className="flex-row gap-2">
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => setPaymentMethod('cash')}
            className={`flex-1 flex-row items-center justify-center rounded-xl py-2.5 border ${
              paymentMethod === 'cash'
                ? 'border-[#01B5E5] bg-sky-50/50 dark:bg-sky-950/50'
                : 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900'
            }`}
          >
            <Text
              className={`text-base font-black ${
                paymentMethod === 'cash' ? 'text-[#01B5E5]' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              ₱
            </Text>
            <Text
              className={`ml-1.5 text-xs font-bold ${
                paymentMethod === 'cash' ? 'text-[#01B5E5]' : 'text-slate-700 dark:text-slate-200'
              }`}
            >
              {t('Pay at Counter')}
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

      {/* Special Instructions / Garment Care */}
      <View
        className="rounded-[22px] bg-white p-4 border border-slate-100 mb-2 dark:bg-slate-900 dark:border-slate-800"
        style={themeStyle(shadows.card)}
      >
        <Text className="text-xs font-bold text-slate-700 mb-2 dark:text-slate-200">
          {t('Special Care Instructions')}
        </Text>
        <TextInput
          keyboardAppearance={themeKeyboardAppearance()}
          value={specialNotes}
          onChangeText={setSpecialNotes}
          placeholder={t('e.g. Delicates in separate mesh, gentle spin, cold water')}
          multiline
          numberOfLines={2}
          className="min-h-[46px] rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
        />
      </View>
    </BaseModal>
  );
});

export const CustomerBookingModal = withLazyModal(CustomerBookingModalContent);
