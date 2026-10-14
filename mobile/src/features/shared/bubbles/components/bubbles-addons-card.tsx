import { themeColor, useTheme } from '@/theme';
import { ActivityIndicator, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/localization';
import { useEffect, useState } from 'react';
import { supplyService } from '@/services/supply';
import { SupplyItem } from '@/types/supply';

interface BubblesAddonsCardProps {
  onSubmit: (message: string) => void;
  onClose: () => void;
}

export function BubblesAddonsCard({ onSubmit, onClose }: BubblesAddonsCardProps) {
  useTheme();
  const { t } = useTranslation();
  const [supplies, setSupplies] = useState<SupplyItem[]>([]);
  const [quantities, setQuantities] = useState<Record<number, number>>({});
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;

    supplyService
      .getSupplies()
      .then((items) => {
        if (active) setSupplies(items.filter((item) => item.stock > 0));
      })
      .catch(() => {
        if (active) setFailed(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [attempt]);

  const handleRetry = () => {
    setLoading(true);
    setFailed(false);
    setAttempt((current) => current + 1);
  };

  const updateQuantity = (item: SupplyItem, delta: number) => {
    setQuantities((current) => ({
      ...current,
      [item.id]: Math.max(0, Math.min(Math.floor(item.stock), (current[item.id] || 0) + delta)),
    }));
  };

  const selected = supplies.filter((item) => quantities[item.id] > 0);
  const total = selected.reduce(
    (sum, item) => sum + Number(item.unit_price) * quantities[item.id],
    0,
  );
  const message = t('For this booking, I want these optional add-ons: {items}.', {
    items: selected
      .map((item) => `${quantities[item.id]} x ${item.name} (supply ID: ${item.id})`)
      .join(', '),
  });

  return (
    <View className="mx-4 mb-2 rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-700 dark:bg-slate-900">
      <View className="mb-2 flex-row items-center justify-between">
        <Text className="text-sm font-bold text-slate-900 dark:text-slate-100">
          {t('Optional add-ons')}
        </Text>
        <TouchableOpacity
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={t('Close add-ons')}
          hitSlop={10}
        >
          <Feather name="x" size={18} color={themeColor('#64748B')} />
        </TouchableOpacity>
      </View>
      <Text className="mb-3 text-xs text-slate-500 dark:text-slate-400">
        {t('Choose extras or continue without them.')}
      </Text>
      {loading ? (
        <ActivityIndicator color={themeColor('#01B5E5')} />
      ) : failed ? (
        <View className="gap-2">
          <Text className="text-xs text-slate-500 dark:text-slate-400">
            {t('Could not load add-ons. You can still skip them.')}
          </Text>
          <Button label={t('Try again')} variant="outline" size="md" onPress={handleRetry} />
        </View>
      ) : (
        <ScrollView style={{ maxHeight: 180 }} keyboardShouldPersistTaps="handled">
          {supplies.length === 0 && (
            <Text className="py-2 text-xs text-slate-500 dark:text-slate-400">
              {t('No add-ons available right now.')}
            </Text>
          )}
          {supplies.map((item) => {
            const quantity = quantities[item.id] || 0;
            return (
              <View
                key={item.id}
                className="flex-row items-center gap-3 border-b border-slate-100 py-2 dark:border-slate-800"
              >
                <View className="flex-1">
                  <Text className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    {item.name}
                  </Text>
                  <Text className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    ₱{Number(item.unit_price).toFixed(2)} / {item.unit}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => updateQuantity(item, -1)}
                  disabled={quantity === 0}
                  accessibilityRole="button"
                  accessibilityLabel={`${t('Decrease quantity')}: ${item.name}`}
                  className="h-9 w-9 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800"
                >
                  <Feather
                    name="minus"
                    size={15}
                    color={themeColor(quantity === 0 ? '#CBD5E1' : '#475569')}
                  />
                </TouchableOpacity>
                <Text className="min-w-4 text-center text-xs font-bold">{quantity}</Text>
                <TouchableOpacity
                  onPress={() => updateQuantity(item, 1)}
                  disabled={quantity >= Math.floor(item.stock)}
                  accessibilityRole="button"
                  accessibilityLabel={`${t('Increase quantity')}: ${item.name}`}
                  className="h-9 w-9 items-center justify-center rounded-lg bg-primary-50 dark:bg-sky-950"
                >
                  <Feather
                    name="plus"
                    size={15}
                    color={themeColor(quantity >= Math.floor(item.stock) ? '#CBD5E1' : '#01B5E5')}
                  />
                </TouchableOpacity>
              </View>
            );
          })}
        </ScrollView>
      )}
      <View className="mt-3 gap-2">
        {selected.length > 0 && (
          <Button
            label={`${t('Use selected add-ons')} · ₱${total.toFixed(2)}`}
            size="md"
            onPress={() => onSubmit(message)}
          />
        )}
        <Button
          label={t('No add-ons')}
          variant="outline"
          size="md"
          onPress={() => onSubmit(t('No add-ons for this booking, please.'))}
        />
      </View>
    </View>
  );
}
