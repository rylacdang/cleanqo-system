import React, { useCallback, useState } from 'react';
import {
  Alert,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import Feather from '@expo/vector-icons/Feather';
import { useFocusEffect, useRouter } from 'expo-router';

import { shadows } from '@/constants/shadows';
import { useAuthStore } from '@/store/use-auth-store';
import { useCustomerBookingStore } from '@/store/use-customer-booking-store';
import { BookingServiceType } from '@/types/booking';
import { CustomerBookingModal } from '@/features/customer-booking';

const CUSTOMER_MASCOT = require('../../../../assets/images/mascots/side-angle-pose.avif');

interface QuickLink {
  id: string;
  title: string;
  description: string;
  icon: keyof typeof Feather.glyphMap;
  backgroundColor: string;
  iconColor: string;
  onPress: () => void;
}

const BOOKING_SERVICES: {
  id: string;
  label: string;
  serviceType: BookingServiceType;
  price: string;
  icon: keyof typeof Feather.glyphMap;
  color: string;
  backgroundColor: string;
}[] = [
  {
    id: 'wash',
    label: 'Wash',
    serviceType: 'wash',
    price: '₱80 / load',
    icon: 'droplet',
    color: '#0284A8',
    backgroundColor: '#E0F7FC',
  },
  {
    id: 'dry',
    label: 'Dry',
    serviceType: 'dry',
    price: '₱80 / load',
    icon: 'wind',
    color: '#B45309',
    backgroundColor: '#FFF4D6',
  },
  {
    id: 'wash-dry',
    label: 'Wash & Dry',
    serviceType: 'wash_and_dry',
    price: '₱160 / load',
    icon: 'refresh-cw',
    color: '#0F766E',
    backgroundColor: '#DDF8EE',
  },
  {
    id: 'wash-dry-fold',
    label: 'Wash, Dry & Fold',
    serviceType: 'wash_and_dry_and_fold',
    price: '₱275 / load',
    icon: 'layers',
    color: '#6D28D9',
    backgroundColor: '#F1ECFF',
  },
];

export default function CustomerHomeScreen() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const { activeBooking, loadBookings } = useCustomerBookingStore();
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [selectedServiceType, setSelectedServiceType] =
    useState<BookingServiceType>('wash_and_dry_and_fold');
  const customerName = user?.name || 'Jeno';
  const firstName = customerName.split(' ')[0];

  const getInitials = (name?: string | null) => {
    if (!name) return 'JE';
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  const getGreeting = () => {
    const currentHour = new Date().getHours();
    if (currentHour < 12) {
      return 'Good morning';
    }
    if (currentHour < 18) {
      return 'Good afternoon';
    }
    return 'Good evening';
  };

  const initials = getInitials(customerName);
  const greeting = getGreeting();

  useFocusEffect(
    useCallback(() => {
      loadBookings().catch(() => undefined);
    }, [loadBookings]),
  );

  const quickLinks: QuickLink[] = [
    {
      id: 'laundry',
      title: 'My laundry',
      description: 'Track an active order',
      icon: 'inbox',
      backgroundColor: '#E0F7FC',
      iconColor: '#0284A8',
      onPress: () => router.push('/(customer)/(tabs)/laundry'),
    },
    {
      id: 'history',
      title: 'Order history',
      description: 'See your past visits',
      icon: 'clock',
      backgroundColor: '#F1ECFF',
      iconColor: '#7352C7',
      onPress: () => router.push('/(customer)/(tabs)/history'),
    },
  ];

  const handleBookingPress = (serviceType?: BookingServiceType) => {
    setSelectedServiceType(serviceType ?? 'wash_and_dry_and_fold');
    setIsBookingModalOpen(true);
  };

  return (
    <SafeAreaView className="flex-1 bg-[#F4F6F9]" edges={['top']}>
      <StatusBar barStyle="dark-content" />

      <ScrollView
        className="flex-1"
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Top header: avatar + greeting + name on left; search and notification bell on right (matching sogon.png) */}
        <View className="flex-row items-center justify-between px-5 pt-3 pb-3">
          {/* Left: Avatar + Greeting & Name */}
          <View className="flex-row items-center gap-3">
            <TouchableOpacity
              accessibilityLabel="Open profile"
              onPress={() => router.push('/(customer)/(tabs)/profile')}
              activeOpacity={0.8}
              style={styles.headerAvatar}
            >
              <Text style={styles.headerAvatarText}>{initials}</Text>
            </TouchableOpacity>

            <View className="justify-center">
              <Text style={styles.headerGreetingText}>{greeting}</Text>
              <Text style={styles.headerNameText}>{firstName}</Text>
            </View>
          </View>

          {/* Right: Notification Action Button */}
          <TouchableOpacity
            accessibilityLabel="Notifications"
            onPress={() =>
              Alert.alert(
                'Notifications',
                'You have 4 updates on your recent and in-progress laundry orders.',
              )
            }
            activeOpacity={0.8}
            style={styles.headerActionButton}
          >
            <Feather name="bell" size={19} color="#475569" />
            <View style={styles.notificationBadge}>
              <Text style={styles.notificationBadgeText}>4</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Hero banner card */}
        <View className="px-5 pt-8">
          <View style={styles.heroCard}>
            {/* Right: Prominent 3D Mascot Illustration */}
            <View style={styles.heroMascotPopout} pointerEvents="none">
              <View style={styles.heroMascotBodyClip}>
                <Image
                  source={CUSTOMER_MASCOT}
                  accessibilityLabel="Cleanqo mascot holding fresh laundry"
                  style={[styles.heroMascotImage, styles.heroMascotBodyImage]}
                  contentFit="contain"
                />
              </View>
            </View>

            {/* Left: Customer booking details and primary action */}
            <View style={styles.heroContentRight}>
              <Text className="text-[17px] font-black text-white leading-tight">
                Fresh clothes,{'\n'}less effort
              </Text>
              <Text className="text-xs font-semibold text-white/90 mt-1">
                Drop off your laundry and relax.
              </Text>

              <TouchableOpacity
                onPress={() => handleBookingPress()}
                activeOpacity={0.85}
                style={styles.heroButton}
              >
                <Text style={styles.heroButtonText}>Book a Service</Text>
                <View style={styles.heroButtonArrowCircle}>
                  <Feather name="arrow-right" size={11} color="#020617" />
                </View>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Dynamic status card */}
        <View className="px-5 pt-5">
          <TouchableOpacity
            activeOpacity={0.82}
            onPress={() => router.push('/(customer)/(tabs)/laundry')}
            style={[styles.statusCard, shadows.card]}
          >
            {activeBooking ? (
              <>
                <View
                  style={[
                    styles.statusIcon,
                    {
                      backgroundColor: activeBooking.status === 'pending' ? '#FEF3C7' : '#E0F2FE',
                    },
                  ]}
                >
                  <Feather
                    name={activeBooking.status === 'pending' ? 'clock' : 'refresh-cw'}
                    size={18}
                    color={activeBooking.status === 'pending' ? '#D97706' : '#0284C7'}
                  />
                </View>
                <View className="flex-1 ml-3">
                  <View className="flex-row items-center gap-1.5">
                    <Text className="text-sm font-extrabold text-slate-900" numberOfLines={1}>
                      {activeBooking.service_type_label}
                    </Text>
                    <View className="rounded-full bg-cyan-50 px-2 py-0.5 border border-cyan-100 shrink-0">
                      <Text className="text-[10px] font-extrabold text-cyan-800">
                        {activeBooking.status_label}
                      </Text>
                    </View>
                  </View>
                  <Text className="text-xs font-medium text-slate-500 mt-0.5" numberOfLines={1}>
                    Order #{activeBooking.booking_code} • Tap to track progress
                  </Text>
                </View>
              </>
            ) : (
              <>
                <View style={styles.statusIcon}>
                  <Feather name="check-circle" size={18} color="#0F9F78" />
                </View>
                <View className="flex-1 ml-3">
                  <Text className="text-sm font-extrabold text-slate-900">Nothing in progress</Text>
                  <Text className="text-xs font-medium text-slate-500 mt-0.5">
                    Your next clean load will show here.
                  </Text>
                </View>
              </>
            )}
            <Feather name="chevron-right" size={18} color="#94A3B8" />
          </TouchableOpacity>
        </View>

        {/* Quick booking actions */}
        <View className="px-5 pt-6">
          <Text className="text-xl font-black text-slate-900 tracking-tight">Book a service</Text>
          <Text className="text-xs font-medium text-slate-500 mt-1 mb-3">
            Choose what your laundry needs
          </Text>

          <View className="flex-row flex-wrap gap-3">
            {BOOKING_SERVICES.map((service) => (
              <TouchableOpacity
                key={service.id}
                onPress={() => handleBookingPress(service.serviceType)}
                activeOpacity={0.84}
                style={[styles.serviceCard, shadows.card]}
              >
                <View style={[styles.serviceIcon, { backgroundColor: service.backgroundColor }]}>
                  <Feather name={service.icon} size={16} color={service.color} />
                </View>
                <Text className="text-xs font-extrabold text-slate-900 mt-2.5">
                  {service.label}
                </Text>
                <Text className="text-[11px] font-bold text-cyan-700 mt-1">{service.price}</Text>
                <Feather
                  name="arrow-up-right"
                  size={13}
                  color="#94A3B8"
                  style={styles.serviceArrow}
                />
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Two shortcuts keep the first screen scannable */}
        <View className="px-5 pt-6">
          <View className="flex-row items-end justify-between mb-3">
            <View>
              <Text className="text-xl font-black text-slate-900 tracking-tight">
                Your shortcuts
              </Text>
              <Text className="text-xs font-medium text-slate-500 mt-1">
                The things you use most
              </Text>
            </View>
            <TouchableOpacity
              accessibilityLabel="Open profile"
              onPress={() => router.push('/(customer)/(tabs)/profile')}
              activeOpacity={0.7}
            >
              <Feather name="more-horizontal" size={21} color="#94A3B8" />
            </TouchableOpacity>
          </View>

          <View className="flex-row gap-3">
            {quickLinks.map((link) => (
              <TouchableOpacity
                key={link.id}
                onPress={link.onPress}
                activeOpacity={0.84}
                style={[styles.quickLinkCard, shadows.card]}
              >
                <View style={[styles.quickLinkIcon, { backgroundColor: link.backgroundColor }]}>
                  <Feather name={link.icon} size={17} color={link.iconColor} />
                </View>
                <Text className="text-sm font-extrabold text-slate-900 mt-3">{link.title}</Text>
                <Text className="text-[11px] font-medium text-slate-500 mt-1 leading-4">
                  {link.description}
                </Text>
                <View className="flex-row items-center mt-3">
                  <Text className="text-[11px] font-extrabold text-cyan-700">Open</Text>
                  <Feather
                    name="arrow-up-right"
                    size={12}
                    color="#0E7490"
                    style={{ marginLeft: 4 }}
                  />
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <TouchableOpacity
          onPress={() => router.push('/(customer)/(tabs)/bubbles')}
          activeOpacity={0.82}
          style={[styles.bubblesHint, shadows.card]}
        >
          <View style={styles.bubblesIcon}>
            <Feather name="message-circle" size={17} color="#6D28D9" />
          </View>
          <View className="flex-1 ml-3">
            <Text className="text-sm font-extrabold text-slate-900">Need a little help?</Text>
            <Text className="text-xs font-medium text-slate-500 mt-0.5">
              Ask Bubbles anything about your laundry.
            </Text>
          </View>
          <Feather name="chevron-right" size={18} color="#94A3B8" />
        </TouchableOpacity>
      </ScrollView>

      <CustomerBookingModal
        visible={isBookingModalOpen}
        initialServiceType={selectedServiceType}
        onClose={() => setIsBookingModalOpen(false)}
        onSuccess={() => router.push('/(customer)/(tabs)/laundry')}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingBottom: 120,
  },
  headerAvatar: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#E0F2FE',
    borderWidth: 1,
    borderColor: '#BAE6FD',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerAvatarText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0284C7',
    letterSpacing: 0.5,
  },
  headerGreetingText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#64748B',
    marginBottom: 1,
  },
  headerNameText: {
    fontSize: 17,
    fontWeight: '900',
    color: '#0F172A',
    letterSpacing: -0.3,
  },
  headerActionButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
    position: 'relative',
  },
  notificationBadge: {
    position: 'absolute',
    top: -3,
    right: -3,
    minWidth: 17,
    height: 17,
    borderRadius: 8.5,
    backgroundColor: '#01B5E5',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  notificationBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '900',
    lineHeight: 11,
  },
  heroCard: {
    backgroundColor: '#01B5E5',
    borderRadius: 26,
    paddingTop: 14,
    paddingBottom: 8,
    paddingHorizontal: 22,
    minHeight: 132,
    position: 'relative',
    shadowColor: '#01B5E5',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 2,
    justifyContent: 'center',
    overflow: 'visible',
  },
  heroMascotPopout: {
    position: 'absolute',
    right: -28,
    top: -74,
    bottom: 0,
    width: 245,
    justifyContent: 'flex-end',
    alignItems: 'center',
    zIndex: 10,
  },
  heroMascotBodyClip: {
    position: 'absolute',
    // The mascot itself is offset right, but its visible crop must end at the card edge.
    left: 0,
    right: 28,
    top: 0,
    bottom: 0,
    overflow: 'hidden',
  },
  heroMascotImage: {
    position: 'absolute',
    right: -96,
    top: 0,
    width: 350,
    height: 350,
  },
  heroMascotBodyImage: {
    top: -50,
  },
  heroContentRight: {
    marginRight: 176,
    justifyContent: 'center',
    zIndex: 5,
  },
  heroButton: {
    backgroundColor: '#020617', // Slate 950 matching web dashboard CTA
    paddingLeft: 14,
    paddingRight: 6,
    paddingVertical: 6,
    borderRadius: 20,
    alignSelf: 'flex-start',
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  heroButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  heroButtonArrowCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusCard: {
    minHeight: 68,
    borderRadius: 21,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E7EEF2',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
  },
  statusIcon: {
    width: 36,
    height: 36,
    borderRadius: 13,
    backgroundColor: '#DDF8EE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickLinkCard: {
    flex: 1,
    minHeight: 154,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E7EEF2',
    padding: 14,
  },
  quickLinkIcon: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bubblesHint: {
    marginHorizontal: 20,
    marginTop: 16,
    borderRadius: 21,
    backgroundColor: '#F3EEFF',
    borderWidth: 1,
    borderColor: '#E4D9FF',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  serviceCard: {
    width: '48%',
    minHeight: 92,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E7EEF2',
    padding: 12,
    position: 'relative',
  },
  serviceIcon: {
    width: 31,
    height: 31,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  serviceArrow: {
    position: 'absolute',
    right: 12,
    top: 13,
  },
  bubblesIcon: {
    width: 36,
    height: 36,
    borderRadius: 13,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
