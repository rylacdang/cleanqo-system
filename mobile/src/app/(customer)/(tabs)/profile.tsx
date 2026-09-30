import React, { useState } from 'react';
import {
  Alert,
  Modal,
  ScrollView,
  StatusBar,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Feather from '@expo/vector-icons/Feather';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

import { shadows } from '@/constants/shadows';
import { authService } from '@/services/auth';
import { useAuthStore } from '@/store/use-auth-store';

export default function CustomerProfileScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const [loggingOut, setLoggingOut] = useState(false);

  // Edit Profile Modal State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editName, setEditName] = useState(user?.name || '');
  const [editPhone, setEditPhone] = useState(user?.phone || '0917-567-8901');
  const [editEmail, setEditEmail] = useState(user?.email || '');
  const [editAddress, setEditAddress] = useState('124 Rizal St, Brgy. 5, Manila');

  // Settings Toggles
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [bubblesVoiceEnabled, setBubblesVoiceEnabled] = useState(true);
  const [autoSpeakVoice, setAutoSpeakVoice] = useState(true);

  // Loyalty points badge (display only)
  const currentPoints = 350;

  const getInitials = (name?: string) => {
    if (!name) return 'CQ';
    return name
      .split(' ')
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || '')
      .join('');
  };

  const handleLogout = () => {
    Alert.alert('Log Out', 'Are you sure you want to log out of CleanQo?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log Out',
        style: 'destructive',
        onPress: async () => {
          setLoggingOut(true);
          try {
            await authService.logout();
            router.replace('/login');
          } finally {
            setLoggingOut(false);
          }
        },
      },
    ]);
  };

  const handleSaveProfile = () => {
    Alert.alert('Profile Saved', 'Your personal details have been updated successfully.');
    setIsEditModalOpen(false);
  };

  const handleSimpleAlert = (title: string, message: string) => {
    Alert.alert(title, message, [{ text: 'OK' }]);
  };

  return (
    <View className="flex-1 bg-[#F4F6F9]" style={{ paddingTop: insets.top }}>
      <StatusBar barStyle="dark-content" />

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior="never"
        automaticallyAdjustContentInsets={false}
      >
        {/* Screen Header — scrolls with content like History / Laundry */}
        <View className="px-5 pb-2 pt-3 flex-row items-center justify-between">
          <Text className="text-[28px] font-black text-slate-900 tracking-tight">Profile</Text>

          {/* Loyalty Points Pill */}
          <View className="flex-row items-center bg-white border border-slate-200 px-3.5 py-2 rounded-full">
            <Feather name="award" size={14} color="#01B5E5" />
            <Text className="text-xs font-black text-primary ml-1.5">{currentPoints} pts</Text>
          </View>
        </View>

        {/* User Hero Section */}
        <View className="items-center mt-3 mb-6">
          {/* Circular Avatar */}
          <View
            className="w-24 h-24 rounded-full bg-white border-2 border-primary items-center justify-center"
            style={shadows.card}
          >
            <Text className="text-2xl font-black text-primary tracking-widest">
              {getInitials(user?.name)}
            </Text>
          </View>

          {/* Name & Verified Badge */}
          <View className="flex-row items-center mt-3 gap-1.5">
            <Text className="text-xl font-black text-slate-900 tracking-tight">
              {user?.name || 'CleanQo Customer'}
            </Text>
            <MaterialIcons name="verified" size={22} color="#01B5E5" />
          </View>

          {/* Subtitle / Activity Stats — matches section subtitle pattern */}
          <Text className="text-xs font-semibold text-slate-400 mt-1">
            14 Washes Completed • Member since 2024
          </Text>
        </View>

        {/* Settings View */}
        <View className="px-5">
          {/* User Account Card */}
          <TouchableOpacity
            onPress={() => setIsEditModalOpen(true)}
            activeOpacity={0.8}
            style={shadows.card}
            className="bg-white rounded-[22px] p-4 border border-slate-100 flex-row items-center justify-between mb-3.5"
          >
            <View className="flex-row items-center flex-1">
              <View className="w-11 h-11 rounded-2xl bg-primary/10 items-center justify-center mr-3">
                <Text className="text-sm font-black text-primary">{getInitials(user?.name)}</Text>
              </View>
              <View className="flex-1">
                <Text className="text-sm font-black text-slate-900">
                  {user?.name || 'CleanQo Customer'}
                </Text>
                <Text className="text-xs text-slate-500 mt-0.5" numberOfLines={1}>
                  {user?.email || 'customer@cleanqo.com'}
                </Text>
              </View>
            </View>
            <Feather name="chevron-right" size={18} color="#94A3B8" />
          </TouchableOpacity>

          {/* Group 1: Notifications & AI Voice */}
          <View
            className="bg-white rounded-[22px] border border-slate-100 divide-y divide-slate-100 mb-3.5 overflow-hidden"
            style={shadows.card}
          >
            <View className="flex-row items-center justify-between p-4">
              <View className="flex-row items-center flex-1 pr-3">
                <Feather name="bell" size={18} color="#64748B" />
                <Text className="text-sm font-bold text-slate-800 ml-3">Pause notifications</Text>
              </View>
              <Switch
                value={!notificationsEnabled}
                onValueChange={(val) => setNotificationsEnabled(!val)}
                trackColor={{ false: '#E2E8F0', true: '#01B5E5' }}
                thumbColor="#FFFFFF"
              />
            </View>

            <View className="flex-row items-center justify-between p-4">
              <View className="flex-row items-center flex-1 pr-3">
                <Feather name="mic" size={18} color="#64748B" />
                <View className="ml-3">
                  <Text className="text-sm font-bold text-slate-800">Bubbles Voice Mascot</Text>
                  <Text className="text-[11px] text-slate-400">Kid cartoon voice responses</Text>
                </View>
              </View>
              <Switch
                value={bubblesVoiceEnabled}
                onValueChange={setBubblesVoiceEnabled}
                trackColor={{ false: '#E2E8F0', true: '#01B5E5' }}
                thumbColor="#FFFFFF"
              />
            </View>

            <View className="flex-row items-center justify-between p-4">
              <View className="flex-row items-center flex-1 pr-3">
                <Feather name="volume-2" size={18} color="#64748B" />
                <Text className="text-sm font-bold text-slate-800 ml-3">Auto-speak AI answers</Text>
              </View>
              <Switch
                value={autoSpeakVoice}
                onValueChange={setAutoSpeakVoice}
                trackColor={{ false: '#E2E8F0', true: '#01B5E5' }}
                thumbColor="#FFFFFF"
              />
            </View>
          </View>

          {/* Group 2: Account & Delivery Preferences */}
          <View
            className="bg-white rounded-[22px] border border-slate-100 divide-y divide-slate-100 mb-3.5 overflow-hidden"
            style={shadows.card}
          >
            <TouchableOpacity
              onPress={() =>
                handleSimpleAlert(
                  'Saved Addresses',
                  'Default: 124 Rizal St, Brgy. 5, Manila\nSecondary: Office Tower 2, Makati',
                )
              }
              activeOpacity={0.7}
              className="flex-row items-center justify-between p-4"
            >
              <View className="flex-row items-center">
                <Feather name="map-pin" size={18} color="#64748B" />
                <Text className="text-sm font-bold text-slate-800 ml-3">Saved addresses</Text>
              </View>
              <Feather name="chevron-right" size={18} color="#94A3B8" />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() =>
                handleSimpleAlert(
                  'Payment Methods',
                  'Primary: GCash (•••• 8912)\nSecondary: Cash on Delivery',
                )
              }
              activeOpacity={0.7}
              className="flex-row items-center justify-between p-4"
            >
              <View className="flex-row items-center">
                <Feather name="credit-card" size={18} color="#64748B" />
                <Text className="text-sm font-bold text-slate-800 ml-3">Payment methods</Text>
              </View>
              <Feather name="chevron-right" size={18} color="#94A3B8" />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() =>
                handleSimpleAlert(
                  'Wash Preferences',
                  'Detergent: Hypoallergenic\nConditioner: Lavender\nFold: Stacked',
                )
              }
              activeOpacity={0.7}
              className="flex-row items-center justify-between p-4"
            >
              <View className="flex-row items-center">
                <Feather name="sliders" size={18} color="#64748B" />
                <Text className="text-sm font-bold text-slate-800 ml-3">Laundry preferences</Text>
              </View>
              <Feather name="chevron-right" size={18} color="#94A3B8" />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() =>
                handleSimpleAlert('Language', 'Current: English (US)\nAvailable: Taglish')
              }
              activeOpacity={0.7}
              className="flex-row items-center justify-between p-4"
            >
              <View className="flex-row items-center">
                <Feather name="globe" size={18} color="#64748B" />
                <Text className="text-sm font-bold text-slate-800 ml-3">Language</Text>
              </View>
              <View className="flex-row items-center gap-1.5">
                <Text className="text-xs text-slate-400">English</Text>
                <Feather name="chevron-right" size={18} color="#94A3B8" />
              </View>
            </TouchableOpacity>
          </View>

          {/* Group 3: Help & Legal */}
          <View
            className="bg-white rounded-[22px] border border-slate-100 divide-y divide-slate-100 mb-6 overflow-hidden"
            style={shadows.card}
          >
            <TouchableOpacity
              onPress={() =>
                handleSimpleAlert(
                  'Care Guide & FAQ',
                  'Check pockets before wash. Wash cycle takes 35-45 minutes. Pickup available 8 AM - 8 PM.',
                )
              }
              activeOpacity={0.7}
              className="flex-row items-center justify-between p-4"
            >
              <View className="flex-row items-center">
                <Feather name="help-circle" size={18} color="#64748B" />
                <Text className="text-sm font-bold text-slate-800 ml-3">FAQ</Text>
              </View>
              <Feather name="chevron-right" size={18} color="#94A3B8" />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() =>
                handleSimpleAlert(
                  'Terms of Service',
                  'CleanQo customer laundry agreement and service guidelines.',
                )
              }
              activeOpacity={0.7}
              className="flex-row items-center justify-between p-4"
            >
              <View className="flex-row items-center">
                <Feather name="file-text" size={18} color="#64748B" />
                <Text className="text-sm font-bold text-slate-800 ml-3">Terms of service</Text>
              </View>
              <Feather name="chevron-right" size={18} color="#94A3B8" />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() =>
                handleSimpleAlert(
                  'User Policy',
                  'Protected under the Data Privacy Act of 2012 (RA 10173).',
                )
              }
              activeOpacity={0.7}
              className="flex-row items-center justify-between p-4"
            >
              <View className="flex-row items-center">
                <Feather name="shield" size={18} color="#64748B" />
                <Text className="text-sm font-bold text-slate-800 ml-3">User policy</Text>
              </View>
              <Feather name="chevron-right" size={18} color="#94A3B8" />
            </TouchableOpacity>
          </View>

          {/* Log Out Button — matches app card + action pattern */}
          <TouchableOpacity
            onPress={handleLogout}
            disabled={loggingOut}
            activeOpacity={0.85}
            style={shadows.card}
            className="bg-white rounded-2xl py-3.5 items-center justify-center flex-row border border-slate-100 mb-4"
          >
            <Feather name="log-out" size={18} color="#EF4444" />
            <Text className="text-sm font-black text-rose-500 ml-2">
              {loggingOut ? 'Logging out...' : 'Log Out'}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Edit Profile Modal */}
      <Modal
        visible={isEditModalOpen}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setIsEditModalOpen(false)}
      >
        <SafeAreaView className="flex-1 bg-[#F4F6F9] px-5" edges={['top', 'bottom']}>
          {/* Modal Header */}
          <View className="flex-row items-center justify-between py-3">
            <TouchableOpacity
              onPress={() => setIsEditModalOpen(false)}
              style={shadows.compact}
              className="h-11 w-11 rounded-full bg-white items-center justify-center border border-slate-100"
            >
              <Feather name="arrow-left" size={20} color="#0F172A" />
            </TouchableOpacity>

            <Text className="text-lg font-black text-slate-900 tracking-tight">Edit Profile</Text>

            <View className="w-9" />
          </View>

          <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
            {/* Center Avatar with Camera Badge */}
            <View className="items-center my-6">
              <View className="relative">
                <View
                  className="w-24 h-24 rounded-full bg-white border-2 border-primary items-center justify-center"
                  style={shadows.card}
                >
                  <Text className="text-2xl font-black text-primary">{getInitials(editName)}</Text>
                </View>
                <TouchableOpacity
                  onPress={() =>
                    handleSimpleAlert(
                      'Change Photo',
                      'Avatar selection will be enabled in next release.',
                    )
                  }
                  className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-primary items-center justify-center border-2 border-white shadow-sm"
                >
                  <Feather name="camera" size={14} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            </View>

            {/* Form Fields Card */}
            <View
              className="bg-white rounded-[22px] border border-slate-100 divide-y divide-slate-100 mb-6 overflow-hidden"
              style={shadows.card}
            >
              <View className="flex-row items-center justify-between p-4">
                <Text className="text-xs font-bold text-slate-500 w-28">Full name</Text>
                <TextInput
                  value={editName}
                  onChangeText={setEditName}
                  className="flex-1 text-right text-sm font-semibold text-slate-900 p-0"
                  placeholderTextColor="#94A3B8"
                />
              </View>

              <View className="flex-row items-center justify-between p-4">
                <Text className="text-xs font-bold text-slate-500 w-28">Phone number</Text>
                <TextInput
                  value={editPhone}
                  onChangeText={setEditPhone}
                  keyboardType="phone-pad"
                  className="flex-1 text-right text-sm font-semibold text-slate-900 p-0"
                  placeholderTextColor="#94A3B8"
                />
              </View>

              <View className="flex-row items-center justify-between p-4">
                <Text className="text-xs font-bold text-slate-500 w-28">Email</Text>
                <TextInput
                  value={editEmail}
                  onChangeText={setEditEmail}
                  keyboardType="email-address"
                  className="flex-1 text-right text-sm font-semibold text-slate-900 p-0"
                  placeholderTextColor="#94A3B8"
                />
              </View>

              <View className="flex-row items-center justify-between p-4">
                <Text className="text-xs font-bold text-slate-500 w-28">Address</Text>
                <TextInput
                  value={editAddress}
                  onChangeText={setEditAddress}
                  className="flex-1 text-right text-sm font-semibold text-slate-900 p-0"
                  placeholderTextColor="#94A3B8"
                />
              </View>
            </View>

            {/* Save Changes Button — matches app primary action pattern */}
            <TouchableOpacity
              onPress={handleSaveProfile}
              activeOpacity={0.85}
              style={shadows.compact}
              className="bg-primary rounded-2xl py-3.5 items-center justify-center mb-3"
            >
              <Text className="text-sm font-black text-white tracking-wide">Save Changes</Text>
            </TouchableOpacity>

            {/* Delete Account Button */}
            <TouchableOpacity
              onPress={() =>
                Alert.alert(
                  'Delete Account',
                  'Are you sure? This will permanently erase your order history.',
                  [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Delete', style: 'destructive' },
                  ],
                )
              }
              activeOpacity={0.8}
              style={shadows.card}
              className="bg-white border border-slate-100 rounded-2xl py-3.5 items-center justify-center mb-8"
            >
              <Text className="text-sm font-bold text-rose-500">Delete Account</Text>
            </TouchableOpacity>
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </View>
  );
}
