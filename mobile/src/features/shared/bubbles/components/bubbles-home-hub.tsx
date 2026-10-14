import { themeKeyboardAppearance, themeColor, useTheme } from '@/theme';
import { t, useTranslation } from '@/localization';
import React, { useMemo, useState } from 'react';
import {
  Keyboard,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import Feather from '@expo/vector-icons/Feather';
import { useBubblesStore } from '@/store/use-bubbles-store';
import { useAuthStore } from '@/store/use-auth-store';
import { useFormatDate } from '@/hooks/use-format-date';
import { stripMarkdown } from './bubbles-markdown';

const MASCOT_SIDE_IMAGE = require('../../../../../assets/images/mascots/side-angle-pose.avif');

const CUSTOMER_CAROUSEL_CARDS = [
  {
    id: 'c-card-0',
    get title() {
      return t('🫧 Book Laundry\nAssistant');
    },
    get prompt() {
      return t('Create a booking');
    },
    iconName: 'zap' as const,
    badgeBg: 'bg-[#E0F7FC] dark:bg-[#083344]',
    badgeBorder: 'border-[#01B5E5]/25',
    iconColor: '#01B5E5',
    isWizard: true,
  },
  {
    id: 'c-card-1',
    get title() {
      return t('Services &\nPricing');
    },
    get prompt() {
      return t('What laundry services do you offer and how much do they cost?');
    },
    iconName: 'tag' as const,
    badgeBg: 'bg-[#E0F7FC] dark:bg-[#083344]',
    badgeBorder: 'border-[#01B5E5]/25',
    iconColor: '#0284A8',
  },
  {
    id: 'c-card-2',
    get title() {
      return t('Machine Bay\nStatus');
    },
    get prompt() {
      return t('Which washing machines and dryers are currently available?');
    },
    iconName: 'disc' as const,
    badgeBg: 'bg-[#E6FAF6]',
    badgeBorder: 'border-[#0F766E]/25',
    iconColor: '#0F766E',
  },
  {
    id: 'c-card-3',
    get title() {
      return t('Track Active\nOrders');
    },
    get prompt() {
      return t('What is the status of my active laundry orders?');
    },
    iconName: 'inbox' as const,
    badgeBg: 'bg-[#F1ECFF] dark:bg-[#2E1065]',
    badgeBorder: 'border-[#7352C7]/25',
    iconColor: '#7352C7',
  },
  {
    id: 'c-card-4',
    get title() {
      return t('Stain Removal\nGuide');
    },
    get prompt() {
      return t('How do I remove tough coffee, grease, and ink stains?');
    },
    iconName: 'feather' as const,
    badgeBg: 'bg-[#FFF4D6] dark:bg-[#451A03]',
    badgeBorder: 'border-[#B45309]/25',
    iconColor: '#B45309',
  },
  {
    id: 'c-card-5',
    get title() {
      return t('Operating Hours\n& GCash');
    },
    get prompt() {
      return t('What are your operating hours and payment methods?');
    },
    iconName: 'clock' as const,
    badgeBg: 'bg-[#EDF3FD]',
    badgeBorder: 'border-[#1D4ED8]/25',
    iconColor: '#1D4ED8',
  },
  {
    id: 'c-card-6',
    get title() {
      return t('Store Location\nDetails');
    },
    get prompt() {
      return t('Where is your shop located and how do I get there?');
    },
    iconName: 'map-pin' as const,
    badgeBg: 'bg-[#E0F7FC] dark:bg-[#083344]',
    badgeBorder: 'border-[#01B5E5]/25',
    iconColor: '#0284A8',
  },
];

const STAFF_CAROUSEL_CARDS = [
  {
    id: 's-card-0',
    get title() {
      return t('🫧 Walk-in\nIntake Wizard');
    },
    get prompt() {
      return t('Create a booking');
    },
    iconName: 'zap' as const,
    badgeBg: 'bg-[#E0F7FC] dark:bg-[#083344]',
    badgeBorder: 'border-[#01B5E5]/25',
    iconColor: '#01B5E5',
    isWizard: true,
  },
  {
    id: 's-card-1',
    get title() {
      return t('Available\nDryers');
    },
    get prompt() {
      return t('Which dryers are available right now for transfer?');
    },
    iconName: 'disc' as const,
    badgeBg: 'bg-[#E0F7FC] dark:bg-[#083344]',
    badgeBorder: 'border-[#01B5E5]/25',
    iconColor: '#0284A8',
  },
  {
    id: 's-card-2',
    get title() {
      return t('Supply &\nInventory');
    },
    get prompt() {
      return t('Are we running low on any detergents, softeners, or bleach?');
    },
    iconName: 'package' as const,
    badgeBg: 'bg-[#E6FAF6]',
    badgeBorder: 'border-[#0F766E]/25',
    iconColor: '#0F766E',
  },
  {
    id: 's-card-3',
    get title() {
      return t('Lookup Customer\nBooking');
    },
    get prompt() {
      return t('Can you help me look up a customer booking code?');
    },
    iconName: 'search' as const,
    badgeBg: 'bg-[#F1ECFF] dark:bg-[#2E1065]',
    badgeBorder: 'border-[#7352C7]/25',
    iconColor: '#7352C7',
  },
  {
    id: 's-card-4',
    get title() {
      return t('Machine Telemetry\n& Bays');
    },
    get prompt() {
      return t('Show all machine bays and current running status.');
    },
    iconName: 'activity' as const,
    badgeBg: 'bg-[#FFF4D6] dark:bg-[#451A03]',
    badgeBorder: 'border-[#B45309]/25',
    iconColor: '#B45309',
  },
  {
    id: 's-card-5',
    get title() {
      return t('Low Stock\nAlerts');
    },
    get prompt() {
      return t('Are we running low on any detergents or softeners?');
    },
    iconName: 'alert-triangle' as const,
    badgeBg: 'bg-[#FEF2F2] dark:bg-[#450A0A]',
    badgeBorder: 'border-[#EF4444]/25',
    iconColor: '#DC2626',
  },
  {
    id: 's-card-6',
    get title() {
      return t('Store Hours &\nProcedures');
    },
    get prompt() {
      return t('What are the shop operating hours and daily procedures?');
    },
    iconName: 'clock' as const,
    badgeBg: 'bg-[#EDF3FD]',
    badgeBorder: 'border-[#1D4ED8]/25',
    iconColor: '#1D4ED8',
  },
];

const BADGE_PALETTES = [
  {
    bg: 'bg-[#E0F7FC] dark:bg-[#083344]',
    border: 'border-[#01B5E5]/25',
    color: '#0284A8',
    icon: 'message-square' as const,
  },
  {
    bg: 'bg-[#F1ECFF] dark:bg-[#2E1065]',
    border: 'border-[#7352C7]/25',
    color: '#7352C7',
    icon: 'help-circle' as const,
  },
  {
    bg: 'bg-[#FFF4D6] dark:bg-[#451A03]',
    border: 'border-[#B45309]/25',
    color: '#B45309',
    icon: 'clock' as const,
  },
  { bg: 'bg-[#E6FAF6]', border: 'border-[#0F766E]/25', color: '#0F766E', icon: 'droplet' as const },
  { bg: 'bg-[#EDF3FD]', border: 'border-[#1D4ED8]/25', color: '#1D4ED8', icon: 'tag' as const },
];

interface BubblesHomeHubProps {
  role: 'customer' | 'staff';
  onSelectPrompt: (prompt: string) => void;
  onOpenConversation: (chatId: string) => void;
  onOpenHistory: () => void;
  onNewChat: () => void;
  onStartBookingWizard?: () => void;
  onSelectCarouselCard?: (card: {
    id: string;
    title: string;
    prompt: string;
    isWizard?: boolean;
  }) => void;
  disabled?: boolean;
}

export const BubblesHomeHub = React.memo(function BubblesHomeHub({
  role,
  onSelectPrompt,
  onOpenConversation,
  onOpenHistory,
  onNewChat,
  onStartBookingWizard,
  onSelectCarouselCard,
  disabled = false,
}: BubblesHomeHubProps) {
  useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const { recentChats } = useBubblesStore();
  const { formatDate } = useFormatDate();

  const carouselCards = role === 'staff' ? STAFF_CAROUSEL_CARDS : CUSTOMER_CAROUSEL_CARDS;
  const currentUserId = useAuthStore((state) => state.user?.id ?? null);

  const roleRecentChats = useMemo(() => {
    return recentChats.filter((chat) => {
      if (chat.role !== role) return false;
      if (chat.userId && currentUserId && chat.userId !== currentUserId) {
        return false;
      }
      return true;
    });
  }, [recentChats, role, currentUserId]);

  // Filter recent conversations in real-time as user types in search bar
  const filteredRecentChats = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return roleRecentChats;
    return roleRecentChats.filter((chat) => {
      const queryMatch = chat.query.toLowerCase().includes(query);
      const snippetMatch = chat.responseSnippet
        ? chat.responseSnippet.toLowerCase().includes(query)
        : false;
      return queryMatch || snippetMatch;
    });
  }, [roleRecentChats, searchQuery]);

  return (
    <ScrollView
      className="flex-1"
      contentContainerStyle={{
        paddingHorizontal: 20,
        paddingTop: 12,
        paddingBottom: 24,
      }}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {/* Top Header: Clean circular Back button */}
      <View className="flex-row items-center mb-3">
        <TouchableOpacity
          onPress={() => router.back()}
          activeOpacity={0.7}
          className="h-11 w-11 items-center justify-center rounded-full bg-white shadow-xs border border-slate-100 dark:bg-slate-900 dark:border-slate-800"
        >
          <Feather name="arrow-left" size={20} color={themeColor('#0F172A')} />
        </TouchableOpacity>
      </View>

      {/* Hero Headline Area: Big bold "Ask Anything" on the left, Prominent Mascot on the right */}
      <View className="relative min-h-[165px] justify-center mb-4">
        {/* Text on Left (nudged slightly to the right) */}
        <View className="z-10 max-w-[55%] ml-3.5">
          <Text className="text-4xl font-extrabold tracking-tight text-slate-900 leading-none dark:text-slate-100">
            {t('Ask')}
          </Text>
          <Text className="text-4xl font-extrabold tracking-tight text-slate-900 leading-none mt-1 dark:text-slate-100">
            {t('Anything')}
          </Text>
          <Text className="mt-2.5 text-xs font-medium text-slate-500 leading-relaxed dark:text-slate-400">
            {role === 'staff'
              ? t('Your real-time operations assistant')
              : 'Your 24/7 CleanQo laundry assistant'}
          </Text>
        </View>

        {/* Large Prominent Mascot Illustration on Right */}
        <View
          pointerEvents="none"
          className="items-center justify-center"
          style={{
            position: 'absolute',
            right: -32,
            bottom: -4,
            width: 240,
            height: 185,
          }}
        >
          <Image
            source={MASCOT_SIDE_IMAGE}
            style={{ width: 240, height: 185 }}
            contentFit="contain"
          />
        </View>
      </View>

      {/* Search Input Bar (filters Recent Conversations) */}
      <View className="flex-row items-center rounded-full bg-white/95 border border-slate-200/80 px-4 py-2.5 shadow-2xs mb-6 dark:bg-slate-900/95 dark:border-slate-700/80">
        <Feather name="search" size={16} color={themeColor('#01B5E5')} />
        <TextInput
          keyboardAppearance={themeKeyboardAppearance()}
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder={t('Search recent conversations...')}
          placeholderTextColor={themeColor('#94A3B8')}
          returnKeyType="search"
          onSubmitEditing={() => Keyboard.dismiss()}
          className="ml-2.5 flex-1 text-sm font-medium text-slate-800 dark:text-slate-200"
          style={{ paddingVertical: Platform.OS === 'ios' ? 4 : 2 }}
        />
        {searchQuery.trim().length > 0 ? (
          <TouchableOpacity
            onPress={() => setSearchQuery('')}
            activeOpacity={0.7}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Feather name="x" size={16} color={themeColor('#94A3B8')} />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Top Carousel for Quick Capabilities / Guides (dryers, supplies, stain guides, etc.) */}
      <View className="mb-7">
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingRight: 20, gap: 12 }}
          className="-mr-5"
        >
          {carouselCards.map((card) => (
            <TouchableOpacity
              key={card.id}
              disabled={disabled}
              onPress={() => {
                if (onSelectCarouselCard) {
                  onSelectCarouselCard(card);
                } else if ((card as any).isWizard && onStartBookingWizard) {
                  onStartBookingWizard();
                } else {
                  onSelectPrompt(card.prompt);
                }
              }}
              activeOpacity={0.8}
              className="w-[155px] rounded-3xl bg-white p-4 shadow-xs border border-slate-100 flex-col justify-between min-h-[142px] dark:bg-slate-900 dark:border-slate-800"
            >
              {/* Top Icon Circle with theme background tint */}
              <View
                className={`h-10 w-10 items-center justify-center rounded-full ${card.badgeBg} border ${card.badgeBorder}`}
              >
                <Feather name={card.iconName} size={18} color={themeColor(card.iconColor)} />
              </View>

              {/* Bottom: Title & Right Arrow */}
              <View className="flex-row items-end justify-between mt-3">
                <Text className="text-xs font-bold text-slate-900 leading-snug flex-1 mr-1 dark:text-slate-100">
                  {card.title}
                </Text>
                <Feather name="arrow-right" size={15} color={themeColor(card.iconColor)} />
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Recent Conversations Section: Displays strictly the user's conversation history */}
      <View className="mb-2">
        <View className="flex-row items-center justify-between mb-3">
          <Text className="text-sm font-bold text-slate-900 tracking-tight dark:text-slate-100">
            {t('Recent Conversations')}
          </Text>
          {roleRecentChats.length > 0 ? (
            <TouchableOpacity onPress={onOpenHistory} activeOpacity={0.7}>
              <Text className="text-xs font-semibold text-slate-400 dark:text-slate-400">
                {t('See All')}
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {roleRecentChats.length === 0 ? (
          <View className="rounded-3xl bg-white p-6 border border-slate-100 items-center justify-center shadow-xs dark:bg-slate-900 dark:border-slate-800">
            <View className="h-12 w-12 items-center justify-center rounded-full bg-[#E0F7FC] border border-[#01B5E5]/20 mb-3 dark:bg-[#083344]">
              <Feather name="message-square" size={20} color={themeColor('#0284A8')} />
            </View>
            <Text className="text-sm font-bold text-slate-800 dark:text-slate-200">
              {t('No recent conversations')}
            </Text>
            <Text className="mt-1 text-center text-xs text-slate-400 max-w-[240px] dark:text-slate-400">
              {t(
                'Ask a question below or pick any topic from the carousel above to start chatting.',
              )}
            </Text>
          </View>
        ) : filteredRecentChats.length === 0 ? (
          <View className="rounded-3xl bg-white p-6 border border-slate-100 items-center justify-center shadow-xs dark:bg-slate-900 dark:border-slate-800">
            <View className="h-12 w-12 items-center justify-center rounded-full bg-slate-100 mb-3 dark:bg-slate-800">
              <Feather name="search" size={20} color={themeColor('#94A3B8')} />
            </View>
            <Text className="text-sm font-bold text-slate-800 dark:text-slate-200">
              {t('No conversations found')}
            </Text>
            <Text className="mt-1 text-center text-xs text-slate-400 max-w-[240px] dark:text-slate-400">
              {t('No past conversations match “')}
              {searchQuery.trim()}&rdquo;.
            </Text>
          </View>
        ) : (
          <View className="gap-2.5">
            {filteredRecentChats.map((chat, index) => {
              const badge = BADGE_PALETTES[index % BADGE_PALETTES.length];

              return (
                <TouchableOpacity
                  key={chat.id}
                  disabled={disabled}
                  onPress={() => onOpenConversation(chat.id)}
                  activeOpacity={0.75}
                  className="flex-row items-center rounded-2xl bg-white p-3.5 shadow-2xs border border-slate-100/90 active:bg-slate-50 dark:bg-slate-900 dark:border-slate-800/90"
                >
                  {/* Circular Icon with colored badge background */}
                  <View
                    className={`h-10 w-10 items-center justify-center rounded-full ${badge.bg} border ${badge.border} mr-3`}
                  >
                    <Feather name={badge.icon} size={16} color={themeColor(badge.color)} />
                  </View>

                  {/* Title & Subtitle */}
                  <View className="flex-1 pr-2">
                    <Text
                      className="text-xs font-bold text-slate-900 leading-tight dark:text-slate-100"
                      numberOfLines={1}
                    >
                      {chat.query}
                    </Text>
                    <Text
                      className="mt-0.5 text-[11px] font-normal text-slate-500 leading-tight dark:text-slate-400"
                      numberOfLines={1}
                    >
                      {stripMarkdown(chat.responseSnippet || '') ||
                        t('Tap to continue conversation')}
                    </Text>
                    <Text className="mt-1 text-[10px] font-medium text-slate-400 dark:text-slate-400">
                      {formatDate(chat.timestamp)}
                    </Text>
                  </View>

                  {/* Right Chevron */}
                  <Feather name="chevron-right" size={16} color={themeColor('#CBD5E1')} />
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </View>
    </ScrollView>
  );
});
