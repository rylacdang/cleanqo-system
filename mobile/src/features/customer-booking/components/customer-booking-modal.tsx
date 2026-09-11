import React, { useEffect } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Feather from '@expo/vector-icons/Feather';
import { shadows } from '@/constants/shadows';
import { Input } from '@/components/ui/input';
import { BookingServiceType } from '@/types/booking';
import { SERVICE_OPTIONS, WEIGHT_PRESETS } from '@/features/bookings/constants/bookings';
import { IntakeMachineBaySelector } from '@/features/bookings/components/intake-machine-bay-selector';
import { IntakeSuppliesSelector } from '@/features/bookings/components/intake-supplies-selector';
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

export const CustomerBookingModal = React.memo(function CustomerBookingModal({
  visible,
  initialServiceType,
  onClose,
  onSuccess,
}: CustomerBookingModalProps) {
  const {
    user,
    serviceType,
    setServiceType,
    serviceMode,
    setServiceMode,
    weight,
    setWeight,
    customerPhone,
    setCustomerPhone,
    paymentMethod,
    setPaymentMethod,
    specialNotes,
    setSpecialNotes,
    assignedMachineId,
    setAssignedMachineId,
    machines,
    isLoadingMachines,
    isLoadingSupplies,
    ensureInitialDataLoaded,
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
    submitBooking,
  } = useCustomerBooking({ initialServiceType });

  // Lazy load machines and supplies add-ons only when modal is open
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
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView className="flex-1 bg-[#F8FAFC]" edges={['top', 'bottom']}>
        <KeyboardAvoidingView
          className="flex-1"
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          {/* Modal Header */}
          <View className="px-5 pt-3 pb-3 bg-[#F8FAFC] border-b border-slate-100">
            <View className="items-center mb-2">
              <View className="h-1.5 w-12 rounded-full bg-slate-200" />
            </View>

            <View className="flex-row items-center justify-between">
              <View>
                <View className="flex-row items-center">
                  <View className="h-1.5 w-1.5 rounded-full bg-[#01B5E5] mr-1.5" />
                  <Text className="text-[10px] font-black uppercase tracking-[2px] text-[#01B5E5]">
                    Fast Booking
                  </Text>
                </View>
                <Text className="mt-0.5 text-xl font-black text-slate-900">
                  Book Laundry Service
                </Text>
              </View>
              <TouchableOpacity
                onPress={onClose}
                activeOpacity={0.7}
                className="h-10 w-10 items-center justify-center rounded-full bg-white border border-slate-200"
                style={[{ width: 40, height: 40, borderRadius: 20 }, shadows.compact]}
              >
                <Feather name="x" size={18} color="#475569" />
              </TouchableOpacity>
            </View>
          </View>

          {/* Scrollable Form Content */}
          <ScrollView
            className="flex-1"
            contentContainerStyle={{ padding: 16, paddingBottom: 24 }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* Customer Contact Card */}
            <View
              className="rounded-[22px] bg-white p-4 border border-slate-100 mb-3"
              style={shadows.card}
            >
              <View className="flex-row items-center justify-between mb-2.5">
                <Text className="text-xs font-bold text-slate-700">Customer Details</Text>
                <View className="flex-row items-center rounded-full bg-sky-50 px-2.5 py-0.5 border border-sky-100">
                  <Feather name="user" size={10} color="#0284C7" />
                  <Text className="ml-1 text-[11px] font-extrabold text-sky-700">
                    {user?.name || 'Customer'}
                  </Text>
                </View>
              </View>

              <Input
                label="Contact phone (Optional for pickup SMS)"
                iconName="phone"
                value={customerPhone}
                onChangeText={setCustomerPhone}
                placeholder="e.g. 09171234567"
                keyboardType="phone-pad"
              />
            </View>

            {/* Service Mode Segmented Control */}
            <View
              className="rounded-[22px] bg-white p-4 border border-slate-100 mb-3"
              style={shadows.card}
            >
              <Text className="text-xs font-bold text-slate-700 mb-2">Service Mode</Text>
              <View className="flex-row gap-2">
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => setServiceMode('drop_off')}
                  className={`flex-1 rounded-2xl p-3 border ${
                    serviceMode === 'drop_off'
                      ? 'border-[#01B5E5] bg-sky-50/60'
                      : 'border-slate-100 bg-slate-50/50'
                  }`}
                >
                  <View className="flex-row items-center justify-between">
                    <Feather
                      name="package"
                      size={16}
                      color={serviceMode === 'drop_off' ? '#01B5E5' : '#64748B'}
                    />
                    {serviceMode === 'drop_off' && (
                      <View className="h-4 w-4 items-center justify-center rounded-full bg-emerald-500">
                        <Feather name="check" size={10} color="#FFFFFF" />
                      </View>
                    )}
                  </View>
                  <Text
                    className={`mt-2 text-xs font-black ${
                      serviceMode === 'drop_off' ? 'text-[#0284C7]' : 'text-slate-800'
                    }`}
                  >
                    Drop-off Service
                  </Text>
                  <Text className="text-[10px] text-slate-400 mt-0.5 leading-3">
                    Staff washes & folds for you
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => setServiceMode('self_service')}
                  className={`flex-1 rounded-2xl p-3 border ${
                    serviceMode === 'self_service'
                      ? 'border-[#01B5E5] bg-sky-50/60'
                      : 'border-slate-100 bg-slate-50/50'
                  }`}
                >
                  <View className="flex-row items-center justify-between">
                    <Feather
                      name="cpu"
                      size={16}
                      color={serviceMode === 'self_service' ? '#01B5E5' : '#64748B'}
                    />
                    {serviceMode === 'self_service' && (
                      <View className="h-4 w-4 items-center justify-center rounded-full bg-emerald-500">
                        <Feather name="check" size={10} color="#FFFFFF" />
                      </View>
                    )}
                  </View>
                  <Text
                    className={`mt-2 text-xs font-black ${
                      serviceMode === 'self_service' ? 'text-[#0284C7]' : 'text-slate-800'
                    }`}
                  >
                    Self-Service
                  </Text>
                  <Text className="text-[10px] text-slate-400 mt-0.5 leading-3">
                    Use machines on-site
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Service Selection Card */}
            <View
              className="rounded-[22px] bg-white p-4 border border-slate-100 mb-3"
              style={shadows.card}
            >
              <Text className="text-xs font-bold text-slate-700 mb-2.5">Select Service</Text>
              <View className="flex-row flex-wrap justify-between gap-y-2">
                {SERVICE_OPTIONS.map((opt) => {
                  const isSelected = serviceType === opt.value;
                  return (
                    <TouchableOpacity
                      key={opt.value}
                      activeOpacity={0.75}
                      onPress={() => setServiceType(opt.value)}
                      style={{ width: '48%' }}
                      className={`rounded-2xl border p-3 ${
                        isSelected
                          ? 'border-[#01B5E5] bg-sky-50/50'
                          : 'border-slate-100 bg-slate-50/50'
                      }`}
                    >
                      <View className="flex-row items-start justify-between">
                        <View
                          className={`h-9 w-9 items-center justify-center rounded-xl ${
                            isSelected ? 'bg-[#01B5E5]' : 'bg-white'
                          }`}
                        >
                          <Feather
                            name={SERVICE_ICONS[opt.value]}
                            size={17}
                            color={isSelected ? '#FFFFFF' : '#0284C7'}
                          />
                        </View>
                        {isSelected ? (
                          <View className="h-5 w-5 items-center justify-center rounded-full bg-emerald-500">
                            <Feather name="check" size={12} color="#FFFFFF" />
                          </View>
                        ) : null}
                      </View>
                      <Text
                        className={`mt-3 text-xs font-black ${
                          isSelected ? 'text-cyan-800' : 'text-slate-800'
                        }`}
                        numberOfLines={2}
                      >
                        {opt.label}
                      </Text>
                      <View className="mt-1 flex-row items-baseline">
                        <Text className="text-xs font-black text-slate-900">₱{opt.price}</Text>
                        <Text className="text-[10px] text-slate-400 font-medium ml-0.5">/load</Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Machine allocation dropdown */}
            <IntakeMachineBaySelector
              machines={machines}
              assignedMachineId={assignedMachineId}
              onSelectMachine={setAssignedMachineId}
              isLoadingMachines={isLoadingMachines}
            />

            {/* Estimated Weight Presets */}
            <View
              className="rounded-[22px] bg-white p-4 border border-slate-100 mb-3"
              style={shadows.card}
            >
              <View className="flex-row items-center justify-between mb-2">
                <Text className="text-xs font-bold text-slate-700">Estimated Laundry Weight</Text>
                <View className="flex-row items-center rounded-full bg-slate-100 px-2 py-0.5">
                  <Text className="text-[10px] font-bold text-slate-500">Max 8.0 kg / load</Text>
                </View>
              </View>

              <View className="flex-row items-center rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
                <Feather name="anchor" size={15} color="#94A3B8" />
                <TextInput
                  value={weight}
                  onChangeText={(val) => {
                    const num = parseFloat(val);
                    if (!isNaN(num) && num > 8) {
                      setWeight('8');
                    } else {
                      setWeight(val);
                    }
                  }}
                  placeholder="8.0"
                  keyboardType="decimal-pad"
                  className="ml-2 flex-1 text-sm font-black text-slate-900"
                />
                <Text className="text-xs font-bold text-slate-400">kg</Text>
              </View>

              <View className="flex-row gap-2 mt-2.5">
                {WEIGHT_PRESETS.map((preset) => {
                  const isActive = weight === preset.toString();
                  return (
                    <TouchableOpacity
                      key={preset}
                      activeOpacity={0.75}
                      onPress={() => setWeight(preset.toString())}
                      className={`flex-1 items-center justify-center rounded-xl py-2 border ${
                        isActive ? 'border-[#01B5E5] bg-[#01B5E5]' : 'border-slate-200 bg-white'
                      }`}
                    >
                      <Text
                        className={`text-xs font-bold ${
                          isActive ? 'text-white' : 'text-slate-700'
                        }`}
                      >
                        {preset} kg
                      </Text>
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
              className="rounded-[22px] bg-white p-4 border border-slate-100 mb-3"
              style={shadows.card}
            >
              <Text className="text-xs font-bold text-slate-700 mb-2.5">Payment Method</Text>

              <View className="flex-row gap-2">
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={() => setPaymentMethod('cash')}
                  className={`flex-1 flex-row items-center justify-center rounded-xl py-2.5 border ${
                    paymentMethod === 'cash'
                      ? 'border-[#01B5E5] bg-sky-50/50'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <Text
                    className={`text-base font-black ${
                      paymentMethod === 'cash' ? 'text-[#01B5E5]' : 'text-slate-500'
                    }`}
                  >
                    ₱
                  </Text>
                  <Text
                    className={`ml-1.5 text-xs font-bold ${
                      paymentMethod === 'cash' ? 'text-[#01B5E5]' : 'text-slate-700'
                    }`}
                  >
                    Pay at Counter
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={() => setPaymentMethod('gcash')}
                  className={`flex-1 flex-row items-center justify-center rounded-xl py-2.5 border ${
                    paymentMethod === 'gcash'
                      ? 'border-blue-500 bg-blue-50/50'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <Feather
                    name="smartphone"
                    size={14}
                    color={paymentMethod === 'gcash' ? '#2563EB' : '#64748B'}
                  />
                  <Text
                    className={`ml-1.5 text-xs font-bold ${
                      paymentMethod === 'gcash' ? 'text-blue-600' : 'text-slate-700'
                    }`}
                  >
                    GCash
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Special Instructions / Garment Care */}
            <View
              className="rounded-[22px] bg-white p-4 border border-slate-100 mb-2"
              style={shadows.card}
            >
              <Text className="text-xs font-bold text-slate-700 mb-2">
                Special Care Instructions
              </Text>
              <TextInput
                value={specialNotes}
                onChangeText={setSpecialNotes}
                placeholder="e.g. Delicates in separate mesh, gentle spin, cold water"
                multiline
                numberOfLines={2}
                className="min-h-[46px] rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-900"
              />
            </View>
          </ScrollView>

          {/* Sticky Bottom Dock */}
          <View
            className="border-t border-slate-200/80 bg-white px-5 pt-3 pb-5"
            style={shadows.card}
          >
            <View className="flex-row items-center justify-between mb-2.5">
              <View>
                <Text className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                  Estimated Total
                </Text>
                <View className="flex-row items-baseline">
                  <Text className="text-2xl font-black text-[#01B5E5]">
                    ₱{estimatedTotal.toFixed(2)}
                  </Text>
                </View>
                {suppliesTotal > 0 && (
                  <Text className="text-[10px] font-semibold text-slate-400">
                    Includes ₱{suppliesTotal.toFixed(2)} supplies
                  </Text>
                )}
              </View>

              <View className="items-end">
                <View className="flex-row items-center rounded-full bg-[#01B5E5]/10 px-2.5 py-0.5 border border-[#01B5E5]/20">
                  <Feather name="check" size={11} color="#01B5E5" />
                  <Text className="ml-1 text-xs font-black text-[#01B5E5]">
                    {parsedWeight || 8} kg • 1 Load
                  </Text>
                </View>
                <Text className="text-[10px] font-semibold text-slate-400 mt-0.5">
                  {assignedMachineId
                    ? `Bay: ${machines.find((m) => m.id === assignedMachineId)?.code || 'Assigned'} • ${serviceMode === 'drop_off' ? 'Reserved' : 'Ready'}`
                    : serviceMode === 'drop_off'
                      ? 'Drop-off ready'
                      : 'Self-service bay'}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              disabled={isMutating}
              onPress={() => submitBooking(handleSuccessfulSubmit)}
              activeOpacity={0.85}
              className="h-13 w-full flex-row items-center justify-center rounded-2xl bg-[#01B5E5]"
              style={[
                {
                  height: 52,
                  backgroundColor: '#01B5E5',
                  borderRadius: 16,
                },
                shadows.compact,
              ]}
            >
              {isMutating ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <View className="flex-row items-center gap-2">
                  <Feather name="calendar" size={17} color="#FFFFFF" />
                  <Text className="text-base font-black text-white tracking-wide">
                    Confirm Laundry Booking
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
});
