import React, { useEffect, useState } from 'react';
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
import Feather from '@expo/vector-icons/Feather';
import { MachineItem, MachineStatus, UpdateMachineStatusPayload } from '@/types/machine';

export interface MachineStatusModalProps {
  visible: boolean;
  machine: MachineItem | null;
  onClose: () => void;
  onSubmit: (id: number, payload: UpdateMachineStatusPayload) => Promise<void>;
  isMutating?: boolean;
}

const STATUS_OPTIONS: {
  value: MachineStatus;
  label: string;
  description: string;
  icon: keyof typeof Feather.glyphMap;
  color: string;
  activeBg: string;
  activeBorder: string;
}[] = [
  {
    value: 'available',
    label: 'Available',
    description: 'Ready for loading; unload is complete and drum is empty.',
    icon: 'check-circle',
    color: '#10B981',
    activeBg: 'bg-emerald-50',
    activeBorder: 'border-emerald-500',
  },
  {
    value: 'running',
    label: 'In Cycle',
    description: 'Machine is actively spinning, washing, or drying.',
    icon: 'play',
    color: '#01B5E5',
    activeBg: 'bg-sky-50',
    activeBorder: 'border-sky-500',
  },
  {
    value: 'completed',
    label: 'Completed',
    description: 'Cycle has concluded; laundry is ready for unload.',
    icon: 'check',
    color: '#F59E0B',
    activeBg: 'bg-amber-50',
    activeBorder: 'border-amber-500',
  },
  {
    value: 'maintenance',
    label: 'Under Maintenance',
    description: 'Routine servicing, lint cleaning, or periodic inspection.',
    icon: 'tool',
    color: '#A855F7',
    activeBg: 'bg-purple-50',
    activeBorder: 'border-purple-500',
  },
  {
    value: 'out_of_order',
    label: 'Out of Order',
    description: 'Hardware failure or error requiring technician repair.',
    icon: 'alert-triangle',
    color: '#EF4444',
    activeBg: 'bg-rose-50',
    activeBorder: 'border-rose-500',
  },
  {
    value: 'reserved',
    label: 'Reserved',
    description: 'Bay held for an intake or assigned booking.',
    icon: 'bookmark',
    color: '#3B82F6',
    activeBg: 'bg-blue-50',
    activeBorder: 'border-blue-500',
  },
];

export const MachineStatusModal = React.memo(function MachineStatusModal({
  visible,
  machine,
  onClose,
  onSubmit,
  isMutating = false,
}: MachineStatusModalProps) {
  const [selectedStatus, setSelectedStatus] = useState<MachineStatus>('available');
  const [notes, setNotes] = useState<string>('');

  useEffect(() => {
    if (machine) {
      setSelectedStatus(machine.status);
      setNotes(machine.notes || '');
    }
  }, [machine]);

  if (!machine) return null;

  const handleSubmit = async () => {
    await onSubmit(machine.id, {
      status: selectedStatus,
      notes: notes.trim() ? notes.trim() : undefined,
    });
  };

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1 justify-end bg-slate-900/60"
      >
        <TouchableOpacity activeOpacity={1} onPress={onClose} className="flex-1" />

        <View className="max-h-[85%] rounded-t-[32px] bg-white px-6 pb-8 pt-6">
          {/* Handle */}
          <View className="mb-4 items-center">
            <View className="h-1 w-12 rounded-full bg-slate-200" />
          </View>

          {/* Header */}
          <View className="flex-row items-center justify-between border-b border-slate-100 pb-4">
            <View className="flex-row items-center gap-2.5">
              <View className="h-9 items-center justify-center rounded-xl bg-primary px-3">
                <Text className="text-xs font-black tracking-wider text-white">{machine.code}</Text>
              </View>
              <View>
                <Text className="text-lg font-black text-slate-900">Adjust Bay Status</Text>
                <Text className="text-xs font-semibold text-slate-400">
                  {machine.name} • {machine.capacity_formatted}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={onClose}
              disabled={isMutating}
              activeOpacity={0.7}
              className="h-8 w-8 items-center justify-center rounded-full bg-slate-100"
            >
              <Feather name="x" size={16} color="#64748B" />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} className="mt-4">
            <Text className="mb-2 text-xs font-black uppercase tracking-wider text-slate-400">
              Select Operational State
            </Text>

            <View className="gap-2.5">
              {STATUS_OPTIONS.map((opt) => {
                const isSelected = selectedStatus === opt.value;

                return (
                  <TouchableOpacity
                    key={opt.value}
                    onPress={() => setSelectedStatus(opt.value)}
                    activeOpacity={0.85}
                    className={`rounded-2xl border p-3.5 transition-all ${
                      isSelected
                        ? `${opt.activeBg} ${opt.activeBorder}`
                        : 'border-slate-100 bg-slate-50/60'
                    }`}
                  >
                    <View className="flex-row items-center justify-between">
                      <View className="flex-row items-center flex-1 pr-2">
                        <View
                          className="h-8 w-8 items-center justify-center rounded-xl mr-3"
                          style={{ backgroundColor: `${opt.color}15` }}
                        >
                          <Feather name={opt.icon} size={16} color={opt.color} />
                        </View>
                        <View className="flex-1">
                          <Text
                            className={`text-xs font-black ${
                              isSelected ? 'text-slate-900' : 'text-slate-700'
                            }`}
                          >
                            {opt.label}
                          </Text>
                          <Text className="text-[11px] font-medium text-slate-400 mt-0.5">
                            {opt.description}
                          </Text>
                        </View>
                      </View>

                      <View
                        className={`h-5 w-5 items-center justify-center rounded-full border ${
                          isSelected ? 'border-primary bg-primary' : 'border-slate-300 bg-white'
                        }`}
                      >
                        {isSelected ? <Feather name="check" size={11} color="#FFFFFF" /> : null}
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Notes Input */}
            <View className="mt-5">
              <Text className="mb-2 text-xs font-black uppercase tracking-wider text-slate-400">
                Staff Notes / Reason (Optional)
              </Text>
              <TextInput
                value={notes}
                onChangeText={setNotes}
                placeholder="e.g. Unloaded towels, lint trap cleaned, motor noise..."
                placeholderTextColor="#94A3B8"
                multiline
                numberOfLines={3}
                textAlignVertical="top"
                className="min-h-[72px] rounded-2xl border border-slate-200 bg-slate-50/50 p-3.5 text-xs text-slate-800 font-medium"
              />
            </View>
          </ScrollView>

          {/* Action Footer */}
          <View className="mt-5 flex-row items-center gap-3 border-t border-slate-100 pt-4">
            <TouchableOpacity
              onPress={onClose}
              disabled={isMutating}
              activeOpacity={0.8}
              className="flex-1 items-center justify-center rounded-2xl border border-slate-200 py-3.5"
            >
              <Text className="text-xs font-bold text-slate-600">Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleSubmit}
              disabled={isMutating}
              activeOpacity={0.8}
              className="flex-1 items-center justify-center rounded-2xl bg-primary py-3.5"
            >
              {isMutating ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <View
                  className="flex-row items-center justify-center"
                  style={{ gap: 6, flexWrap: 'nowrap' }}
                >
                  <Feather name="save" size={15} color="#FFFFFF" />
                  <Text
                    numberOfLines={1}
                    className="text-center text-xs font-black leading-none text-white"
                    style={
                      {
                        lineHeight: 15,
                        textAlignVertical: 'center',
                        includeFontPadding: false,
                      } as any
                    }
                  >
                    Apply Status
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
});
