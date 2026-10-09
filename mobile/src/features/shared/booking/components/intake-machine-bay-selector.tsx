import { themeColor, themeStyle, useTheme } from '@/theme';
import { useTranslation } from '@/localization';
import { getMachineStatusLabel } from '@/localization/labels';
import React, { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { shadows } from '@/constants/shadows';
import { BookingMachine, BookingServiceType } from '@/types/booking';
import { isCompatibleMachine } from '../utils/machines';

export interface IntakeMachineBaySelectorProps {
  machines: BookingMachine[];
  serviceType: BookingServiceType;
  assignedMachineId: number | null;
  onSelectMachine: (id: number | null) => void;
  isLoadingMachines: boolean;
}

export const IntakeMachineBaySelector = React.memo(function IntakeMachineBaySelector({
  machines: allMachines,
  serviceType,
  assignedMachineId,
  onSelectMachine,
  isLoadingMachines,
}: IntakeMachineBaySelectorProps) {
  useTheme();
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const machines = useMemo(
    () => allMachines.filter((machine) => isCompatibleMachine(machine, serviceType)),
    [allMachines, serviceType],
  );

  const selectedMachine = useMemo(
    () => machines.find((m) => m.id === assignedMachineId) || null,
    [machines, assignedMachineId],
  );

  const selectedMachineIsDryer = useMemo(() => {
    if (!selectedMachine) return false;
    return selectedMachine.type === 'dryer' || selectedMachine.code.startsWith('D');
  }, [selectedMachine]);

  const selectedMachineBay = useMemo(() => {
    if (!selectedMachine) return '';
    return (
      selectedMachine.stack_bay ??
      (selectedMachine.name ? selectedMachine.name.match(/\d+/)?.[0] : null) ??
      selectedMachine.code.replace(/^[DW]-?0?/, '')
    );
  }, [selectedMachine]);

  const availableMachineCount = useMemo(
    () => machines.filter((machine) => machine.status?.toLowerCase().trim() === 'available').length,
    [machines],
  );

  const dryers = useMemo(() => {
    return machines
      .filter((m) => m.type === 'dryer' || m.code.startsWith('D'))
      .sort((a, b) => a.code.localeCompare(b.code));
  }, [machines]);

  const washers = useMemo(() => {
    return machines
      .filter((m) => m.type === 'washer' || m.code.startsWith('W'))
      .sort((a, b) => a.code.localeCompare(b.code));
  }, [machines]);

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

  const renderMachineRow = useCallback(
    (m: BookingMachine) => {
      const isSelected = assignedMachineId === m.id;
      const isAvailable = m.status?.toLowerCase().trim() === 'available';
      const isDryer = m.type === 'dryer' || m.code.startsWith('D');
      const bayNumber =
        m.stack_bay ??
        (m.name ? m.name.match(/\d+/)?.[0] : null) ??
        m.code.replace(/^[DW]-?0?/, '');

      return (
        <TouchableOpacity
          key={m.id}
          activeOpacity={isAvailable ? 0.75 : 1}
          disabled={!isAvailable}
          onPress={() => handleSelect(m.id)}
          className={`flex-row items-center justify-between rounded-xl p-2.5 my-0.5 ${
            isSelected
              ? 'bg-sky-50 border border-primary/30 dark:bg-sky-950'
              : !isAvailable
                ? 'opacity-40 bg-slate-50/50 dark:bg-slate-950/50'
                : 'bg-white dark:bg-slate-900'
          }`}
        >
          <View className="flex-row items-center flex-1 mr-2">
            <View
              className={`h-8 w-8 items-center justify-center rounded-lg mr-2.5 ${
                isSelected
                  ? 'bg-primary'
                  : isAvailable
                    ? isDryer
                      ? 'bg-amber-50 dark:bg-amber-950'
                      : 'bg-sky-50 dark:bg-sky-950'
                    : 'bg-slate-100 dark:bg-slate-800'
              }`}
            >
              <Feather
                name={isDryer ? 'wind' : 'droplet'}
                size={14}
                color={themeColor(
                  isSelected
                    ? '#FFFFFF'
                    : isAvailable
                      ? isDryer
                        ? '#D97706'
                        : '#0284C7'
                      : '#94A3B8',
                )}
              />
            </View>
            <View className="flex-1">
              <View className="flex-row items-center gap-1.5">
                <Text className="text-xs font-black text-slate-900 dark:text-slate-100">
                  {m.code}
                </Text>
                <View className="rounded bg-slate-100 px-1 py-0.2 dark:bg-slate-800">
                  <Text className="text-[9px] font-extrabold text-slate-600 dark:text-slate-300">
                    {t('Bay')}
                    {bayNumber}
                  </Text>
                </View>
                <View
                  className={`rounded px-1 py-0.2 ${isDryer ? 'bg-amber-50 dark:bg-amber-950' : 'bg-sky-50 dark:bg-sky-950'}`}
                >
                  <Text
                    className={`text-[8.5px] font-bold ${
                      isDryer
                        ? 'text-amber-700 dark:text-amber-400'
                        : 'text-sky-700 dark:text-sky-400'
                    }`}
                  >
                    {isDryer ? t('Dryer') : t('Washer')}
                  </Text>
                </View>
              </View>
              <Text className="text-[10px] font-medium text-slate-400 mt-0.5 dark:text-slate-400">
                {t('Capacity:')} {m.capacity_kg ? `${m.capacity_kg} kg` : '8.0 kg'}
              </Text>
            </View>
          </View>

          <View className="flex-row items-center gap-2">
            <View
              className={`rounded-full px-2 py-0.5 ${
                isAvailable
                  ? 'bg-emerald-50 border border-emerald-200 dark:bg-emerald-950 dark:border-emerald-800'
                  : 'bg-slate-100 dark:bg-slate-800'
              }`}
            >
              <Text
                className={`text-[9px] font-extrabold ${
                  isAvailable
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {isAvailable
                  ? t('Available')
                  : getMachineStatusLabel(m.status, m.status_label) || m.status}
              </Text>
            </View>
            {isSelected ? (
              <View className="h-5 w-5 items-center justify-center rounded-full bg-primary">
                <Feather name="check" size={12} color={themeColor('#FFFFFF')} />
              </View>
            ) : null}
          </View>
        </TouchableOpacity>
      );
    },
    [assignedMachineId, handleSelect, t],
  );

  return (
    <View
      className="rounded-[22px] bg-white p-4 border border-slate-100 mb-3 dark:bg-slate-900 dark:border-slate-800"
      style={themeStyle(shadows.card)}
    >
      <View className="flex-row items-center justify-between mb-2.5">
        <View className="flex-row items-center">
          <Text className="text-xs font-bold text-slate-700 dark:text-slate-200">
            {t('Assign Machine Bay')}
          </Text>
          <Text className="text-[10px] text-slate-400 font-medium ml-1.5 dark:text-slate-400">
            {t('(Optional)')}
          </Text>
        </View>
        {isLoadingMachines ? (
          <ActivityIndicator size="small" color={themeColor('#01B5E5')} />
        ) : (
          <View className="flex-row items-center rounded-full bg-emerald-50 px-2.5 py-0.5 border border-emerald-200 dark:bg-emerald-950 dark:border-emerald-800">
            <View className="h-1.5 w-1.5 rounded-full bg-emerald-500 mr-1.5" />
            <Text className="text-[10px] font-black text-emerald-700 dark:text-emerald-400">
              {availableMachineCount} {t('Available')}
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
            ? 'border-primary bg-sky-50/50 dark:bg-sky-950/50'
            : selectedMachine
              ? 'border-sky-300 bg-sky-50/30 dark:bg-sky-950/30'
              : 'border-slate-200 bg-slate-50/60 dark:border-slate-700 dark:bg-slate-950/60'
        }`}
      >
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center flex-1 pr-2">
            <View
              className={`h-10 w-10 items-center justify-center rounded-xl ${
                selectedMachine
                  ? selectedMachineIsDryer
                    ? 'bg-amber-600'
                    : 'bg-primary'
                  : 'bg-white border border-slate-200 dark:bg-slate-900 dark:border-slate-700'
              }`}
            >
              <Feather
                name={selectedMachine ? (selectedMachineIsDryer ? 'wind' : 'droplet') : 'inbox'}
                size={17}
                color={themeColor(selectedMachine ? '#FFFFFF' : '#64748B')}
              />
            </View>
            <View className="ml-3 flex-1">
              <Text className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-400">
                {selectedMachine ? t('Preferred Machine') : t('Machine Allocation')}
              </Text>
              <Text
                className="text-xs font-black text-slate-900 mt-0.5 dark:text-slate-100"
                numberOfLines={1}
              >
                {selectedMachine
                  ? t('{value1} • Bay {value2} ({value3})', {
                      value1: selectedMachine.code,
                      value2: selectedMachineBay,
                      value3: selectedMachineIsDryer ? t('Dryer') : t('Washer'),
                    })
                  : t('Automatic assignment')}
              </Text>
            </View>
          </View>

          <View className="flex-row items-center gap-2">
            {selectedMachine ? (
              <View className="rounded-full bg-emerald-50 px-2 py-0.5 border border-emerald-200 dark:bg-emerald-950 dark:border-emerald-800">
                <Text className="text-[10px] font-black text-emerald-700 dark:text-emerald-400">
                  {t('Selected')}
                </Text>
              </View>
            ) : (
              <View className="rounded-full bg-slate-200/80 px-2 py-0.5 dark:bg-slate-700/80">
                <Text className="text-[10px] font-bold text-slate-600 dark:text-slate-300">
                  {t('Auto')}
                </Text>
              </View>
            )}
            <View
              className="h-7 w-7 items-center justify-center rounded-full bg-white border border-slate-200 dark:bg-slate-900 dark:border-slate-700"
              style={themeStyle(shadows.compact)}
            >
              <Feather
                name={isOpen ? 'chevron-up' : 'chevron-down'}
                size={14}
                color={themeColor('#475569')}
              />
            </View>
          </View>
        </View>
      </TouchableOpacity>

      {/* Mount machine options only when the dropdown is open. */}
      {isOpen && (
        <View
          style={themeStyle(shadows.card)}
          className="mt-2.5 rounded-2xl border border-slate-200/80 bg-white p-2 dark:border-slate-700/80 dark:bg-slate-900"
        >
          {/* Option: Queue / Assign Later */}
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => handleSelect(null)}
            className={`flex-row items-center justify-between rounded-xl p-3 ${
              assignedMachineId === null
                ? 'bg-sky-50/80 border border-primary/40 dark:bg-sky-950/80'
                : 'bg-transparent'
            }`}
          >
            <View className="flex-row items-center flex-1 mr-2">
              <View className="h-8 w-8 items-center justify-center rounded-lg bg-slate-100 mr-2.5 dark:bg-slate-800">
                <Feather name="inbox" size={15} color={themeColor('#64748B')} />
              </View>
              <View className="flex-1">
                <Text className="text-xs font-black text-slate-800 dark:text-slate-200">
                  {t('Automatic assignment')}
                </Text>
                <Text className="text-[10px] text-slate-400 font-medium mt-0.5 dark:text-slate-400">
                  {t('Assign available machines; queue any missing machine')}
                </Text>
              </View>
            </View>
            {assignedMachineId === null && (
              <View className="h-5 w-5 items-center justify-center rounded-full bg-primary">
                <Feather name="check" size={12} color={themeColor('#FFFFFF')} />
              </View>
            )}
          </TouchableOpacity>

          <View className="h-px bg-slate-100 my-1.5 mx-2 dark:bg-slate-800" />

          {/* Machines List */}
          {machines.length === 0 ? (
            <View className="py-4 items-center">
              <Text className="text-xs font-medium text-slate-400 dark:text-slate-400">
                {isLoadingMachines ? t('Loading machine bays…') : t('No machine bays registered.')}
              </Text>
            </View>
          ) : (
            <>
              {/* Group 1: Dryers */}
              {dryers.length > 0 && (
                <View className="mb-2">
                  <View className="px-2 pt-1 pb-1.5 flex-row items-center justify-between">
                    <View className="flex-row items-center">
                      <Feather name="wind" size={11} color={themeColor('#D97706')} />
                      <Text className="ml-1.5 text-[10px] font-black uppercase tracking-wider text-amber-700 dark:text-amber-400">
                        {t('Dryers (')}
                        {
                          dryers.filter((m) => m.status?.toLowerCase().trim() === 'available')
                            .length
                        }{' '}
                        {t('Available)')}
                      </Text>
                    </View>
                    <Text className="text-[9.5px] font-semibold text-slate-400 dark:text-slate-400">
                      D-01 to D-05
                    </Text>
                  </View>
                  {dryers.map(renderMachineRow)}
                </View>
              )}

              {/* Separator between groups */}
              {dryers.length > 0 && washers.length > 0 && (
                <View className="h-px bg-slate-100 my-1 mx-2 dark:bg-slate-800" />
              )}

              {/* Group 2: Washers */}
              {washers.length > 0 && (
                <View>
                  <View className="px-2 pt-1 pb-1.5 flex-row items-center justify-between">
                    <View className="flex-row items-center">
                      <Feather name="droplet" size={11} color={themeColor('#0284C7')} />
                      <Text className="ml-1.5 text-[10px] font-black uppercase tracking-wider text-sky-700 dark:text-sky-400">
                        {t('Washers (')}
                        {
                          washers.filter((m) => m.status?.toLowerCase().trim() === 'available')
                            .length
                        }{' '}
                        {t('Available)')}
                      </Text>
                    </View>
                    <Text className="text-[9.5px] font-semibold text-slate-400 dark:text-slate-400">
                      W-01 to W-05
                    </Text>
                  </View>
                  {washers.map(renderMachineRow)}
                </View>
              )}
            </>
          )}
        </View>
      )}
    </View>
  );
});
