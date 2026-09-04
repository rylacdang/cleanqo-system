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
  bgColor?: string;
  iconColor?: string;
}

export interface BottomNavbarProps {
  activeTab?: string;
  onTabChange?: (tabId: string) => void;
  leftTabs?: [TabItem, TabItem];
  rightTabs?: [TabItem, TabItem];
  centerAction?: CenterAction;
  floating?: boolean;
  className?: string;
}

const DEFAULT_LEFT_TABS: [TabItem, TabItem] = [
  { id: 'home', label: 'Home', iconName: 'home' },
  { id: 'discover', label: 'Discover', iconName: 'compass' },
];

const DEFAULT_RIGHT_TABS: [TabItem, TabItem] = [
  { id: 'activity', label: 'Activity', iconName: 'activity' },
  { id: 'account', label: 'Assets', iconName: 'credit-card' },
];

const DEFAULT_CENTER_ACTION: CenterAction = {
  label: 'Bubbles',
  imageSource: DEFAULT_MASCOT,
};

export function BottomNavbar({
  activeTab = 'home',
  onTabChange,
  leftTabs = DEFAULT_LEFT_TABS,
  rightTabs = DEFAULT_RIGHT_TABS,
  centerAction = DEFAULT_CENTER_ACTION,
  floating = true,
  className = '',
}: BottomNavbarProps) {
  const insets = useSafeAreaInsets();
  const bottomOffset = Math.max(insets.bottom + (Platform.OS === 'ios' ? 6 : 10), 16);

  const renderTab = (tab: TabItem) => {
    const isActive = activeTab === tab.id;

    return (
      <TouchableOpacity
        key={tab.id}
        onPress={() => onTabChange?.(tab.id)}
        activeOpacity={0.7}
        className="flex-1 items-center justify-end pb-2.5"
      >
        <View className="h-7 w-full items-center justify-center relative">
          <Feather
            name={tab.iconName}
            size={24}
            color={isActive ? '#01B5E5' : '#94A3B8'}
          />

          {tab.badge ? (
            <View className="absolute -top-1.5 right-2 h-4.5 min-w-[18px] items-center justify-center rounded-full bg-rose-500 px-1">
              <Text className="text-[10px] font-bold text-white leading-none">
                {tab.badge}
              </Text>
            </View>
          ) : null}
        </View>

        <Text
          className={`mt-1 text-xs text-center leading-tight ${
            isActive
              ? 'font-bold text-primary'
              : 'font-medium text-slate-400'
          }`}
          numberOfLines={1}
        >
          {tab.label}
        </Text>
      </TouchableOpacity>
    );
  };

  const imageSrc = centerAction.imageSource ?? DEFAULT_MASCOT;

  return (
    <View
      style={[
        floating
          ? [styles.floatingContainer, { bottom: bottomOffset }]
          : [styles.dockedContainer, { paddingBottom: Math.max(insets.bottom, 8) }],
      ]}
      className={className}
      pointerEvents="box-none"
    >
      <View style={styles.islandBar}>
        {/* Left 2 Tabs */}
        {leftTabs.map(renderTab)}

        {/* Center Floating Mascot (Bubbles) Button */}
        <View className="flex-1 items-center justify-end pb-2.5">
          <View className="h-7 w-full items-center justify-center relative">
            <TouchableOpacity
              onPress={centerAction.onPress}
              activeOpacity={0.85}
              style={[
                styles.centerButton,
                { backgroundColor: centerAction.bgColor || '#01B5E5' },
              ]}
            >
              {imageSrc ? (
                <Image
                  source={imageSrc}
                  style={styles.mascotImage}
                  contentFit="contain"
                  transition={200}
                />
              ) : (
                <Feather
                  name={centerAction.iconName || 'cpu'}
                  size={26}
                  color={centerAction.iconColor || '#FFFFFF'}
                />
              )}
            </TouchableOpacity>
          </View>

          <Text
            className="mt-1 text-xs font-bold text-primary text-center leading-tight"
            numberOfLines={1}
          >
            {centerAction.label ?? 'Bubbles'}
          </Text>
        </View>

        {/* Right 2 Tabs */}
        {rightTabs.map(renderTab)}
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
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 18,
    elevation: 12,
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
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 5,
    elevation: 4,
    borderWidth: 3.5,
    borderColor: '#FFFFFF',
    overflow: 'hidden',
  },
  mascotImage: {
    width: 58,
    height: 58,
  },
});
