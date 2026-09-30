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

export default function StaffProfileScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const [loggingOut, setLoggingOut] = useState(false);

  // Edit Operator Modal State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editName, setEditName] = useState(user?.name || 'Staff Operator');
  const [editPhone, setEditPhone] = useState(user?.phone || '0918-123-4567');
  const [editEmail, setEditEmail] = useState(user?.email || 'staff@cleanqo.com');
  const [editBay, setEditBay] = useState('Bay #2 (Washer 1-4, Dryer 1-4)');

  // Hardware & Alert Toggles
  const [cycleBuzzer, setCycleBuzzer] = useState(true);
  const [queueAlert, setQueueAlert] = useState(true);
  const [bubblesVoiceIntake, setBubblesVoiceIntake] = useState(true);
  const [autoPrintReceipt, setAutoPrintReceipt] = useState(true);

  const getInitials = (name?: string) => {
    if (!name) return 'ST';
    return name
      .split(' ')
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || '')
      .join('');
  };

  const handleLogout = () => {
    Alert.alert('Log Out', 'Are you sure you want to sign out of the staff operator terminal?', [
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
    Alert.alert('Station Updated', 'Operator station information has been updated.');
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
        {/* Screen Header — scrolls with content like Machines / Bookings */}
        <View className="px-5 pb-2 pt-3 flex-row items-center justify-between">
          <Text className="text-[28px] font-black text-slate-900 tracking-tight">Profile</Text>

          {/* Online Status Badge */}
          <View className="bg-white border border-slate-200 px-3.5 py-2 rounded-full flex-row items-center">
            <View className="w-2 h-2 rounded-full bg-emerald-500 mr-1.5" />
            <Text className="text-xs font-bold text-slate-600">Online</Text>
          </View>
        </View>

        {/* Staff Hero Section */}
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

          {/* Name & Role Verified Badge */}
          <View className="flex-row items-center mt-3 gap-1.5">
            <Text className="text-xl font-black text-slate-900 tracking-tight">
              {user?.name || 'Staff Operator'}
            </Text>
            <MaterialIcons name="verified" size={22} color="#01B5E5" />
          </View>

          {/* Subtitle / Employee ID — matches section subtitle pattern */}
          <Text className="text-xs font-semibold text-slate-400 mt-1">
            EMP-8841 • Station Bay #2
          </Text>
        </View>

        {/* Station Settings */}
        <View className="px-5">
          {/* Operator Account Row */}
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
                  {user?.name || 'Staff Operator'}
                </Text>
                <Text className="text-xs text-slate-500 mt-0.5" numberOfLines={1}>
                  EMP-8841 • {user?.email || 'staff@cleanqo.com'}
                </Text>
              </View>
            </View>
            <Feather name="chevron-right" size={18} color="#94A3B8" />
          </TouchableOpacity>

          {/* Group 1: Machine & Audio Alerts */}
          <View
            className="bg-white rounded-[22px] border border-slate-100 divide-y divide-slate-100 mb-3.5 overflow-hidden"
            style={shadows.card}
          >
            <View className="flex-row items-center justify-between p-4">
              <View className="flex-row items-center flex-1 pr-3">
                <Feather name="volume-2" size={18} color="#64748B" />
                <Text className="text-sm font-bold text-slate-800 ml-3">Cycle finish buzzer</Text>
              </View>
              <Switch
                value={cycleBuzzer}
                onValueChange={setCycleBuzzer}
                trackColor={{ false: '#E2E8F0', true: '#01B5E5' }}
                thumbColor="#FFFFFF"
              />
            </View>

            <View className="flex-row items-center justify-between p-4">
              <View className="flex-row items-center flex-1 pr-3">
                <Feather name="bell" size={18} color="#64748B" />
                <View className="ml-3">
                  <Text className="text-sm font-bold text-slate-800">Queue overflow alarm</Text>
                  <Text className="text-[11px] text-slate-400">
                    Alert when &gt; 5 loads wait for wash
                  </Text>
                </View>
              </View>
              <Switch
                value={queueAlert}
                onValueChange={setQueueAlert}
                trackColor={{ false: '#E2E8F0', true: '#01B5E5' }}
                thumbColor="#FFFFFF"
              />
            </View>

            <View className="flex-row items-center justify-between p-4">
              <View className="flex-row items-center flex-1 pr-3">
                <Feather name="mic" size={18} color="#64748B" />
                <Text className="text-sm font-bold text-slate-800 ml-3">
                  Bubbles voice counter intake
                </Text>
              </View>
              <Switch
                value={bubblesVoiceIntake}
                onValueChange={setBubblesVoiceIntake}
                trackColor={{ false: '#E2E8F0', true: '#01B5E5' }}
                thumbColor="#FFFFFF"
              />
            </View>

            <View className="flex-row items-center justify-between p-4">
              <View className="flex-row items-center flex-1 pr-3">
                <Feather name="printer" size={18} color="#64748B" />
                <Text className="text-sm font-bold text-slate-800 ml-3">
                  Auto-print tracking tags
                </Text>
              </View>
              <Switch
                value={autoPrintReceipt}
                onValueChange={setAutoPrintReceipt}
                trackColor={{ false: '#E2E8F0', true: '#01B5E5' }}
                thumbColor="#FFFFFF"
              />
            </View>
          </View>

          {/* Group 2: Workstation Controls */}
          <View
            className="bg-white rounded-[22px] border border-slate-100 divide-y divide-slate-100 mb-3.5 overflow-hidden"
            style={shadows.card}
          >
            <TouchableOpacity
              onPress={() => router.push('/(staff)/(tabs)/machines')}
              activeOpacity={0.7}
              className="flex-row items-center justify-between p-4"
            >
              <View className="flex-row items-center">
                <Feather name="disc" size={18} color="#64748B" />
                <Text className="text-sm font-bold text-slate-800 ml-3">Assigned Machine Bay</Text>
              </View>
              <View className="flex-row items-center gap-1.5">
                <Text className="text-xs text-primary font-bold">Bay #2 (8 Units)</Text>
                <Feather name="chevron-right" size={18} color="#94A3B8" />
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() =>
                handleSimpleAlert(
                  'Thermal Receipt Printer',
                  'Model: XP-58IIH (POS Bluetooth)\nStatus: Connected\nBaud: 9600\nPaper Remaining: 85%',
                )
              }
              activeOpacity={0.7}
              className="flex-row items-center justify-between p-4"
            >
              <View className="flex-row items-center">
                <Feather name="printer" size={18} color="#64748B" />
                <Text className="text-sm font-bold text-slate-800 ml-3">POS receipt printer</Text>
              </View>
              <View className="flex-row items-center gap-1.5">
                <Text className="text-xs text-emerald-600 font-bold">Connected</Text>
                <Feather name="chevron-right" size={18} color="#94A3B8" />
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => router.push('/(staff)/bubbles')}
              activeOpacity={0.7}
              className="flex-row items-center justify-between p-4"
            >
              <View className="flex-row items-center">
                <Feather name="message-circle" size={18} color="#64748B" />
                <Text className="text-sm font-bold text-slate-800 ml-3">
                  Open Bubbles AI operator hub
                </Text>
              </View>
              <Feather name="chevron-right" size={18} color="#94A3B8" />
            </TouchableOpacity>
          </View>

          {/* Group 3: Shift Operations & Safety */}
          <View
            className="bg-white rounded-[22px] border border-slate-100 divide-y divide-slate-100 mb-6 overflow-hidden"
            style={shadows.card}
          >
            <TouchableOpacity
              onPress={() =>
                handleSimpleAlert(
                  'Shift Handoff',
                  'Scan next operator badge or have them input their 4-digit PIN to transfer POS control.',
                )
              }
              activeOpacity={0.7}
              className="flex-row items-center justify-between p-4"
            >
              <View className="flex-row items-center">
                <Feather name="refresh-cw" size={18} color="#64748B" />
                <Text className="text-sm font-bold text-slate-800 ml-3">Quick shift handoff</Text>
              </View>
              <Feather name="chevron-right" size={18} color="#94A3B8" />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() =>
                handleSimpleAlert(
                  'Terminal PIN',
                  'Current station PIN is configured. Enter branch manager passcode to reset.',
                )
              }
              activeOpacity={0.7}
              className="flex-row items-center justify-between p-4"
            >
              <View className="flex-row items-center">
                <Feather name="lock" size={18} color="#64748B" />
                <Text className="text-sm font-bold text-slate-800 ml-3">Terminal POS PIN</Text>
              </View>
              <Feather name="chevron-right" size={18} color="#94A3B8" />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() =>
                handleSimpleAlert(
                  'Machine Issue Ticket',
                  'To log a maintenance ticket, select a washer/dryer on the Machines tab.',
                )
              }
              activeOpacity={0.7}
              className="flex-row items-center justify-between p-4"
            >
              <View className="flex-row items-center">
                <Feather name="tool" size={18} color="#64748B" />
                <Text className="text-sm font-bold text-slate-800 ml-3">Report machine issue</Text>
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

      {/* EDIT OPERATOR MODAL */}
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

            <Text className="text-lg font-black text-slate-900 tracking-tight">
              Station &amp; Operator Info
            </Text>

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
                    handleSimpleAlert('Operator Badge', 'Badge photo is synced from HR system.')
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
                <Text className="text-xs font-bold text-slate-500 w-28">Operator name</Text>
                <TextInput
                  value={editName}
                  onChangeText={setEditName}
                  className="flex-1 text-right text-sm font-semibold text-slate-900 p-0"
                  placeholderTextColor="#94A3B8"
                />
              </View>

              <View className="flex-row items-center justify-between p-4">
                <Text className="text-xs font-bold text-slate-500 w-28">Contact phone</Text>
                <TextInput
                  value={editPhone}
                  onChangeText={setEditPhone}
                  keyboardType="phone-pad"
                  className="flex-1 text-right text-sm font-semibold text-slate-900 p-0"
                  placeholderTextColor="#94A3B8"
                />
              </View>

              <View className="flex-row items-center justify-between p-4">
                <Text className="text-xs font-bold text-slate-500 w-28">Staff email</Text>
                <TextInput
                  value={editEmail}
                  onChangeText={setEditEmail}
                  keyboardType="email-address"
                  className="flex-1 text-right text-sm font-semibold text-slate-900 p-0"
                  placeholderTextColor="#94A3B8"
                />
              </View>

              <View className="flex-row items-center justify-between p-4">
                <Text className="text-xs font-bold text-slate-500 w-28">Station Bay</Text>
                <TextInput
                  value={editBay}
                  onChangeText={setEditBay}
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
              <Text className="text-sm font-black text-white tracking-wide">
                Save Station Settings
              </Text>
            </TouchableOpacity>

            {/* Lock Terminal Button */}
            <TouchableOpacity
              onPress={() =>
                Alert.alert(
                  'Lock Terminal',
                  'Station terminal locked. Enter master passcode to resume operation.',
                  [{ text: 'OK' }],
                )
              }
              activeOpacity={0.8}
              style={shadows.card}
              className="bg-white border border-slate-100 rounded-2xl py-3.5 items-center justify-center mb-8"
            >
              <Text className="text-sm font-bold text-slate-600">Lock Station Terminal</Text>
            </TouchableOpacity>
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </View>
  );
}
