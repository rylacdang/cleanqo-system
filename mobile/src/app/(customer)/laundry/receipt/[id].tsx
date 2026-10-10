import { themeStyle, themeColor, themeBarStyle, useTheme } from '@/theme';
import { useTranslation } from '@/localization';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StatusBar,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Feather from '@expo/vector-icons/Feather';
import ViewShot, { captureRef, type ViewShotRef } from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import { Button } from '@/components/ui/button';
import { ReceiptSkeleton } from '@/components/ui/skeleton';
import { toast } from '@/components/ui/sonner';
import { ReceiptCard } from '@/features/customer/laundry';
import { useCustomerBookingStore } from '@/store/use-customer-booking-store';
import { Booking } from '@/types/booking';

/**
 * Standalone keepsake receipt for a completed or cancelled order.
 */
export default function CustomerOrderReceiptScreen() {
  useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const bookingId = Number(id);
  const insets = useSafeAreaInsets();

  const { selectedBooking, bookings, isLoading, isRefreshing, loadBooking } =
    useCustomerBookingStore();
  const shotRef = useRef<ViewShotRef>(null);
  const [isExporting, setIsExporting] = useState(false);

  // Load the receipt booking on mount.
  useEffect(() => {
    if (bookingId && Number.isFinite(bookingId)) {
      loadBooking(bookingId).catch(() => undefined);
    }
  }, [bookingId, loadBooking]);

  // Prefer the freshly loaded booking, fall back to the cached list.
  const booking: Booking | null = useMemo(() => {
    if (selectedBooking && selectedBooking.id === bookingId) {
      return selectedBooking;
    }
    const fromList = bookings.find((b) => b.id === bookingId);
    return fromList || selectedBooking || null;
  }, [selectedBooking, bookings, bookingId]);

  const handleDone = useCallback(() => {
    router.back();
  }, [router]);

  const handleRefresh = useCallback(() => {
    if (bookingId) {
      loadBooking(bookingId, { force: true }).catch(() => undefined);
    }
  }, [bookingId, loadBooking]);

  const handleBookAgain = useCallback(() => {
    router.push('/(customer)/(tabs)/laundry' as any);
  }, [router]);

  // Capture the receipt slip and open the system share sheet.
  const handleExport = useCallback(async () => {
    if (!shotRef.current || !booking || isExporting) return;

    setIsExporting(true);
    try {
      const uri = await captureRef(shotRef, {
        format: 'png',
        quality: 1,
        result: 'tmpfile',
      });
      const canShare = await Sharing.isAvailableAsync();
      if (!canShare) {
        toast.error(t('Sharing unavailable'), {
          description: t('Sharing is not available on this device.'),
        });
        return;
      }
      await Sharing.shareAsync(uri, {
        mimeType: 'image/png',
        dialogTitle: t('Receipt #{value1}', { value1: booking.booking_code }),
      });
    } catch (err) {
      toast.error(t('Export failed'), {
        description: err instanceof Error ? err.message : t('Could not export the receipt image.'),
      });
    } finally {
      setIsExporting(false);
    }
  }, [booking, isExporting, t]);

  if ((isLoading || isRefreshing) && !booking) {
    return (
      <SafeAreaView className="flex-1 bg-[#F8FAFC] dark:bg-[#020617]">
        <View className="flex-row items-center justify-between px-5 pb-2 pt-2">
          <View className="h-11 w-11 rounded-full bg-slate-100 dark:bg-slate-800" />
          <View className="items-center" style={{ gap: 6 }}>
            <View className="h-2.5 w-16 rounded-full bg-slate-100 dark:bg-slate-800" />
            <View className="h-4 w-28 rounded-full bg-slate-100 dark:bg-slate-800" />
          </View>
          <View className="h-11 w-11 rounded-full bg-slate-100 dark:bg-slate-800" />
        </View>
        <ReceiptSkeleton />
      </SafeAreaView>
    );
  }

  if (!booking) {
    return (
      <SafeAreaView className="flex-1 bg-[#F8FAFC] items-center justify-center px-6 dark:bg-[#020617]">
        <View className="h-16 w-16 items-center justify-center rounded-3xl border border-rose-200 bg-rose-50 dark:border-rose-800 dark:bg-rose-950">
          <Feather name="alert-circle" size={32} color={themeColor('#E11D48')} />
        </View>
        <Text className="mt-4 text-xl font-black text-slate-900 dark:text-slate-100">
          {t('Receipt Not Found')}
        </Text>
        <Text className="mt-1 text-center text-sm font-medium text-slate-500 dark:text-slate-400">
          {t('This order receipt could not be loaded or is not accessible.')}
        </Text>
        <Button
          label={t('Back to History')}
          variant="outline"
          size="md"
          className="mt-6"
          onPress={() => router.back()}
        />
      </SafeAreaView>
    );
  }

  return (
    <View
      className="flex-1 bg-[#F8FAFC] dark:bg-[#020617]"
      style={{ flex: 1, paddingTop: insets.top }}
    >
      <StatusBar barStyle={themeBarStyle('dark-content')} />

      {/* Top app bar */}
      <View className="flex-row items-center justify-between px-5 pt-2 pb-2">
        <TouchableOpacity
          onPress={() => router.back()}
          activeOpacity={0.7}
          className="h-11 w-11 items-center justify-center rounded-full bg-white border border-slate-200 dark:bg-slate-900 dark:border-slate-700"
        >
          <Feather name="arrow-left" size={20} color={themeColor('#0F172A')} />
        </TouchableOpacity>

        <View className="items-center">
          <Text className="text-[10px] font-black uppercase tracking-[1.5px] text-slate-400 dark:text-slate-400">
            {t('Order Receipt')}
          </Text>
          <Text className="text-base font-black text-slate-900 tracking-tight dark:text-slate-100">
            {booking.booking_code}
          </Text>
        </View>

        <TouchableOpacity
          onPress={handleExport}
          disabled={isExporting}
          activeOpacity={0.7}
          className="h-11 w-11 items-center justify-center rounded-full bg-white border border-slate-200 dark:bg-slate-900 dark:border-slate-700"
        >
          {isExporting ? (
            <ActivityIndicator size="small" color={themeColor('#0F172A')} />
          ) : (
            <Feather name="download" size={18} color={themeColor('#0F172A')} />
          )}
        </TouchableOpacity>
      </View>

      <ScrollView
        className="flex-1"
        style={{ flex: 1, flexShrink: 1 }}
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: 'center',
          paddingBottom: 96,
        }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isLoading || isRefreshing}
            onRefresh={handleRefresh}
            tintColor={themeColor('#01B5E5')}
            colors={['#01B5E5']}
            progressBackgroundColor={themeColor('#FFFFFF', 'background')}
          />
        }
      >
        {/* Solid backdrop so the exported image has no transparent edges */}
        <ViewShot
          ref={shotRef}
          options={{ format: 'png', quality: 1 }}
          style={themeStyle({ backgroundColor: '#F8FAFC', paddingTop: 24, paddingBottom: 24 })}
        >
          <ReceiptCard booking={booking} onDone={handleDone} onBookAgain={handleBookAgain} />
        </ViewShot>
      </ScrollView>
    </View>
  );
}
