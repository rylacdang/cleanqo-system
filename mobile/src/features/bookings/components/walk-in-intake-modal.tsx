import React, { useEffect, useRef } from 'react';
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
import { Feather } from '@expo/vector-icons';
import { shadows } from '@/constants/shadows';
import { Input } from '@/components/ui/input';
import { BookingServiceType } from '@/types/booking';
import { SERVICE_OPTIONS, WEIGHT_PRESETS } from '../constants/bookings';
import { useWalkInIntake } from '../hooks/use-walk-in-intake';
import { IntakeMachineBaySelector } from './intake-machine-bay-selector';
import { IntakeSuppliesSelector } from './intake-supplies-selector';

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

export const WalkInIntakeModal = React.memo(function WalkInIntakeModal({
  visible,
  onClose,
}: WalkInIntakeModalProps) {
  const {
    customerName,
    setCustomerName,
    customerPhone,
    setCustomerPhone,
    weight,
    setWeight,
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

  // Only machine bay should lazy-load — form itself shows instantly.
  // Defer fetch until after slide animation so "+" feels immediate, no whole-modal spinner.
  useEffect(() => {
    if (!visible) return;

    const timer = setTimeout(() => {
      if (machines.length === 0) {
        ensureInitialLoad();
        lastRefreshRef.current = Date.now();
        return;
      }

      const now = Date.now();
      if (now - lastRefreshRef.current < 2500) return;
      lastRefreshRef.current = now;

      refreshMachines({ silent: true });
    }, 60);

    return () => clearTimeout(timer);
  }, [visible, machines.length, ensureInitialLoad, refreshMachines]);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView className="flex-1 bg-[#F8FAFC]" edges={['top', 'bottom']}>
        <KeyboardAvoidingView
          className="flex-1"
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          {/* Modal Sheet Header */}
          <View className="px-5 pt-3 pb-2.5 bg-[#F8FAFC] border-b border-slate-100">
            <View className="items-center mb-2">
              <View className="h-1.5 w-12 rounded-full bg-slate-200" />
            </View>

            <View className="flex-row items-center justify-between">
              <View>
                <View className="flex-row items-center">
                  <View className="h-1.5 w-1.5 rounded-full bg-primary mr-1.5" />
                  <Text className="text-[10px] font-black uppercase tracking-[2px] text-primary">
                    Counter Intake
                  </Text>
                </View>
                <Text className="mt-0.5 text-xl font-black text-slate-900">New Walk-in Ticket</Text>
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

          {/* Scrollable Form Content — form shows instantly, only machine bay loader spins */}
          <ScrollView
            className="flex-1"
            contentContainerStyle={{ padding: 16, paddingBottom: 24 }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* Customer information card */}
            <View
              className="rounded-[22px] bg-white p-4 border border-slate-100 mb-3"
              style={shadows.card}
            >
              <Text className="text-xs font-bold text-slate-700 mb-2.5">Customer Information</Text>
              <Input
                label="Customer full name"
                iconName="user"
                value={customerName}
                onChangeText={setCustomerName}
                placeholder="e.g. Maria Santos"
                autoCapitalize="words"
              />
              <View className="mt-2.5">
                <Input
                  label="Contact phone (Optional)"
                  iconName="phone"
                  value={customerPhone}
                  onChangeText={setCustomerPhone}
                  placeholder="e.g. 09171234567"
                  keyboardType="phone-pad"
                />
              </View>
            </View>

            {/* Service selection card */}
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
                          ? 'border-primary bg-sky-50/50'
                          : 'border-slate-100 bg-slate-50/50'
                      }`}
                    >
                      <View className="flex-row items-start justify-between">
                        <View
                          className={`h-9 w-9 items-center justify-center rounded-xl ${isSelected ? 'bg-primary' : 'bg-white'}`}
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
                        className={`mt-3 text-xs font-black ${isSelected ? 'text-primary-700' : 'text-slate-800'}`}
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

            {/* Machine allocation dropdown card (isolated component for instant 60fps opening) */}
            <IntakeMachineBaySelector
              machines={machines}
              assignedMachineId={assignedMachineId}
              onSelectMachine={setAssignedMachineId}
              isLoadingMachines={isLoadingMachines}
            />

            {/* Weight and machine capacity card */}
            <View
              className="rounded-[22px] bg-white p-4 border border-slate-100 mb-3"
              style={shadows.card}
            >
              <View className="flex-row items-center justify-between mb-2">
                <Text className="text-xs font-bold text-slate-700">Laundry Weight (kg)</Text>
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

              {/* Weight Quick Select Presets (Up to 8kg) */}
              <View className="flex-row gap-2 mt-2.5">
                {WEIGHT_PRESETS.map((preset) => {
                  const isActive = weight === preset.toString();
                  return (
                    <TouchableOpacity
                      key={preset}
                      activeOpacity={0.75}
                      onPress={() => setWeight(preset.toString())}
                      className={`flex-1 items-center justify-center rounded-xl py-2 border ${
                        isActive ? 'border-primary bg-primary' : 'border-slate-200 bg-white'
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

            {/* Detergents & Add-on Supplies memoized selector */}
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

            {/* Payment setup card */}
            <View
              className="rounded-[22px] bg-white p-4 border border-slate-100 mb-3"
              style={shadows.card}
            >
              <Text className="text-xs font-bold text-slate-700 mb-2.5">Payment Details</Text>

              {/* Payment Status Segmented Pills */}
              <View className="flex-row gap-2 mb-3">
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={() => setPaymentStatus('paid')}
                  className={`flex-1 flex-row items-center justify-center rounded-xl py-2 border ${
                    paymentStatus === 'paid'
                      ? 'border-emerald-500 bg-emerald-50'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <Feather
                    name="check-circle"
                    size={13}
                    color={paymentStatus === 'paid' ? '#059669' : '#94A3B8'}
                  />
                  <Text
                    className={`ml-1.5 text-xs font-bold ${
                      paymentStatus === 'paid' ? 'text-emerald-800' : 'text-slate-600'
                    }`}
                  >
                    Paid Now
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={() => setPaymentStatus('unpaid')}
                  className={`flex-1 flex-row items-center justify-center rounded-xl py-2 border ${
                    paymentStatus === 'unpaid'
                      ? 'border-amber-500 bg-amber-50'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <Feather
                    name="clock"
                    size={13}
                    color={paymentStatus === 'unpaid' ? '#D97706' : '#94A3B8'}
                  />
                  <Text
                    className={`ml-1.5 text-xs font-bold ${
                      paymentStatus === 'unpaid' ? 'text-amber-800' : 'text-slate-600'
                    }`}
                  >
                    Pay on Pickup
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Payment Method Selection: Cash vs GCash only */}
              <Text className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                Payment Channel
              </Text>
              <View className="flex-row gap-2">
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={() => setPaymentMethod('cash')}
                  className={`flex-1 flex-row items-center justify-center rounded-xl py-2.5 border ${
                    paymentMethod === 'cash'
                      ? 'border-primary bg-sky-50/50'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <Text
                    className={`text-base font-black ${paymentMethod === 'cash' ? 'text-primary' : 'text-slate-500'}`}
                  >
                    ₱
                  </Text>
                  <Text
                    className={`ml-1.5 text-xs font-bold ${
                      paymentMethod === 'cash' ? 'text-primary' : 'text-slate-700'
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

            {/* Special notes card */}
            <View
              className="rounded-[22px] bg-white p-4 border border-slate-100 mb-2"
              style={shadows.card}
            >
              <Text className="text-xs font-bold text-slate-700 mb-2">Notes / Garment Care</Text>
              <TextInput
                value={specialNotes}
                onChangeText={setSpecialNotes}
                placeholder="e.g. Delicates, extra detergent requested, separate colors"
                multiline
                numberOfLines={2}
                className="min-h-[46px] rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-900"
              />
            </View>
          </ScrollView>

          {/* Sticky Bottom Dock (Always visible, never cut off) */}
          <View
            className="border-t border-slate-200/80 bg-white px-5 pt-3 pb-5"
            style={shadows.card}
          >
            <View className="flex-row items-center justify-between mb-2.5">
              <View>
                <Text className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                  Total Amount
                </Text>
                <View className="flex-row items-baseline">
                  <Text className="text-2xl font-black text-[#01B5E5]">
                    ₱{estimatedTotal.toFixed(2)}
                  </Text>
                </View>
                {suppliesTotal > 0 && (
                  <Text className="text-[10px] font-semibold text-slate-400">
                    Includes ₱{suppliesTotal.toFixed(2)} add-ons
                  </Text>
                )}
              </View>
              <View className="items-end">
                <View className="flex-row items-center rounded-full bg-primary/10 px-2.5 py-0.5 border border-primary/20">
                  <Feather name="check" size={11} color="#01B5E5" />
                  <Text className="ml-1 text-xs font-black text-primary">
                    {parsedWeight || 8} kg • 1 Load
                  </Text>
                </View>
                <Text className="text-[10px] font-semibold text-slate-400 mt-0.5">
                  {assignedMachineId
                    ? `Bay: ${machines.find((m) => m.id === assignedMachineId)?.code || 'Assigned'} • Station reserved`
                    : 'Auto-assigned to your station'}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              disabled={isMutating}
              onPress={() => submitWalkIn(onClose)}
              activeOpacity={0.85}
              className="h-13 w-full flex-row items-center justify-center rounded-2xl bg-primary"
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
                  <Feather name="plus-circle" size={17} color="#FFFFFF" />
                  <Text className="text-base font-black text-white tracking-wide">
                    Create Walk-in Booking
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
