import { themeColor, themeStyle, themeBarStyle, useTheme } from '@/theme';
import { useTranslation, localizeSystemError } from '@/localization';
import React, { useState } from 'react';
import { useRouter } from 'expo-router';
import {
  Image,
  RefreshControl,
  ScrollView,
  StatusBar,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Feather from '@expo/vector-icons/Feather';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { shadows } from '@/constants/shadows';
import { getServerBaseUrl } from '@/config/env';
import { useOperationControl } from '@/hooks/use-operation-control';
import { useProfile } from '../hooks/use-profile';
import {
  getLoyaltyMedal,
  getMemberSince,
  getProfileAddress,
  getProfileInitials,
} from '../utils/profile';
import { EditAddressModal } from './edit-address-modal';
import { EditProfileModal } from './edit-profile-modal';
import { ProfileSecurityModal } from './profile-security-modal';
import { ProfileSkeleton } from './profile-skeleton';
import { LanguageSelector } from './language-selector';
import { ThemeSelector } from './theme-selector';
import { useThemeStore } from '@/store/use-theme-store';

interface ProfileRowProps {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  value?: string;
  onPress?: () => void;
  disabled?: boolean;
  destructive?: boolean;
}

function ProfileRow({ icon, label, value, onPress, disabled, destructive }: ProfileRowProps) {
  useTheme();
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || !onPress}
      activeOpacity={0.7}
      className="flex-row items-center justify-between p-4 border-b border-slate-100 dark:border-slate-800"
    >
      <View className="flex-row items-center flex-1 pr-3">
        <Feather name={icon} size={18} color={themeColor(destructive ? '#EF4444' : '#64748B')} />
        <View className="ml-3 flex-1">
          <Text
            className={`text-sm font-bold ${destructive ? 'text-rose-500' : 'text-slate-800 dark:text-slate-200'}`}
          >
            {label}
          </Text>
          {value ? (
            <Text className="text-xs text-slate-500 mt-1 dark:text-slate-400">{value}</Text>
          ) : null}
        </View>
      </View>
      {onPress && !disabled ? (
        <Feather name="chevron-right" size={18} color={themeColor('#94A3B8')} />
      ) : null}
    </TouchableOpacity>
  );
}

export function ProfileScreen({ role }: { role: 'customer' | 'staff' }) {
  useTheme();
  const { t, language } = useTranslation();
  const [languageOpen, setLanguageOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);
  const preference = useThemeStore((state) => state.preference);
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const profile = useProfile();
  const operation = useOperationControl();
  const [failedAvatarUrl, setFailedAvatarUrl] = useState<string | null>(null);
  const { user } = profile;
  const loyaltyPoints = user?.loyalty_points;
  const loyaltyMedal = getLoyaltyMedal(loyaltyPoints);
  const memberSince = getMemberSince(user?.created_at);
  const busy = profile.isSaving || profile.isSubmitting || profile.isLoggingOut;
  const canEdit = !busy && !profile.isRefreshing;
  const hasPassword = user?.has_password === true;
  const avatarUrl = user?.avatar_path
    ? `${getServerBaseUrl()}/storage/${user.avatar_path.replace(/^\/+/, '')}`
    : null;

  return (
    <View className="flex-1 bg-[#F4F6F9] dark:bg-[#020617]" style={{ paddingTop: insets.top }}>
      <StatusBar barStyle={themeBarStyle('dark-content')} />
      <ScrollView
        contentContainerStyle={{ paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior="never"
        automaticallyAdjustContentInsets={false}
        refreshControl={
          <RefreshControl
            refreshing={profile.isRefreshing && !profile.isInitialLoading}
            onRefresh={() => {
              void profile.refreshProfile();
              void operation.refresh();
            }}
            colors={['#01B5E5']}
            progressBackgroundColor={themeColor('#FFFFFF', 'background')}
            enabled={!busy && !profile.isInitialLoading}
          />
        }
      >
        <View className="px-5 pb-2 pt-3 flex-row items-center justify-between">
          <Text className="text-[28px] font-black text-slate-900 tracking-tight dark:text-slate-100">
            {t('Profile')}
          </Text>
          <View className="flex-row items-center gap-2">
            {role === 'customer' ? (
              <TouchableOpacity
                onPress={() => router.push('/(customer)/loyalty')}
                disabled={busy}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel={t('Loyalty card')}
                className="min-h-10 flex-row items-center rounded-full border border-slate-200 bg-white px-3.5 py-2 dark:border-slate-700 dark:bg-slate-900"
                style={{ opacity: busy ? 0.5 : 1 }}
              >
                <Feather
                  name="award"
                  size={14}
                  color={themeColor(loyaltyMedal?.color ?? '#007D9D')}
                />
                <Text
                  className="ml-1.5 text-xs font-black"
                  style={themeStyle({ color: loyaltyMedal?.color ?? '#007D9D' })}
                >
                  {loyaltyPoints == null ? '—' : t('{value1} pts', { value1: loyaltyPoints })}
                </Text>
              </TouchableOpacity>
            ) : (
              <View className="bg-white border border-slate-200 px-3.5 py-2 rounded-full flex-row items-center dark:bg-slate-900 dark:border-slate-700">
                <View className="w-2 h-2 rounded-full bg-emerald-500 mr-1.5" />
                <Text className="text-xs font-bold text-slate-600 dark:text-slate-300">
                  {t('Online')}
                </Text>
              </View>
            )}
          </View>
        </View>

        {profile.isInitialLoading ? (
          <ProfileSkeleton />
        ) : (
          <>
            <View className="items-center mt-3 mb-6">
              <View
                className="w-24 h-24 rounded-full bg-white border-2 border-primary items-center justify-center overflow-hidden dark:bg-slate-900"
                style={themeStyle(shadows.card)}
              >
                {avatarUrl && avatarUrl !== failedAvatarUrl ? (
                  <Image
                    source={{ uri: avatarUrl }}
                    onError={() => setFailedAvatarUrl(avatarUrl)}
                    style={{ width: '100%', height: '100%' }}
                    accessibilityLabel={t('Profile photo')}
                  />
                ) : (
                  <Text className="text-2xl font-black text-primary tracking-widest">
                    {getProfileInitials(user?.name)}
                  </Text>
                )}
              </View>
              <View className="flex-row items-center mt-3 gap-1.5">
                <Text className="text-xl font-black text-slate-900 tracking-tight dark:text-slate-100">
                  {user?.name || (role === 'staff' ? t('Staff') : t('Customer'))}
                </Text>
                {user?.email_verified_at ? (
                  <MaterialIcons name="verified" size={22} color={themeColor('#01B5E5')} />
                ) : null}
              </View>
              <Text className="text-xs font-semibold text-slate-400 mt-1 dark:text-slate-400">
                {memberSince
                  ? t('Member since {value1}', { value1: memberSince })
                  : role === 'staff'
                    ? t('Staff account')
                    : t('Customer account')}
              </Text>
            </View>

            <View className="px-5">
              {profile.refreshError ? (
                <TouchableOpacity
                  onPress={profile.refreshProfile}
                  disabled={busy || profile.isRefreshing}
                  className="bg-rose-50 border border-rose-100 rounded-2xl p-4 mb-3.5 dark:bg-rose-950 dark:border-rose-800"
                >
                  <Text className="text-sm text-rose-600 dark:text-rose-400">
                    {localizeSystemError(profile.refreshError)}
                  </Text>
                  <Text className="text-xs font-bold text-rose-600 mt-1 dark:text-rose-400">
                    {t('Tap to retry')}
                  </Text>
                </TouchableOpacity>
              ) : null}

              <TouchableOpacity
                onPress={profile.openEdit}
                disabled={!canEdit}
                activeOpacity={0.8}
                style={themeStyle(shadows.card)}
                className="bg-white rounded-[22px] p-4 border border-slate-100 flex-row items-center justify-between mb-3.5 dark:bg-slate-900 dark:border-slate-800"
              >
                <View className="flex-row items-center flex-1">
                  <View className="w-11 h-11 rounded-2xl bg-primary/10 items-center justify-center mr-3">
                    <Text className="text-sm font-black text-primary">
                      {getProfileInitials(user?.name)}
                    </Text>
                  </View>
                  <View className="flex-1">
                    <Text className="text-sm font-black text-slate-900 dark:text-slate-100">
                      {t('Personal details')}
                    </Text>
                    <Text
                      className="text-xs text-slate-500 mt-0.5 dark:text-slate-400"
                      numberOfLines={1}
                    >
                      {user?.email || t('Add your email')}
                    </Text>
                  </View>
                </View>
                <Feather name="chevron-right" size={18} color={themeColor('#94A3B8')} />
              </TouchableOpacity>

              <View
                className="bg-white rounded-[22px] border border-slate-100 mb-3.5 overflow-hidden dark:bg-slate-900 dark:border-slate-800"
                style={themeStyle(shadows.card)}
              >
                <ProfileRow
                  icon="phone"
                  label={t('Phone number')}
                  value={user?.phone || t('Add your phone number')}
                  onPress={profile.openEdit}
                  disabled={!canEdit}
                />
                <ProfileRow
                  icon="map-pin"
                  label={t('Address')}
                  value={getProfileAddress(user) || t('Add your address')}
                  onPress={profile.openAddress}
                  disabled={!canEdit}
                />
                <ProfileRow
                  icon="calendar"
                  label={t('Birthday')}
                  value={user?.birthday || t('Add your birthday')}
                  onPress={profile.openEdit}
                  disabled={!canEdit}
                />
              </View>

              <View
                className="bg-white rounded-[22px] border border-slate-100 mb-3.5 overflow-hidden dark:bg-slate-900 dark:border-slate-800"
                style={themeStyle(shadows.card)}
              >
                <ProfileRow
                  icon="globe"
                  label={t('Language')}
                  value={language === 'tl' ? t('Tagalog') : t('English')}
                  onPress={() => setLanguageOpen(true)}
                  disabled={busy}
                />
                <ProfileRow
                  icon={
                    preference === 'dark' ? 'moon' : preference === 'system' ? 'smartphone' : 'sun'
                  }
                  label={t('Theme')}
                  value={t(
                    preference === 'dark' ? 'Dark' : preference === 'system' ? 'System' : 'Light',
                  )}
                  onPress={() => setThemeOpen(true)}
                  disabled={busy}
                />
                <ProfileRow
                  icon="clock"
                  label={t('Timezone')}
                  value={user?.timezone || 'Asia/Manila'}
                />
              </View>

              {role === 'customer' ? (
                <View
                  className="mb-3.5 rounded-[22px] border border-slate-100 bg-white overflow-hidden dark:border-slate-800 dark:bg-slate-900"
                  style={themeStyle(shadows.card)}
                >
                  <ProfileRow
                    icon="credit-card"
                    label={t('Loyalty card')}
                    value={
                      loyaltyPoints == null
                        ? t('Loading profile')
                        : t('{value1} pts', { value1: loyaltyPoints })
                    }
                    onPress={() => router.push('/(customer)/loyalty')}
                    disabled={busy}
                  />
                </View>
              ) : null}

              {role === 'staff' && (
                <View
                  className="mb-3.5 overflow-hidden rounded-[22px] border border-slate-100 bg-white dark:border-slate-800 dark:bg-slate-900"
                  style={themeStyle(shadows.card)}
                >
                  <ProfileRow
                    icon="message-square"
                    label={t('Feedback & Reviews')}
                    onPress={() => router.push('/(staff)/reviews')}
                    disabled={busy}
                  />
                </View>
              )}

              {role === 'staff' ? (
                <View className="mb-3.5">
                  <View
                    className="bg-white rounded-[22px] border border-slate-100 overflow-hidden dark:bg-slate-900 dark:border-slate-800"
                    style={themeStyle(shadows.card)}
                  >
                    <ProfileRow
                      icon={operation.status?.is_open === false ? 'play-circle' : 'pause-circle'}
                      label={t(
                        operation.status?.is_open === false
                          ? 'Reopen operation'
                          : 'Temporarily close operation',
                      )}
                      value={
                        operation.status?.closed_at
                          ? `${t('Closed since')} ${new Date(operation.status.closed_at).toLocaleString()}`
                          : t('Water, electricity, or other interruptions')
                      }
                      disabled={busy || operation.isSubmitting || !operation.status}
                      onPress={operation.confirm}
                    />
                  </View>
                </View>
              ) : null}

              <View
                className="bg-white rounded-[22px] border border-slate-100 mb-3.5 overflow-hidden dark:bg-slate-900 dark:border-slate-800"
                style={themeStyle(shadows.card)}
              >
                <ProfileRow
                  icon="lock"
                  label={t('Change password')}
                  value={
                    !hasPassword
                      ? user?.provider_name
                        ? t('This account uses social sign-in.')
                        : t('Refresh your profile to check password availability.')
                      : undefined
                  }
                  onPress={() => profile.openSecurity('password')}
                  disabled={!canEdit || !hasPassword}
                />
                <ProfileRow
                  icon="trash-2"
                  label={t('Delete account')}
                  value={!hasPassword ? t('A local password is required.') : undefined}
                  onPress={() => profile.openSecurity('delete')}
                  disabled={!canEdit || !hasPassword}
                  destructive
                />
              </View>

              <TouchableOpacity
                onPress={profile.logout}
                disabled={busy}
                activeOpacity={0.85}
                style={themeStyle(shadows.card)}
                className="bg-white rounded-2xl py-3.5 items-center justify-center flex-row border border-slate-100 mb-4 dark:bg-slate-900 dark:border-slate-800"
              >
                <Feather name="log-out" size={18} color={themeColor('#EF4444')} />
                <Text className="text-sm font-black text-rose-500 ml-2">
                  {profile.isLoggingOut ? t('Logging out...') : t('Log Out')}
                </Text>
              </TouchableOpacity>
            </View>
          </>
        )}
      </ScrollView>

      <LanguageSelector visible={languageOpen} onClose={() => setLanguageOpen(false)} />
      <ThemeSelector visible={themeOpen} onClose={() => setThemeOpen(false)} />
      <EditProfileModal
        visible={profile.isEditOpen}
        form={profile.form}
        errors={profile.errors}
        isSaving={profile.isSaving}
        onChange={profile.updateField}
        onSave={profile.saveProfile}
        onClose={profile.closeEdit}
      />
      <EditAddressModal
        visible={profile.isAddressOpen}
        form={profile.addressForm}
        errors={profile.errors}
        isSaving={profile.isSaving}
        onChange={profile.updateAddressField}
        onSave={profile.saveAddress}
        onClose={profile.closeAddress}
      />
      <ProfileSecurityModal
        action={profile.securityAction}
        currentPassword={profile.currentPassword}
        password={profile.password}
        confirmation={profile.confirmation}
        errors={profile.errors}
        isSubmitting={profile.isSubmitting}
        onCurrentPasswordChange={profile.setCurrentPassword}
        onPasswordChange={profile.setPassword}
        onConfirmationChange={profile.setConfirmation}
        onSubmit={profile.submitSecurity}
        onClose={profile.closeSecurity}
      />
    </View>
  );
}
