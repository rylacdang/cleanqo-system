import React from 'react';
import { Modal, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { MachineItem } from '@/types/machine';
import { staffHomeStyles as styles } from './staff-home-styles';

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
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.sheetOverlay}>
        <TouchableOpacity activeOpacity={1} onPress={onClose} style={{ flex: 1 }} />
        <View style={styles.sheetContainer}>
          <View className="items-center mb-3">
            <View style={styles.sheetHandle} />
          </View>
          <View className="flex-row items-center justify-between mb-1">
            <View>
              <Text className="text-base font-black text-slate-900">Start a machine</Text>
              <Text className="text-xs font-semibold text-slate-400 mt-0.5">
                {machines.length
                  ? `${machines.length} bay(s) available or reserved`
                  : 'No bays ready to start'}
              </Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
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
                  onPress={onOpenMachines}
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
  );
});
