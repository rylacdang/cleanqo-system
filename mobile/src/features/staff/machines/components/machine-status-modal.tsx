import { themeKeyboardAppearance, themeColor, themeStyle, useTheme } from '@/theme';
import { OperationNotice } from '@/features/shared/booking/components/operation-notice';
import { useOperationStore } from '@/store/use-operation-store';
import { t, useTranslation, localizeSystemError } from '@/localization';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { BaseModal } from '@/components/ui/modal';
import { MachineItem, MachineStatus, UpdateMachineStatusPayload } from '@/types/machine';

export interface MachineStatusModalProps {
  visible: boolean;
  machine: MachineItem | null;
  onClose: () => void;
  onSubmit: (id: number, payload: UpdateMachineStatusPayload) => Promise<void>;
  isMutating?: boolean;
  error?: string | null;
}

const STATUS_OPTIONS: {
  value: MachineStatus;
  label: string;
  description: string;
  icon: keyof typeof Feather.glyphMap;
  color: string;
  activeBg: string;
}[] = [
  {
    value: 'running',
    get label() {
      return t('Start Cycle');
    },
    get description() {
      return t('Start the timer for the assigned self-service booking.');
    },
    icon: 'play-circle',
    color: '#01B5E5',
    activeBg: 'bg-sky-50 dark:bg-sky-950',
  },
  {
    value: 'available',
    get label() {
      return t('Available');
    },
    get description() {
      return t('Ready for loading; unload is complete and drum is empty.');
    },
    icon: 'check-circle',
    color: '#10B981',
    activeBg: 'bg-emerald-50 dark:bg-emerald-950',
  },
  {
    value: 'completed',
    get label() {
      return t('Completed');
    },
    get description() {
      return t('Cycle has concluded; laundry is ready for unload.');
    },
    icon: 'check',
    color: '#F59E0B',
    activeBg: 'bg-amber-50 dark:bg-amber-950',
  },
  {
    value: 'maintenance',
    get label() {
      return t('Under Maintenance');
    },
    get description() {
      return t('Routine servicing, lint cleaning, or periodic inspection.');
    },
    icon: 'tool',
    color: '#A855F7',
    activeBg: 'bg-purple-50 dark:bg-purple-950',
  },
  {
    value: 'out_of_order',
    get label() {
      return t('Out of Order');
    },
    get description() {
      return t('Hardware failure or error requiring technician repair.');
    },
    icon: 'alert-triangle',
    color: '#EF4444',
    activeBg: 'bg-rose-50 dark:bg-rose-950',
  },
  {
    value: 'reserved',
    get label() {
      return t('Reserved');
    },
    get description() {
      return t('Bay held for an intake or assigned booking.');
    },
    icon: 'bookmark',
    color: '#3B82F6',
    activeBg: 'bg-blue-50 dark:bg-blue-950',
  },
];

export const MachineStatusModal = React.memo(function MachineStatusModal({
  visible,
  machine,
  onClose,
  onSubmit,
  isMutating = false,
  error,
}: MachineStatusModalProps) {
  useTheme();
  const { t } = useTranslation();
  const operationClosed = useOperationStore((state) => state.status?.is_open !== true);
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
    <BaseModal
      visible={visible}
      onClose={onClose}
      variant="bottom-sheet"
      title={t('Adjust Bay Status')}
      subtitle={`${machine.name} • ${machine.capacity_formatted}`}
      badge={
        <View className="h-9 items-center justify-center rounded-xl bg-primary px-3">
          <Text className="text-xs font-black tracking-wider text-white">{machine.code}</Text>
        </View>
      }
      footer={
        <>
          {error ? (
            <View
              accessibilityRole="alert"
              className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 dark:border-rose-800 dark:bg-rose-950"
            >
              <Text className="text-xs font-semibold text-rose-700 dark:text-rose-300">
                {localizeSystemError(error)}
              </Text>
            </View>
          ) : null}
          <View className="mt-5 flex-row items-center gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
            <OperationNotice />
            <TouchableOpacity
              onPress={onClose}
              disabled={isMutating}
              activeOpacity={0.8}
              className="flex-1 items-center justify-center rounded-2xl border border-slate-200 py-3.5 dark:border-slate-700"
            >
              <Text className="text-xs font-bold text-slate-600 dark:text-slate-300">
                {t('Cancel')}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleSubmit}
              disabled={
                operationClosed ||
                isMutating ||
                !STATUS_OPTIONS.some((option) => option.value === selectedStatus)
              }
              activeOpacity={0.8}
              className="flex-1 items-center justify-center rounded-2xl bg-primary py-3.5"
            >
              {isMutating ? (
                <ActivityIndicator size="small" color={themeColor('#FFFFFF')} />
              ) : (
                <View
                  className="flex-row items-center justify-center"
                  style={{ gap: 6, flexWrap: 'nowrap' }}
                >
                  <Feather name="save" size={15} color={themeColor('#FFFFFF')} />
                  <Text
                    numberOfLines={1}
                    className="text-center text-xs font-black leading-none text-white"
                    style={themeStyle({
                      lineHeight: 15,
                      textAlignVertical: 'center',
                      includeFontPadding: false,
                    } as any)}
                  >
                    {t('Apply Status')}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
        </>
      }
    >
      <ScrollView showsVerticalScrollIndicator={false} className="mt-4">
        <Text className="mb-3 text-xs leading-5 text-slate-500 dark:text-slate-400">
          {t('Start Cycle updates the assigned self-service booking and starts its timer.')}
        </Text>
        <Text className="mb-2 text-xs font-black uppercase tracking-wider text-slate-400 dark:text-slate-400">
          {t('Select Operational State')}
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
                    ? opt.activeBg
                    : 'border-slate-100 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-950/60'
                }`}
                style={isSelected ? { borderColor: opt.color } : undefined}
              >
                <View className="flex-row items-center justify-between">
                  <View className="flex-row items-center flex-1 pr-2">
                    <View
                      className="h-8 w-8 items-center justify-center rounded-xl mr-3"
                      style={themeStyle({ backgroundColor: `${opt.color}15` })}
                    >
                      <Feather name={opt.icon} size={16} color={themeColor(opt.color)} />
                    </View>
                    <View className="flex-1">
                      <Text
                        className={`text-xs font-black ${
                          isSelected
                            ? 'text-slate-900 dark:text-slate-100'
                            : 'text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {opt.label}
                      </Text>
                      <Text className="text-[11px] font-medium text-slate-400 mt-0.5 dark:text-slate-400">
                        {opt.description}
                      </Text>
                    </View>
                  </View>

                  <View
                    className={`h-5 w-5 items-center justify-center rounded-full border ${
                      isSelected
                        ? 'border-primary bg-primary'
                        : 'border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-900'
                    }`}
                  >
                    {isSelected ? (
                      <Feather name="check" size={11} color={themeColor('#FFFFFF')} />
                    ) : null}
                  </View>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Notes Input */}
        <View className="mt-5">
          <Text className="mb-2 text-xs font-black uppercase tracking-wider text-slate-400 dark:text-slate-400">
            {t('Staff Notes / Reason (Optional)')}
          </Text>
          <TextInput
            keyboardAppearance={themeKeyboardAppearance()}
            value={notes}
            onChangeText={setNotes}
            placeholder={t('e.g. Unloaded towels, lint trap cleaned, motor noise...')}
            placeholderTextColor={themeColor('#94A3B8')}
            multiline
            numberOfLines={3}
            textAlignVertical="top"
            className="min-h-[72px] rounded-2xl border border-slate-200 bg-slate-50/50 p-3.5 text-xs text-slate-800 font-medium dark:border-slate-700 dark:bg-slate-950/50 dark:text-slate-200"
          />
        </View>
      </ScrollView>
    </BaseModal>
  );
});
