import { themeColor, themeStyle, useTheme } from '@/theme';
import { t } from '@/localization';
import React from 'react';
import {
  ImageSourcePropType,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import Feather from '@expo/vector-icons/Feather';

const DEFAULT_MASCOT = require('../../assets/images/mascots/frontal-standing-post.avif');

export interface TabItem {
  id: string;
  label: string;
  iconName: keyof typeof Feather.glyphMap;
  badge?: number | string;
}

export interface CenterAction {
  label?: string;
  iconName?: keyof typeof Feather.glyphMap;
  imageSource?: ImageSourcePropType | string | number;
  onPress?: () => void;
  onLongPress?: () => void;
  isListening?: boolean;
  bgColor?: string;
  iconColor?: string;
}

export interface BottomNavbarProps {
  tabRefs?: Partial<Record<string, React.Ref<View>>>;
  centerButtonRef?: React.Ref<View>;
  activeTab?: string;
  onTabChange?: (tabId: string) => void;
  leftTabs?: [TabItem, TabItem];
  rightTabs?: [TabItem, TabItem];
  centerAction?: CenterAction;
  floating?: boolean;
  className?: string;
}

const DEFAULT_LEFT_TABS: [TabItem, TabItem] = [
  {
    id: 'home',
    get label() {
      return t('Home');
    },
    iconName: 'home',
  },
  {
    id: 'discover',
    get label() {
      return t('Discover');
    },
    iconName: 'compass',
  },
];

const DEFAULT_RIGHT_TABS: [TabItem, TabItem] = [
  {
    id: 'activity',
    get label() {
      return t('Activity');
    },
    iconName: 'activity',
  },
  {
    id: 'account',
    get label() {
      return t('Assets');
    },
    iconName: 'credit-card',
  },
];

const DEFAULT_CENTER_ACTION: CenterAction = {
  label: 'Bubbles',
  imageSource: DEFAULT_MASCOT,
};

interface NavTabButtonProps {
  targetRef?: React.Ref<View>;
  tab: TabItem;
  isActive: boolean;
  onPress: () => void;
}

function NavTabButton({ tab, isActive, onPress, targetRef }: NavTabButtonProps) {
  useTheme();
  return (
    <TouchableOpacity
      ref={targetRef}
      onPress={onPress}
      activeOpacity={0.7}
      className="flex-1 items-center justify-end pb-2.5"
    >
      <View className="items-center w-full">
        <View className="h-7 w-full items-center justify-center relative">
          <Feather
            name={tab.iconName}
            size={24}
            color={themeColor(isActive ? '#01B5E5' : '#94A3B8')}
          />

          {tab.badge ? (
            <View className="absolute -top-1.5 right-2 h-4.5 min-w-[18px] items-center justify-center rounded-full bg-rose-500 px-1">
              <Text className="text-[10px] font-bold text-white leading-none">{tab.badge}</Text>
            </View>
          ) : null}
        </View>

        <Text
          className={`mt-1 text-xs text-center leading-tight ${
            isActive ? 'font-bold text-primary' : 'font-medium text-slate-400 dark:text-slate-400'
          }`}
          numberOfLines={1}
        >
          {tab.label}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

export function BottomNavbar({
  tabRefs,
  centerButtonRef,
  activeTab = 'home',
  onTabChange,
  leftTabs = DEFAULT_LEFT_TABS,
  rightTabs = DEFAULT_RIGHT_TABS,
  centerAction = DEFAULT_CENTER_ACTION,
  floating = true,
  className = '',
}: BottomNavbarProps) {
  useTheme();
  const insets = useSafeAreaInsets();
  const bottomOffset = Math.max(insets.bottom + (Platform.OS === 'ios' ? 6 : 10), 16);

  const imageSrc = centerAction.imageSource ?? DEFAULT_MASCOT;
  const isListening = centerAction.isListening ?? false;

  return (
    <View
      style={themeStyle([
        floating
          ? [styles.floatingContainer, { bottom: bottomOffset }]
          : [styles.dockedContainer, { paddingBottom: Math.max(insets.bottom, 8) }],
      ])}
      className={className}
      pointerEvents="box-none"
    >
      <View style={themeStyle([styles.islandBar, isListening && styles.islandBarListening])}>
        {/* Left 2 Tabs */}
        {leftTabs.map((tab) => (
          <NavTabButton
            key={tab.id}
            tab={tab}
            targetRef={tabRefs?.[tab.id]}
            isActive={activeTab === tab.id}
            onPress={() => onTabChange?.(tab.id)}
          />
        ))}

        {/* Center Floating Mascot (Bubbles) Button with Voice Long-Press */}
        <View className="flex-1 items-center justify-end pb-2.5">
          <View className="h-7 w-full items-center justify-center relative">
            {/* Radiant glowing blue halo when listening */}
            {isListening ? <View style={themeStyle(styles.listeningGlow)} /> : null}

            <TouchableOpacity
              ref={centerButtonRef}
              onPress={centerAction.onPress}
              onLongPress={centerAction.onLongPress}
              delayLongPress={350}
              activeOpacity={0.85}
              style={themeStyle([
                styles.centerButton,
                { backgroundColor: centerAction.bgColor || '#01B5E5' },
                isListening && styles.centerButtonListening,
              ])}
            >
              {imageSrc ? (
                <Image
                  source={imageSrc}
                  style={themeStyle(styles.mascotImage)}
                  contentFit="contain"
                  transition={200}
                />
              ) : (
                <Feather
                  name={centerAction.iconName || 'cpu'}
                  size={26}
                  color={themeColor(centerAction.iconColor || '#FFFFFF')}
                />
              )}
            </TouchableOpacity>
          </View>

          <Text
            className={`mt-1 text-xs font-bold text-center leading-tight ${
              isListening ? 'text-[#0284C7] dark:text-[#38BDF8]' : 'text-primary'
            }`}
            numberOfLines={1}
          >
            {isListening ? 'Listening...' : (centerAction.label ?? 'Bubbles')}
          </Text>
        </View>

        {/* Right 2 Tabs */}
        {rightTabs.map((tab) => (
          <NavTabButton
            key={tab.id}
            tab={tab}
            targetRef={tabRefs?.[tab.id]}
            isActive={activeTab === tab.id}
            onPress={() => onTabChange?.(tab.id)}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  floatingContainer: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 50,
  },
  dockedContainer: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  islandBar: {
    flexDirection: 'row',
    alignItems: 'stretch',
    justifyContent: 'space-between',
    height: 66,
    backgroundColor: '#FFFFFF',
    borderRadius: 33,
    paddingHorizontal: 6,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 12,
  },
  islandBarListening: {
    borderColor: '#38BDF8',
    backgroundColor: '#F0F9FF',
    shadowColor: '#0284C7',
    shadowOpacity: 0.22,
    shadowRadius: 16,
    elevation: 14,
  },
  centerButton: {
    position: 'absolute',
    bottom: 0,
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#01B5E5',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
    borderWidth: 3.5,
    borderColor: '#FFFFFF',
    overflow: 'hidden',
  },
  centerButtonListening: {
    backgroundColor: '#0284C7',
    borderColor: '#BAE6FD',
    shadowColor: '#0284C7',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.55,
    shadowRadius: 10,
    elevation: 10,
    transform: [{ scale: 1.08 }],
  },
  listeningGlow: {
    position: 'absolute',
    bottom: -6,
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(1, 181, 229, 0.35)',
    zIndex: -1,
  },
  mascotImage: {
    width: 58,
    height: 58,
  },
});
