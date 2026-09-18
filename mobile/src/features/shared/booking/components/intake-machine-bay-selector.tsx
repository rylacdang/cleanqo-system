import React, { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { shadows } from '@/constants/shadows';
import { BookingMachine } from '@/types/booking';

export interface IntakeMachineBaySelectorProps {
  machines: BookingMachine[];
  assignedMachineId: number | null;
  onSelectMachine: (id: number | null) => void;
  isLoadingMachines: boolean;
}

export const IntakeMachineBaySelector = React.memo(function IntakeMachineBaySelector({
  machines,
  assignedMachineId,
  onSelectMachine,
  isLoadingMachines,
}: IntakeMachineBaySelectorProps) {
  const [isOpen, setIsOpen] = useState(false);

  const selectedMachine = useMemo(
    () => machines.find((m) => m.id === assignedMachineId) || null,
    [machines, assignedMachineId],
  );

  const availableMachineCount = useMemo(
    () => machines.filter((machine) => machine.status?.toLowerCase().trim() === 'available').length,
    [machines],
  );

  const toggleDropdown = useCallback(() => {
    setIsOpen((prev) => !prev);
  }, []);

  const handleSelect = useCallback(
    (id: number | null) => {
      onSelectMachine(id);
      setIsOpen(false);
    },
    [onSelectMachine],
  );

  return (
    <View className="rounded-[22px] bg-white p-4 border border-slate-100 mb-3" style={shadows.card}>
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
        onPress={toggleDropdown}
        className={`rounded-2xl border p-3 ${
          isOpen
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
            <View
              className="h-7 w-7 items-center justify-center rounded-full bg-white border border-slate-200"
              style={shadows.compact}
            >
              <Feather name={isOpen ? 'chevron-up' : 'chevron-down'} size={14} color="#475569" />
            </View>
          </View>
        </View>
      </TouchableOpacity>

      {/* Expandable Dropdown Menu with Instant Pre-Mounted Transition */}
      <View
        style={[{ display: isOpen ? 'flex' : 'none' }, shadows.card]}
        className="mt-2.5 rounded-2xl border border-slate-200/80 bg-white p-2"
      >
        {/* Option: Queue / Assign Later */}
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={() => handleSelect(null)}
          className={`flex-row items-center justify-between rounded-xl p-3 ${
            assignedMachineId === null ? 'bg-sky-50/80 border border-primary/40' : 'bg-transparent'
          }`}
        >
          <View className="flex-row items-center flex-1 mr-2">
            <View className="h-8 w-8 items-center justify-center rounded-lg bg-slate-100 mr-2.5">
              <Feather name="inbox" size={15} color="#64748B" />
            </View>
            <View className="flex-1">
              <Text className="text-xs font-black text-slate-800">Queue / Assign Later</Text>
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
          <Text className="text-[10px] font-semibold text-slate-400">Tap bay to assign</Text>
        </View>

        {/* Machines List */}
        {machines.length === 0 ? (
          <View className="py-4 items-center">
            <Text className="text-xs font-medium text-slate-400">
              {isLoadingMachines ? 'Loading machine bays…' : 'No machine bays registered.'}
            </Text>
          </View>
        ) : (
          machines.map((m) => {
            const isSelected = assignedMachineId === m.id;
            const isAvailable = m.status?.toLowerCase().trim() === 'available';

            return (
              <TouchableOpacity
                key={m.id}
                activeOpacity={isAvailable ? 0.75 : 1}
                disabled={!isAvailable}
                onPress={() => handleSelect(m.id)}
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
                      isSelected ? 'bg-primary' : isAvailable ? 'bg-sky-50' : 'bg-slate-100'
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
                      isAvailable ? 'bg-emerald-50 border border-emerald-200' : 'bg-slate-100'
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
    </View>
  );
});
