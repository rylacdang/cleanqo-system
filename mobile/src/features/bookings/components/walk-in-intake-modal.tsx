import React, { useMemo, useState } from 'react';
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
import { Input } from '@/components/ui/input';
import { BookingServiceType } from '@/types/booking';
import { SERVICE_OPTIONS, WEIGHT_PRESETS } from '../constants/bookings';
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

  const [isMachineDropdownOpen, setIsMachineDropdownOpen] = useState(false);
  const [isSuppliesExpanded, setIsSuppliesExpanded] = useState(false);

  const selectedMachine = useMemo(
    () => machines.find((m) => m.id === assignedMachineId) || null,
    [machines, assignedMachineId],
  );

  const availableMachineCount = useMemo(
    () => machines.filter((machine) => machine.status === 'available').length,
    [machines],
  );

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
                className="h-10 w-10 items-center justify-center rounded-full bg-white border border-slate-200 shadow-xs"
                style={{ width: 40, height: 40, borderRadius: 20 }}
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
            {/* Customer information card */}
            <View className="rounded-[22px] bg-white p-4 border border-slate-100 shadow-xs mb-3">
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
            <View className="rounded-[22px] bg-white p-4 border border-slate-100 shadow-xs mb-3">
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

            {/* Machine allocation dropdown card */}
            <View className="rounded-[22px] bg-white p-4 border border-slate-100 shadow-xs mb-3">
              <View className="flex-row items-center justify-between mb-2.5">
                <View className="flex-row items-center">
                  <Text className="text-xs font-bold text-slate-700">Assign Machine Bay</Text>
                  <Text className="text-[10px] text-slate-400 font-medium ml-1.5">(Optional)</Text>
                </View>
                {isLoadingMachines ? (
                  <ActivityIndicator size="small" color="#01B5E5" />
                ) : (
                  <View className="flex-row items-center rounded-full bg-emerald-50 px-2.5 py-0.5 border border-emerald-200">
                    <View className="h-1.5 w-1.5 rounded-full bg-emerald-500 mr-1.5" />
                    <Text className="text-[10px] font-black text-emerald-700">
                      {availableMachineCount} Available
                    </Text>
                  </View>
                )}
              </View>

              {/* Dropdown Trigger Box */}
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => setIsMachineDropdownOpen((prev) => !prev)}
                className={`rounded-2xl border p-3 transition-all ${
                  isMachineDropdownOpen
                    ? 'border-primary bg-sky-50/50'
                    : selectedMachine
                      ? 'border-sky-300 bg-sky-50/30'
                      : 'border-slate-200 bg-slate-50/60'
                }`}
              >
                <View className="flex-row items-center justify-between">
                  <View className="flex-row items-center flex-1 pr-2">
                    <View
                      className={`h-10 w-10 items-center justify-center rounded-xl ${
                        selectedMachine ? 'bg-primary' : 'bg-white border border-slate-200'
                      }`}
                    >
                      <Feather
                        name={selectedMachine ? 'disc' : 'inbox'}
                        size={17}
                        color={selectedMachine ? '#FFFFFF' : '#64748B'}
                      />
                    </View>
                    <View className="ml-3 flex-1">
                      <Text className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                        {selectedMachine ? 'Auto-selected Bay' : 'Bay Allocation'}
                      </Text>
                      <Text className="text-xs font-black text-slate-900 mt-0.5" numberOfLines={1}>
                        {selectedMachine
                          ? `${selectedMachine.code} • ${selectedMachine.name}`
                          : 'Queue / Assign Later'}
                      </Text>
                    </View>
                  </View>

                  <View className="flex-row items-center gap-2">
                    {selectedMachine ? (
                      <View className="rounded-full bg-emerald-50 px-2 py-0.5 border border-emerald-200">
                        <Text className="text-[10px] font-black text-emerald-700">Bay Secured</Text>
                      </View>
                    ) : (
                      <View className="rounded-full bg-slate-200/80 px-2 py-0.5">
                        <Text className="text-[10px] font-bold text-slate-600">Queued</Text>
                      </View>
                    )}
                    <View className="h-7 w-7 items-center justify-center rounded-full bg-white border border-slate-200 shadow-2xs">
                      <Feather
                        name={isMachineDropdownOpen ? 'chevron-up' : 'chevron-down'}
                        size={14}
                        color="#475569"
                      />
                    </View>
                  </View>
                </View>
              </TouchableOpacity>

              {/* Expandable Dropdown Menu */}
              {isMachineDropdownOpen && (
                <View className="mt-2.5 rounded-2xl border border-slate-200/80 bg-white p-2 shadow-sm">
                  {/* Option: Queue / Assign Later */}
                  <TouchableOpacity
                    activeOpacity={0.75}
                    onPress={() => {
                      setAssignedMachineId(null);
                      setIsMachineDropdownOpen(false);
                    }}
                    className={`flex-row items-center justify-between rounded-xl p-3 ${
                      assignedMachineId === null
                        ? 'bg-sky-50/80 border border-primary/40'
                        : 'bg-transparent'
                    }`}
                  >
                    <View className="flex-row items-center flex-1 mr-2">
                      <View className="h-8 w-8 items-center justify-center rounded-lg bg-slate-100 mr-2.5">
                        <Feather name="inbox" size={15} color="#64748B" />
                      </View>
                      <View className="flex-1">
                        <Text className="text-xs font-black text-slate-800">
                          Queue / Assign Later
                        </Text>
                        <Text className="text-[10px] text-slate-400 font-medium mt-0.5">
                          Wait for free machine bay on laundry floor
                        </Text>
                      </View>
                    </View>
                    {assignedMachineId === null && (
                      <View className="h-5 w-5 items-center justify-center rounded-full bg-primary">
                        <Feather name="check" size={12} color="#FFFFFF" />
                      </View>
                    )}
                  </TouchableOpacity>

                  <View className="h-px bg-slate-100 my-1.5 mx-2" />

                  <View className="px-2 py-1 flex-row items-center justify-between">
                    <Text className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                      Floor Machine Bays
                    </Text>
                    <Text className="text-[10px] font-semibold text-slate-400">
                      Tap bay to assign
                    </Text>
                  </View>

                  {/* Machines List */}
                  {machines.length === 0 ? (
                    <View className="py-4 items-center">
                      <Text className="text-xs font-medium text-slate-400">
                        {isLoadingMachines
                          ? 'Loading machine bays…'
                          : 'No machine bays registered.'}
                      </Text>
                    </View>
                  ) : (
                    machines.map((m) => {
                      const isSelected = assignedMachineId === m.id;
                      const isAvailable = m.status === 'available';

                      return (
                        <TouchableOpacity
                          key={m.id}
                          activeOpacity={isAvailable ? 0.75 : 1}
                          disabled={!isAvailable}
                          onPress={() => {
                            setAssignedMachineId(m.id);
                            setIsMachineDropdownOpen(false);
                          }}
                          className={`flex-row items-center justify-between rounded-xl p-2.5 my-0.5 ${
                            isSelected
                              ? 'bg-sky-50 border border-primary/30'
                              : !isAvailable
                                ? 'opacity-40 bg-slate-50/50'
                                : 'bg-white'
                          }`}
                        >
                          <View className="flex-row items-center flex-1 mr-2">
                            <View
                              className={`h-8 w-8 items-center justify-center rounded-lg mr-2.5 ${
                                isSelected
                                  ? 'bg-primary'
                                  : isAvailable
                                    ? 'bg-sky-50'
                                    : 'bg-slate-100'
                              }`}
                            >
                              <Feather
                                name="disc"
                                size={14}
                                color={isSelected ? '#FFFFFF' : isAvailable ? '#0284C7' : '#94A3B8'}
                              />
                            </View>
                            <View className="flex-1">
                              <View className="flex-row items-center">
                                <Text className="text-xs font-black text-slate-900">{m.code}</Text>
                                <Text className="ml-1.5 text-[11px] font-semibold text-slate-500">
                                  • {m.name}
                                </Text>
                              </View>
                              <Text className="text-[10px] font-medium text-slate-400 mt-0.5">
                                Capacity: {m.capacity_kg ? `${m.capacity_kg} kg` : '8.0 kg'}
                              </Text>
                            </View>
                          </View>

                          <View className="flex-row items-center gap-2">
                            <View
                              className={`rounded-full px-2 py-0.5 ${
                                isAvailable
                                  ? 'bg-emerald-50 border border-emerald-200'
                                  : 'bg-slate-100'
                              }`}
                            >
                              <Text
                                className={`text-[9px] font-extrabold ${
                                  isAvailable ? 'text-emerald-700' : 'text-slate-500'
                                }`}
                              >
                                {isAvailable ? 'Available' : m.status_label || m.status}
                              </Text>
                            </View>
                            {isSelected ? (
                              <View className="h-5 w-5 items-center justify-center rounded-full bg-primary">
                                <Feather name="check" size={12} color="#FFFFFF" />
                              </View>
                            ) : null}
                          </View>
                        </TouchableOpacity>
                      );
                    })
                  )}
                </View>
              )}
            </View>

            {/* Weight and machine capacity card */}
            <View className="rounded-[22px] bg-white p-4 border border-slate-100 shadow-xs mb-3">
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

            {/* Detergents & Add-on Supplies card */}
            <View className="rounded-[22px] bg-white p-4 border border-slate-100 shadow-xs mb-3">
              {/* Header / Drawer Toggle */}
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => setIsSuppliesExpanded((prev) => !prev)}
                className="flex-row items-center justify-between"
              >
                <View className="flex-row items-center flex-1 pr-2">
                  <View className="h-8 w-8 items-center justify-center rounded-xl bg-sky-50 border border-sky-100 mr-2.5">
                    <Feather name="shopping-bag" size={15} color="#01B5E5" />
                  </View>
                  <View className="flex-1">
                    <View className="flex-row items-center">
                      <Text className="text-xs font-bold text-slate-700">
                        Detergents & Supplies
                      </Text>
                      {selectedSuppliesCount > 0 ? (
                        <View className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5">
                          <Text className="text-[10px] font-black text-emerald-800">
                            {selectedSuppliesCount} added (+₱{suppliesTotal.toFixed(2)})
                          </Text>
                        </View>
                      ) : (
                        <Text className="text-[10px] text-slate-400 font-medium ml-1.5">
                          (Optional)
                        </Text>
                      )}
                    </View>
                    <Text className="text-[11px] text-slate-400 mt-0.5">
                      {selectedSuppliesCount > 0
                        ? `${selectedSuppliesCount} retail item${selectedSuppliesCount > 1 ? 's' : ''} added to bill`
                        : 'Single-serve scoops, sachets & softeners'}
                    </Text>
                  </View>
                </View>

                <View className="h-7 w-7 items-center justify-center rounded-full bg-slate-50 border border-slate-200">
                  <Feather
                    name={isSuppliesExpanded ? 'chevron-up' : 'chevron-down'}
                    size={14}
                    color="#475569"
                  />
                </View>
              </TouchableOpacity>

              {/* Expanded Content */}
              {isSuppliesExpanded && (
                <View className="mt-3.5 border-t border-slate-100 pt-3">
                  {/* Category Filter Pills */}
                  {categories.length > 1 && (
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      className="mb-3"
                      contentContainerStyle={{ gap: 6 }}
                    >
                      {categories.map((cat) => {
                        const isCatSelected = selectedCategory === cat.key;
                        return (
                          <TouchableOpacity
                            key={cat.key}
                            activeOpacity={0.75}
                            onPress={() => setSelectedCategory(cat.key)}
                            className={`rounded-full px-3 py-1 border ${
                              isCatSelected
                                ? 'bg-primary border-primary'
                                : 'bg-slate-50 border-slate-200'
                            }`}
                          >
                            <Text
                              className={`text-[11px] font-bold ${
                                isCatSelected ? 'text-white' : 'text-slate-600'
                              }`}
                            >
                              {cat.label}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </ScrollView>
                  )}

                  {/* Supplies List */}
                  {isLoadingSupplies ? (
                    <View className="py-4 items-center">
                      <ActivityIndicator size="small" color="#01B5E5" />
                      <Text className="text-xs text-slate-400 mt-2">Loading inventory...</Text>
                    </View>
                  ) : filteredSupplies.length === 0 ? (
                    <View className="py-4 items-center">
                      <Text className="text-xs text-slate-400">No supplies in this category.</Text>
                    </View>
                  ) : (
                    <View className="gap-2">
                      {filteredSupplies.map((item) => {
                        const currentQty = selectedSupplies[item.id] || 0;
                        const isMax = currentQty >= item.stock;

                        return (
                          <View
                            key={item.id}
                            className={`flex-row items-center justify-between rounded-xl p-2.5 border ${
                              currentQty > 0
                                ? 'border-primary/40 bg-sky-50/40'
                                : 'border-slate-100 bg-slate-50/50'
                            }`}
                          >
                            <View className="flex-1 mr-2">
                              <Text className="text-xs font-bold text-slate-800" numberOfLines={1}>
                                {item.name}
                              </Text>
                              <View className="flex-row items-center mt-0.5">
                                <Text className="text-xs font-black text-primary">
                                  ₱{item.unit_price.toFixed(2)}
                                </Text>
                                <Text className="text-[10px] text-slate-400 ml-1.5">
                                  • {item.stock} in stock
                                </Text>
                              </View>
                            </View>

                            {/* Stepper Controls */}
                            <View className="flex-row items-center rounded-xl bg-white border border-slate-200 p-0.5 shadow-2xs">
                              <TouchableOpacity
                                activeOpacity={0.7}
                                disabled={currentQty === 0}
                                onPress={() => updateSupplyQty(item.id, -1, item.stock)}
                                className={`h-7 w-7 items-center justify-center rounded-lg ${
                                  currentQty === 0 ? 'opacity-30' : 'bg-slate-100'
                                }`}
                              >
                                <Feather name="minus" size={12} color="#334155" />
                              </TouchableOpacity>

                              <View className="min-w-[26px] items-center justify-center px-1">
                                <Text
                                  className={`text-xs font-black ${
                                    currentQty > 0 ? 'text-primary' : 'text-slate-400'
                                  }`}
                                >
                                  {currentQty}
                                </Text>
                              </View>

                              <TouchableOpacity
                                activeOpacity={0.7}
                                disabled={isMax}
                                onPress={() => updateSupplyQty(item.id, 1, item.stock)}
                                className={`h-7 w-7 items-center justify-center rounded-lg ${
                                  isMax ? 'opacity-30' : 'bg-primary'
                                }`}
                              >
                                <Feather
                                  name="plus"
                                  size={12}
                                  color={isMax ? '#334155' : '#FFFFFF'}
                                />
                              </TouchableOpacity>
                            </View>
                          </View>
                        );
                      })}
                    </View>
                  )}
                </View>
              )}
            </View>

            {/* Payment setup card */}
            <View className="rounded-[22px] bg-white p-4 border border-slate-100 shadow-xs mb-3">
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
            <View className="rounded-[22px] bg-white p-4 border border-slate-100 shadow-xs mb-2">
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
          <View className="border-t border-slate-200/80 bg-white px-5 pt-3 pb-5 shadow-lg">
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
              className="h-13 w-full flex-row items-center justify-center rounded-2xl bg-primary shadow-md shadow-sky-500/25"
              style={{
                height: 52,
                backgroundColor: '#01B5E5',
                borderRadius: 16,
                elevation: 3,
              }}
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
