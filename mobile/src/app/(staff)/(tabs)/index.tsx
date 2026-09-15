import React, { useState } from 'react';
import {
  Alert,
  RefreshControl,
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
import { shadows } from '@/constants/shadows';
import { useRouter } from 'expo-router';
import { useAuthStore } from '@/store/use-auth-store';

const MASCOT_FRONTAL = require('../../../../assets/images/mascots/frontal-standing-post.avif');

interface BayStatusItem {
  id: string;
  label: string;
  count: string;
  sub: string;
  icon: keyof typeof Feather.glyphMap;
  color: string;
  bgColor: string;
  borderColor: string;
}

interface StaffTaskItem {
  id: string;
  ticketNo: string;
  title: string;
  customer: string;
  serviceType: string;
  weightOrPieces: string;
  bay: string;
  status: 'In Wash' | 'Drying' | 'Ready for Pickup';
  statusColor: string;
  bgColor: string;
}

const BAY_STATUSES: BayStatusItem[] = [
  {
    id: 'washers',
    label: 'Washers',
    count: '4/6',
    sub: 'Running',
    icon: 'disc',
    color: '#0284C7',
    bgColor: '#E0F2FE',
    borderColor: '#BAE6FD',
  },
  {
    id: 'dryers',
    label: 'Dryers',
    count: '3/4',
    sub: 'Active',
    icon: 'wind',
    color: '#D97706',
    bgColor: '#FEF3C7',
    borderColor: '#FDE68A',
  },
  {
    id: 'folding',
    label: 'Folding',
    count: '5 Done',
    sub: 'Ready',
    icon: 'check-circle',
    color: '#10B981',
    bgColor: '#D1FAE5',
    borderColor: '#A7F3D0',
  },
];

const RECENT_BATCHES: StaffTaskItem[] = [
  {
    id: 'b1',
    ticketNo: 'CQ-1081',
    title: 'Wash, Dry & Fold Intake',
    customer: 'Elena Rostova',
    serviceType: 'Wash & Fold',
    weightOrPieces: '8.4 KG Garments',
    bay: 'Washer Bay 01',
    status: 'In Wash',
    statusColor: '#0284C7',
    bgColor: '#E0F2FE',
  },
  {
    id: 'b2',
    ticketNo: 'CQ-1082',
    title: 'Dry Cleaning & Steam Press',
    customer: 'Marcus Vance',
    serviceType: 'Dry Cleaning',
    weightOrPieces: '3 Pcs Business Suits',
    bay: 'Dryer Bay 01',
    status: 'Drying',
    statusColor: '#D97706',
    bgColor: '#FEF3C7',
  },
  {
    id: 'b3',
    ticketNo: 'CQ-1083',
    title: 'Comforter & Linens Sanitizing',
    customer: 'Gabriel Santos',
    serviceType: 'Heavy Wash',
    weightOrPieces: '12.0 KG Beddings',
    bay: 'Folding Station',
    status: 'Ready for Pickup',
    statusColor: '#10B981',
    bgColor: '#D1FAE5',
  },
];

export default function StaffHomeScreen() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = () => {
    setRefreshing(true);
    setTimeout(() => {
      setRefreshing(false);
    }, 600);
  };

  const staffName = user?.name || 'Sandra Alex';
  const firstName = staffName.split(' ')[0];

  const getInitials = (name?: string | null) => {
    if (!name) return 'SA';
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

  const initials = getInitials(staffName);
  const greeting = getGreeting();

  return (
    <SafeAreaView className="flex-1 bg-[#F4F6F9]" edges={['top']}>
      <StatusBar barStyle="dark-content" />

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 115 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#01B5E5"
            colors={['#01B5E5']}
          />
        }
      >
        {/* Top header: avatar + greeting + name on left; search and notification bell on right (matching sogon.png) */}
        <View className="flex-row items-center justify-between px-5 pt-3 pb-3">
          {/* Left: Avatar + Greeting & Name */}
          <View className="flex-row items-center gap-3">
            <TouchableOpacity
              accessibilityLabel="Open staff profile"
              onPress={() => router.push('/(staff)/(tabs)/profile')}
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
            accessibilityLabel="Station notifications"
            onPress={() =>
              Alert.alert(
                'Notifications',
                'You have 4 active updates across station washers and intake queues.',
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
            {/* Left: Prominent 3D Mascot Illustration */}
            <View style={styles.heroMascotPopout}>
              {/* Keep the body inside the card while allowing the head to break past its top edge. */}
              <View style={styles.heroMascotBodyClip} pointerEvents="none">
                <Image
                  source={MASCOT_FRONTAL}
                  accessibilityLabel="Cleanqo staff mascot"
                  style={[styles.heroMascotImage, styles.heroMascotBodyImage]}
                  contentFit="contain"
                />
              </View>
            </View>

            {/* Right: Operational Details & "See Bookings" Button */}
            <View style={styles.heroContentRight}>
              <Text className="text-[17px] font-black text-white leading-tight">
                {"Today's Booking Queue"}
              </Text>
              <Text className="text-xs font-semibold text-white/90 mt-1">
                18 bookings • 184.5 KG processed
              </Text>

              {/* Action Button (Matching Web Dashboard Hero CTA) */}
              <TouchableOpacity
                onPress={() => router.push('/bookings')}
                activeOpacity={0.85}
                style={styles.heroButton}
              >
                <Text style={styles.heroButtonText}>View Bookings</Text>
                <View style={styles.heroButtonArrowCircle}>
                  <Feather name="arrow-right" size={11} color="#020617" />
                </View>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Machine bay status capsules */}
        <View className="px-5 pt-4">
          <View className="flex-row gap-2.5">
            {BAY_STATUSES.map((bay) => (
              <TouchableOpacity
                key={bay.id}
                onPress={() =>
                  Alert.alert(
                    bay.label,
                    `${bay.count} (${bay.sub}) currently at Holy Spirit Branch.`,
                  )
                }
                activeOpacity={0.8}
                style={styles.bayStatusCard}
              >
                {/* Top-Left Icon Badge */}
                <View
                  className="h-8 w-8 rounded-xl items-center justify-center"
                  style={{ backgroundColor: bay.bgColor }}
                >
                  <Feather name={bay.icon} size={16} color={bay.color} />
                </View>

                {/* Big Metric Number */}
                <Text className="text-[19px] font-black text-slate-900 tracking-tight mt-3 mb-0.5">
                  {bay.count}
                </Text>

                {/* Subtitle Label */}
                <Text className="text-xs font-semibold text-slate-400">{bay.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Operations bento group header */}
        <View className="px-5 pt-5 pb-2">
          <Text className="text-xl font-black text-slate-900 tracking-tight">Operations Hub</Text>
        </View>

        {/* Operations bento grid */}
        <View className="px-5 pt-1.5">
          <View className="flex-row gap-3">
            {/* Left column: heavy wash cycle card */}
            <TouchableOpacity
              activeOpacity={0.9}
              onPress={() =>
                Alert.alert(
                  'Heavy Eco Rinse & High Spin',
                  'Ticket: CQ-1081\nCustomer: Elena Rostova\nSchedule: 25 Nov. • 14:00-15:00\nBay: Washer Bay 01 (15 KG)\nCycle: 40°C Warm • 8.4 KG Garments',
                )
              }
              style={styles.leftBentoCard}
            >
              {/* Badge Pill */}
              <View style={styles.badgePillMint}>
                <Text style={styles.badgePillMintText}>Wash & Rinse</Text>
              </View>

              {/* Title & Laundry Details */}
              <View className="mt-3.5">
                <Text className="text-lg font-black text-teal-950 leading-tight">
                  Heavy Eco{'\n'}Rinse & Spin
                </Text>
                <Text className="text-xs font-semibold text-teal-800/80 mt-2">25 Nov.</Text>
                <Text className="text-xs font-semibold text-teal-800/80 mt-0.5">14:00-15:00</Text>
                <Text className="text-xs font-bold text-teal-950 mt-1">Washer Bay 01</Text>
              </View>

              {/* Bottom: Customer Info */}
              <View className="flex-row items-center gap-2.5 mt-5 pt-3 border-t border-teal-900/10">
                <View
                  className="h-9 w-9 rounded-full bg-white items-center justify-center border border-teal-200"
                  style={shadows.compact}
                >
                  <Text className="text-xs font-black text-teal-800">ER</Text>
                </View>
                <View>
                  <Text className="text-[10px] font-semibold text-teal-700">Customer</Text>
                  <Text className="text-xs font-black text-teal-950">Elena Rostova</Text>
                </View>
              </View>
            </TouchableOpacity>

            {/* Right column: stacked machine availability and quick action cards */}
            <View style={styles.rightColumnContainer}>
              {/* Top Right Card: Pastel Sky Blue (Live 10 Combo Machines Availability) */}
              <TouchableOpacity
                activeOpacity={0.9}
                onPress={() =>
                  Alert.alert(
                    'Machine Bay Availability',
                    'Branch: Holy Spirit Branch\nTotal: 10 Combo (Wash & Dry) Units\n\n• 4 Bays Available (Ready for intake)\n• 6 Bays In-Use (Wash & Dry cycle)\n• 0 Under Maintenance',
                  )
                }
                style={styles.topRightBentoCard}
              >
                <View className="flex-row items-center justify-between mb-2">
                  {/* Badge Pill */}
                  <View style={styles.badgePillCool}>
                    <Text style={styles.badgePillCoolText}>10 Combo Bays</Text>
                  </View>

                  {/* Washer/Dryer Drum Graphic Element */}
                  <View
                    className="w-8 h-8 rounded-xl bg-sky-200/70 items-center justify-center"
                    style={shadows.compact}
                  >
                    <Feather name="disc" size={16} color="#0284C7" />
                  </View>
                </View>

                {/* Title & Timing */}
                <Text className="text-base font-black text-slate-900 leading-tight">
                  4 Available{'\n'}Bays
                </Text>
                <Text className="text-[11px] font-semibold text-slate-800/80 mt-1.5">
                  6 In-Use (Wash & Dry)
                </Text>
                <Text className="text-[11px] font-semibold text-slate-800/80">10 Units Total</Text>
                <Text className="text-[11px] font-bold text-slate-900 mt-0.5">Ready for Load</Text>
              </TouchableOpacity>

              {/* Bottom Right Card: Soft Lavender 3-Action Circular Button Strip */}
              <View style={styles.bottomRightBentoCard}>
                {/* Action 1: New Intake / Drop-off */}
                <TouchableOpacity
                  onPress={() =>
                    Alert.alert('New Drop-off', 'Open new customer intake & weighing form')
                  }
                  activeOpacity={0.7}
                  style={styles.lavenderActionCircle}
                >
                  <Feather name="plus" size={18} color="#6D28D9" />
                </TouchableOpacity>

                {/* Action 2: Start Machine Cycle */}
                <TouchableOpacity
                  onPress={() =>
                    Alert.alert('Start Cycle', 'Start wash or dry cycle on selected bay')
                  }
                  activeOpacity={0.7}
                  style={styles.lavenderActionCircle}
                >
                  <Feather name="play" size={17} color="#6D28D9" />
                </TouchableOpacity>

                {/* Action 3: Release / Ready for Pickup Handover (Replaces Barcode Scanner) */}
                <TouchableOpacity
                  onPress={() =>
                    Alert.alert(
                      'Release Handover',
                      'Look up ticket and hand over laundry to customer',
                    )
                  }
                  activeOpacity={0.7}
                  style={styles.lavenderActionCircle}
                >
                  <Feather name="package" size={17} color="#6D28D9" />
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>

        {/* Active bay turnover */}
        <View className="px-5 pt-5">
          <View className="flex-row items-center justify-between mb-3">
            <Text
              numberOfLines={1}
              className="text-base font-extrabold text-slate-900"
              style={{ flexShrink: 0 }}
            >
              Active Bay Turnover
            </Text>
            <TouchableOpacity
              onPress={() => Alert.alert('All Batches', 'Opening complete branch batches queue...')}
              activeOpacity={0.7}
            >
              <Text className="text-xs font-bold text-primary">View all</Text>
            </TouchableOpacity>
          </View>

          <View className="gap-2.5">
            {RECENT_BATCHES.map((batch) => (
              <View key={batch.id} style={styles.taskCard}>
                <View className="flex-1 pr-2">
                  <Text className="text-sm font-extrabold text-slate-900">{batch.title}</Text>
                  <View className="flex-row items-center gap-1.5 mt-1">
                    <Text className="text-xs font-semibold text-slate-600">{batch.customer}</Text>
                    <Text className="text-xs text-slate-400">•</Text>
                    <Text className="text-xs text-slate-400">{batch.weightOrPieces}</Text>
                  </View>
                </View>

                {/* Right Badge & Quick Action */}
                <View className="flex-row items-center gap-2">
                  <View
                    className="rounded-full px-2.5 py-1"
                    style={{ backgroundColor: batch.bgColor }}
                  >
                    <Text
                      className="text-[11px] font-extrabold"
                      style={{ color: batch.statusColor }}
                    >
                      {batch.bay}
                    </Text>
                  </View>

                  <TouchableOpacity
                    onPress={() =>
                      Alert.alert(
                        `${batch.ticketNo} - ${batch.customer}`,
                        `Service: ${batch.serviceType}\nWeight: ${batch.weightOrPieces}\nStation: ${batch.bay}\nStatus: ${batch.status}`,
                      )
                    }
                    activeOpacity={0.7}
                    style={styles.taskActionBtn}
                  >
                    <Feather name="arrow-right" size={14} color="#334155" />
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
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
    backgroundColor: '#01B5E5', // Pure Cleanqo primary brand color
    borderRadius: 26,
    paddingTop: 14,
    paddingBottom: 8,
    paddingRight: 16,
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
    left: -48,
    top: -74,
    bottom: 0,
    width: 245,
    justifyContent: 'flex-end',
    alignItems: 'center',
    zIndex: 10,
  },
  heroMascotBodyClip: {
    position: 'absolute',
    // The mascot itself is offset left, but its visible crop must start at the card edge.
    left: 48,
    right: 0,
    top: 0,
    bottom: 0,
    overflow: 'hidden',
  },
  heroMascotImage: {
    position: 'absolute',
    left: -96,
    top: 0,
    width: 350,
    height: 350,
  },
  heroMascotBodyImage: {
    top: -50,
  },
  heroContentRight: {
    marginLeft: 176,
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
    shadowColor: '#020617',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  heroButtonText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  heroButtonArrowCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bayStatusCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 14,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 3,
    elevation: 1,
  },
  leftBentoCard: {
    flex: 1,
    backgroundColor: '#CCFBF1', // Fresh Aqua-Mint complementing primary #01B5E5
    borderRadius: 26,
    padding: 16,
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#99F6E4',
    shadowColor: '#0D9488',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  rightColumnContainer: {
    flex: 1,
    justifyContent: 'space-between',
    gap: 12,
  },
  badgePillMint: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255, 255, 255, 0.65)',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(13, 148, 136, 0.2)',
  },
  badgePillMintText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0F766E',
  },
  topRightBentoCard: {
    backgroundColor: '#E0F2FE', // Soft Sky Blue (Primary Tint)
    borderRadius: 24,
    padding: 14,
    borderWidth: 1,
    borderColor: '#BAE6FD',
    shadowColor: '#0284C7',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  badgePillCool: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    paddingHorizontal: 9,
    paddingVertical: 2.5,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(2, 132, 199, 0.2)',
  },
  badgePillCoolText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#0369A1',
  },
  bottomRightBentoCard: {
    backgroundColor: '#EDE9FE', // Soft Lavender (Fresh Softener Fragrance vibe)
    borderRadius: 24,
    paddingHorizontal: 12,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#DDD6FE',
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  lavenderActionCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 0,
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  taskCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 14,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 3,
    elevation: 1,
  },
  taskActionBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
