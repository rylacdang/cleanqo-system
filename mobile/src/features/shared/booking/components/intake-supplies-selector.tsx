import { themeKeyboardAppearance, themeStyle, themeColor, useTheme } from '@/theme';
import { useTranslation } from '@/localization';
import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { shadows } from '@/constants/shadows';
import { BookingSupplyOption } from '@/types/booking';

export interface IntakeSuppliesSelectorProps {
  isLoadingSupplies: boolean;
  selectedSupplies: Record<number, number>;
  selectedSuppliesCount: number;
  suppliesTotal: number;
  categories: { key: string; label: string }[];
  selectedCategory: string;
  onSelectCategory: (cat: string) => void;
  filteredSupplies: BookingSupplyOption[];
  onUpdateSupplyQty: (supplyId: number, delta: number, maxStock: number) => void;
}

interface SupplyItemRowProps {
  item: BookingSupplyOption;
  qty: number;
  onUpdateQty: (supplyId: number, delta: number, maxStock: number) => void;
}

const SupplyItemRow = React.memo(
  function SupplyItemRow({ item, qty, onUpdateQty }: SupplyItemRowProps) {
    useTheme();
    const { t } = useTranslation();
    const isMax = qty >= item.stock;

    return (
      <View
        className={`flex-row items-center justify-between rounded-xl p-2.5 border ${
          qty > 0
            ? 'border-primary/40 bg-sky-50/40 dark:bg-sky-950/40'
            : 'border-slate-100 bg-slate-50/50 dark:border-slate-800 dark:bg-slate-950/50'
        }`}
      >
        <View className="flex-1 mr-2">
          <Text className="text-xs font-bold text-slate-800 dark:text-slate-200" numberOfLines={1}>
            {item.name}
          </Text>
          <View className="flex-row items-center mt-0.5">
            <Text className="text-xs font-black text-primary">₱{item.unit_price.toFixed(2)}</Text>
            <Text className="text-[10px] text-slate-400 ml-1.5 dark:text-slate-400">
              • {item.stock} {t('in stock')}
            </Text>
          </View>
        </View>

        {/* Stepper Controls */}
        <View
          className="flex-row items-center rounded-xl bg-white border border-slate-200 p-0.5 dark:bg-slate-900 dark:border-slate-700"
          style={themeStyle(shadows.compact)}
        >
          <TouchableOpacity
            activeOpacity={0.7}
            disabled={qty === 0}
            onPress={() => onUpdateQty(item.id, -1, item.stock)}
            className={`h-7 w-7 items-center justify-center rounded-lg ${
              qty === 0 ? 'opacity-30' : 'bg-slate-100 dark:bg-slate-800'
            }`}
          >
            <Feather name="minus" size={12} color={themeColor('#334155')} />
          </TouchableOpacity>

          <View className="min-w-[26px] items-center justify-center px-1">
            <Text
              className={`text-xs font-black ${qty > 0 ? 'text-primary' : 'text-slate-400 dark:text-slate-400'}`}
            >
              {qty}
            </Text>
          </View>

          <TouchableOpacity
            activeOpacity={0.7}
            disabled={isMax}
            onPress={() => onUpdateQty(item.id, 1, item.stock)}
            className={`h-7 w-7 items-center justify-center rounded-lg ${
              isMax ? 'opacity-30' : 'bg-primary'
            }`}
          >
            <Feather name="plus" size={12} color={themeColor(isMax ? '#334155' : '#FFFFFF')} />
          </TouchableOpacity>
        </View>
      </View>
    );
  },
  (prev, next) => {
    useTheme();
    return (
      prev.qty === next.qty &&
      prev.item.id === next.item.id &&
      prev.item.stock === next.item.stock &&
      prev.item.unit_price === next.item.unit_price &&
      prev.onUpdateQty === next.onUpdateQty
    );
  },
);

const INITIAL_DISPLAY_LIMIT = 12;

export const IntakeSuppliesSelector = React.memo(function IntakeSuppliesSelector({
  isLoadingSupplies,
  selectedSupplies,
  selectedSuppliesCount,
  suppliesTotal,
  categories,
  selectedCategory,
  onSelectCategory,
  filteredSupplies,
  onUpdateSupplyQty,
}: IntakeSuppliesSelectorProps) {
  useTheme();
  const { t } = useTranslation();
  const [isExpanded, setIsExpanded] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAll, setShowAll] = useState(false);

  const toggleExpand = useCallback(() => {
    setIsExpanded((prev) => !prev);
  }, []);

  const searchedSupplies = useMemo(() => {
    if (!searchQuery.trim()) return filteredSupplies;
    const query = searchQuery.toLowerCase().trim();
    return filteredSupplies.filter((item) => item.name.toLowerCase().includes(query));
  }, [filteredSupplies, searchQuery]);

  const isSearching = searchQuery.trim().length > 0;
  const isFiltered = selectedCategory !== 'all' || isSearching;

  const displayedSupplies = useMemo(() => {
    if (isFiltered || showAll) {
      return searchedSupplies;
    }
    return searchedSupplies.slice(0, INITIAL_DISPLAY_LIMIT);
  }, [searchedSupplies, isFiltered, showAll]);

  return (
    <View
      className="rounded-[22px] bg-white p-4 border border-slate-100 mb-3 dark:bg-slate-900 dark:border-slate-800"
      style={themeStyle(shadows.card)}
    >
      {/* Header / Drawer Toggle */}
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={toggleExpand}
        className="flex-row items-center justify-between"
      >
        <View className="flex-row items-center flex-1 pr-2">
          <View className="h-8 w-8 items-center justify-center rounded-xl bg-sky-50 border border-sky-100 mr-2.5 dark:bg-sky-950 dark:border-sky-800">
            <Feather name="shopping-bag" size={15} color={themeColor('#01B5E5')} />
          </View>
          <View className="flex-1">
            <View className="flex-row items-center">
              <Text className="text-xs font-bold text-slate-700 dark:text-slate-200">
                {t('Detergents & Supplies')}
              </Text>
              {selectedSuppliesCount > 0 ? (
                <View className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 dark:bg-emerald-900">
                  <Text className="text-[10px] font-black text-emerald-800 dark:text-emerald-300">
                    {selectedSuppliesCount} {t('added (+₱')}
                    {suppliesTotal.toFixed(2)})
                  </Text>
                </View>
              ) : (
                <Text className="text-[10px] text-slate-400 font-medium ml-1.5 dark:text-slate-400">
                  {t('(Optional)')}
                </Text>
              )}
            </View>
            <Text className="text-[11px] text-slate-400 mt-0.5 dark:text-slate-400">
              {selectedSuppliesCount > 0
                ? t('{value1} retail item{value2} added to bill', {
                    value1: selectedSuppliesCount,
                    value2: selectedSuppliesCount > 1 ? 's' : '',
                  })
                : t('Single-serve scoops, sachets & softeners')}
            </Text>
          </View>
        </View>

        <View className="h-7 w-7 items-center justify-center rounded-full bg-slate-50 border border-slate-200 dark:bg-slate-950 dark:border-slate-700">
          <Feather
            name={isExpanded ? 'chevron-up' : 'chevron-down'}
            size={14}
            color={themeColor('#475569')}
          />
        </View>
      </TouchableOpacity>

      {/* Mount add-on controls only when the section is expanded. */}
      {isExpanded && (
        <View className="mt-3.5 border-t border-slate-100 pt-3 dark:border-slate-800">
          {/* Quick Search Input (Enlarged & Prominent) */}
          <View className="flex-row items-center rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-3 mb-3 dark:border-slate-700 dark:bg-slate-950">
            <Feather name="search" size={17} color={themeColor('#01B5E5')} />
            <TextInput
              keyboardAppearance={themeKeyboardAppearance()}
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder={t('Search detergent, softener, bleach...')}
              placeholderTextColor={themeColor('#94A3B8')}
              className="ml-2.5 flex-1 text-sm font-semibold text-slate-800 p-0 dark:text-slate-200"
              autoCorrect={false}
              clearButtonMode="while-editing"
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity
                onPress={() => setSearchQuery('')}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                className="h-6 w-6 items-center justify-center rounded-full bg-slate-200 dark:bg-slate-700"
              >
                <Feather name="x" size={13} color={themeColor('#475569')} />
              </TouchableOpacity>
            )}
          </View>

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
                    onPress={() => {
                      onSelectCategory(cat.key);
                      setShowAll(false);
                    }}
                    className={`rounded-full px-3 py-1 border ${
                      isCatSelected
                        ? 'bg-primary border-primary'
                        : 'bg-slate-50 border-slate-200 dark:bg-slate-950 dark:border-slate-700'
                    }`}
                  >
                    <Text
                      className={`text-[11px] font-bold ${
                        isCatSelected ? 'text-white' : 'text-slate-600 dark:text-slate-300'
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
              <ActivityIndicator size="small" color={themeColor('#01B5E5')} />
              <Text className="text-xs text-slate-400 mt-2 dark:text-slate-400">
                {t('Loading inventory...')}
              </Text>
            </View>
          ) : displayedSupplies.length === 0 ? (
            <View className="py-4 items-center">
              <Text className="text-xs text-slate-400 dark:text-slate-400">
                {searchQuery
                  ? t('No matching supplies found.')
                  : t('No supplies in this category.')}
              </Text>
            </View>
          ) : (
            <View className="gap-2">
              {displayedSupplies.map((item) => (
                <SupplyItemRow
                  key={item.id}
                  item={item}
                  qty={selectedSupplies[item.id] || 0}
                  onUpdateQty={onUpdateSupplyQty}
                />
              ))}

              {/* Show All / Show Less Toggle Button (when list is large) */}
              {!isFiltered && searchedSupplies.length > INITIAL_DISPLAY_LIMIT && (
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => setShowAll((prev) => !prev)}
                  className="py-2.5 items-center justify-center rounded-xl bg-slate-50 border border-slate-200 mt-1 dark:bg-slate-950 dark:border-slate-700"
                >
                  <Text className="text-xs font-black text-primary">
                    {showAll
                      ? t('Show less')
                      : t('Show all items ({value1} more)', {
                          value1: searchedSupplies.length - INITIAL_DISPLAY_LIMIT,
                        })}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>
      )}
    </View>
  );
});
