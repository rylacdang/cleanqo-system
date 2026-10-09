import { useTheme } from '@/theme';
import { OperationNotice } from '@/features/shared/booking/components/operation-notice';
import { useOperationStore } from '@/store/use-operation-store';
import React, { useEffect, useRef, useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { BaseModal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { toast } from '@/components/ui/sonner';
import { useTranslation, localizeSystemError, localizeSystemText } from '@/localization';
import { getServiceTypeLabel, getServiceModeLabel } from '@/localization/labels';
import { supplyService } from '@/services/supply';
import { useStaffBookingStore } from '@/store/use-staff-booking-store';
import type { Booking, BookingSupplyOption } from '@/types/booking';
import { MeasuredLoadsFields } from '@/features/shared/booking/components/measured-loads-fields';
import { useMeasuredLoads } from '@/features/shared/booking/hooks/use-measured-loads';
import { IntakeSuppliesSelector } from '@/features/shared/booking/components/intake-supplies-selector';

export function ReceiveLaundryModal({
  booking,
  onClose,
}: {
  booking: Booking;
  onClose: () => void;
}) {
  useTheme();
  const { t } = useTranslation();
  const operationClosed = useOperationStore((state) => state.status?.is_open !== true);
  const correction = booking.intake_status === 'confirmed';
  const measurement = useMeasuredLoads(
    correction ? String(booking.weight_kg ?? '') : '',
    correction ? booking.loads_count : null,
  );
  const [items, setItems] = useState<Record<number, number>>(() =>
    Object.fromEntries((booking.items ?? []).map((item) => [item.supply_id, item.quantity])),
  );
  const [supplies, setSupplies] = useState<BookingSupplyOption[]>([]);
  const [loadingSupplies, setLoadingSupplies] = useState(false);
  const [editAddOns, setEditAddOns] = useState(false);
  const [addOnsEdited, setAddOnsEdited] = useState(false);
  const [category, setCategory] = useState('all');
  const [error, setError] = useState('');
  const busy = useStaffBookingStore((state) => state.isMutating);
  const submitting = useRef(false);
  useEffect(() => {
    if (!editAddOns) return;
    let active = true;
    supplyService
      .getSupplies()
      .then((list) => {
        if (active) setSupplies(list);
      })
      .catch((err) => {
        if (active)
          setError(
            err instanceof Error ? err.message : t('Unable to save intake. Please try again.'),
          );
      })
      .finally(() => {
        if (active) setLoadingSupplies(false);
      });
    return () => {
      active = false;
    };
  }, [editAddOns, t]);
  const addOnsTotal = Object.entries(items).reduce((sum, [id, qty]) => {
    const price = supplies.find((item) => item.id === Number(id))?.unit_price;
    return (
      sum +
      qty * (price ?? booking.items?.find((item) => item.supply_id === Number(id))?.unit_price ?? 0)
    );
  }, 0);
  const total = measurement.loadsCount * booking.price_per_load + addOnsTotal;
  const categories = [
    { key: 'all', label: t('All') },
    ...Array.from(
      new Map(supplies.map((item) => [item.category, item.category_label])).entries(),
    ).map(([key, label]) => ({ key, label: localizeSystemText(label) })),
  ];
  const submit = async () => {
    if (submitting.current || busy) return;
    if (!measurement.validWeight) {
      setError(t('Weight must be between 0.5 and 100 kg.'));
      return;
    }
    submitting.current = true;
    setError('');
    try {
      await useStaffBookingStore.getState().confirmIntake(booking.id, {
        weight_kg: measurement.parsedWeight,
        loads_count: measurement.loadsCount,
        ...(!correction && addOnsEdited
          ? {
              items: Object.entries(items)
                .filter(([, qty]) => qty > 0)
                .map(([id, quantity]) => ({ supply_id: Number(id), quantity })),
            }
          : {}),
      });
      toast.success(t('Intake saved'));
      onClose();
    } catch {
      setError(
        useStaffBookingStore.getState().error ?? t('Unable to save intake. Please try again.'),
      );
    } finally {
      submitting.current = false;
    }
  };
  return (
    <BaseModal
      visible
      onClose={() => {
        if (!busy) onClose();
      }}
      variant="page-sheet"
      scrollable
      title={correction ? t('Correct intake') : t('Receive laundry')}
      eyebrow={booking.booking_code}
      footer={
        <View className="bg-white px-5 pb-6 pt-3 dark:bg-slate-900">
          <OperationNotice />
          <Text className="mb-2 text-lg font-black text-slate-900 dark:text-slate-100">
            {t('Total')}:{' '}
            {measurement.validWeight ? `₱${total.toFixed(2)}` : t('Pending after weighing')}
          </Text>
          <Button
            label={correction ? t('Save changes') : t('Confirm intake')}
            loading={busy}
            disabled={operationClosed || !measurement.validWeight || loadingSupplies}
            onPress={submit}
          />
        </View>
      }
    >
      <Text className="mb-1 text-base font-bold text-slate-900 dark:text-slate-100">
        {booking.customer_name}
      </Text>
      <Text className="mb-4 text-sm text-slate-500 dark:text-slate-400">
        {getServiceTypeLabel(booking.service_type)} · {getServiceModeLabel(booking.service_mode)}
      </Text>
      <MeasuredLoadsFields measurement={measurement} disabled={busy} />
      <Text className="mb-2 text-xs font-bold text-slate-500 dark:text-slate-400">
        {t('Requested add-ons')}
      </Text>
      {Object.entries(items)
        .filter(
          ([id, qty]) =>
            qty > 0 && !(booking.items ?? []).some((item) => item.supply_id === Number(id)),
        )
        .map(([id, qty]) => (
          <Text key={id} className="mb-1 text-sm text-slate-700 dark:text-slate-200">
            {supplies.find((item) => item.id === Number(id))?.name} × {qty}
          </Text>
        ))}
      {(booking.items ?? []).map((item) => (
        <View key={item.id} className="mb-1 flex-row flex-wrap items-center justify-between gap-2">
          <Text className="shrink text-sm text-slate-700 dark:text-slate-200">
            {item.supply_name} × {items[item.supply_id] ?? 0}
          </Text>
          {editAddOns && (
            <TouchableOpacity
              disabled={busy || !items[item.supply_id]}
              accessibilityLabel={t('Decrease quantity')}
              onPress={() => {
                setAddOnsEdited(true);
                setItems((current) => ({
                  ...current,
                  [item.supply_id]: Math.max(0, (current[item.supply_id] ?? 0) - 1),
                }));
              }}
              className="h-10 w-10 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800"
            >
              <Text>−</Text>
            </TouchableOpacity>
          )}
        </View>
      ))}
      {!correction && (
        <TouchableOpacity
          disabled={busy}
          onPress={() => {
            setLoadingSupplies(!editAddOns);
            setEditAddOns((value) => !value);
          }}
          className="my-3 py-2"
          accessibilityRole="button"
          accessibilityState={{ expanded: editAddOns }}
        >
          <Text className="font-bold text-sky-600 dark:text-sky-400">
            {t('Edit add-ons')} {editAddOns ? '−' : '+'}
          </Text>
        </TouchableOpacity>
      )}
      {editAddOns && (
        <IntakeSuppliesSelector
          isLoadingSupplies={loadingSupplies}
          selectedSupplies={items}
          selectedSuppliesCount={Object.values(items).reduce((sum, qty) => sum + qty, 0)}
          suppliesTotal={addOnsTotal}
          categories={categories}
          selectedCategory={category}
          onSelectCategory={setCategory}
          filteredSupplies={
            category === 'all' ? supplies : supplies.filter((item) => item.category === category)
          }
          onUpdateSupplyQty={(id, delta, stock) => {
            if (!busy) {
              setAddOnsEdited(true);
              setItems((current) => ({
                ...current,
                [id]: Math.max(
                  0,
                  delta < 0
                    ? (current[id] ?? 0) + delta
                    : Math.min(stock, (current[id] ?? 0) + delta),
                ),
              }));
            }
          }}
        />
      )}
      {error ? (
        <Text
          accessibilityLiveRegion="polite"
          className="my-3 text-sm text-rose-600 dark:text-rose-400"
        >
          {localizeSystemError(error)}
        </Text>
      ) : null}
    </BaseModal>
  );
}
