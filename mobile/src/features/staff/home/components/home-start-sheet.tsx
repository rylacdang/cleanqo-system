import React from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { BaseModal } from '@/components/ui/modal';
import { MachineItem } from '@/types/machine';
import { staffHomeStyles as styles } from './home-styles';

interface StaffHomeStartSheetProps {
  visible: boolean;
  machines: MachineItem[];
  onClose: () => void;
  onPick: (machine: MachineItem) => void;
  onOpenMachines: () => void;
}

export const StaffHomeStartSheet = React.memo(function StaffHomeStartSheet({
  visible,
  machines,
  onClose,
  onPick,
  onOpenMachines,
}: StaffHomeStartSheetProps) {
  return (
    <BaseModal
      visible={visible}
      onClose={onClose}
      variant="bottom-sheet"
      title="Start a machine"
      subtitle={
        machines.length
          ? `${machines.length} bay(s) available or reserved`
          : 'No bays ready to start'
      }
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingVertical: 12, gap: 8 }}
        style={{ maxHeight: 340 }}
      >
        {machines.length ? (
          machines.map((machine) => (
            <TouchableOpacity
              key={machine.id}
              onPress={() => onPick(machine)}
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
                <Text className="text-[11px] font-semibold text-slate-400 mt-0.5" numberOfLines={1}>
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
              onPress={onOpenMachines}
              activeOpacity={0.8}
              className="mt-3 rounded-xl bg-slate-900 px-4 py-2.5"
            >
              <Text className="text-xs font-bold text-white">Open Machines</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </BaseModal>
  );
});
