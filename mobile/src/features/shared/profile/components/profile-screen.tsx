import { useTranslation, localizeSystemError } from '@/localization';
import React, { useState } from 'react';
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
import { getMemberSince, getProfileAddress, getProfileInitials } from '../utils/profile';
import { EditAddressModal } from './edit-address-modal';
import { EditProfileModal } from './edit-profile-modal';
import { ProfileSecurityModal } from './profile-security-modal';
import { ProfileSkeleton } from './profile-skeleton';
import { LanguageSelector } from './language-selector';

interface ProfileRowProps {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  value?: string;
  onPress?: () => void;
  disabled?: boolean;
  destructive?: boolean;
}

function ProfileRow({ icon, label, value, onPress, disabled, destructive }: ProfileRowProps) {
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || !onPress}
      activeOpacity={0.7}
      className="flex-row items-center justify-between p-4 border-b border-slate-100"
    >
      <View className="flex-row items-center flex-1 pr-3">
        <Feather name={icon} size={18} color={destructive ? '#EF4444' : '#64748B'} />
        <View className="ml-3 flex-1">
          <Text className={`text-sm font-bold ${destructive ? 'text-rose-500' : 'text-slate-800'}`}>
            {label}
          </Text>
          {value ? <Text className="text-xs text-slate-500 mt-1">{value}</Text> : null}
        </View>
      </View>
      {onPress && !disabled ? <Feather name="chevron-right" size={18} color="#94A3B8" /> : null}
    </TouchableOpacity>
  );
}

export function ProfileScreen({ role }: { role: 'customer' | 'staff' }) {
  const { t, language } = useTranslation();
  const [languageOpen, setLanguageOpen] = useState(false);
  const insets = useSafeAreaInsets();
  const profile = useProfile();
  const operation = useOperationControl();
  const [failedAvatarUrl, setFailedAvatarUrl] = useState<string | null>(null);
  const { user } = profile;
  const loyaltyPoints = user?.loyalty_points;
  const loyaltyThreshold = user?.loyalty_priority_threshold;
  const memberSince = getMemberSince(user?.created_at);
  const busy = profile.isSaving || profile.isSubmitting || profile.isLoggingOut;
  const canEdit = !busy && !profile.isRefreshing;
  const hasPassword = user?.has_password === true;
  const avatarUrl = user?.avatar_path
    ? `${getServerBaseUrl()}/storage/${user.avatar_path.replace(/^\/+/, '')}`
    : null;

  return (
    <View className="flex-1 bg-[#F4F6F9]" style={{ paddingTop: insets.top }}>
      <StatusBar barStyle="dark-content" />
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
            enabled={!busy && !profile.isInitialLoading}
          />
        }
      >
        <View className="px-5 pb-2 pt-3 flex-row items-center justify-between">
          <Text className="text-[28px] font-black text-slate-900 tracking-tight">
            {t('Profile')}
          </Text>
          <View className="flex-row items-center gap-2">
            {role === 'customer' ? (
              <View className="flex-row items-center bg-white border border-slate-200 px-3.5 py-2 rounded-full">
                <Feather name="award" size={14} color="#01B5E5" />
                <Text className="text-xs font-black text-primary ml-1.5">
                  {loyaltyPoints == null ? '—' : t('{value1} pts', { value1: loyaltyPoints })}
                </Text>
              </View>
            ) : (
              <View className="bg-white border border-slate-200 px-3.5 py-2 rounded-full flex-row items-center">
                <View className="w-2 h-2 rounded-full bg-emerald-500 mr-1.5" />
                <Text className="text-xs font-bold text-slate-600">{t('Online')}</Text>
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
                className="w-24 h-24 rounded-full bg-white border-2 border-primary items-center justify-center overflow-hidden"
                style={shadows.card}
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
                <Text className="text-xl font-black text-slate-900 tracking-tight">
                  {user?.name || (role === 'staff' ? t('Staff') : t('Customer'))}
                </Text>
                {user?.email_verified_at ? (
                  <MaterialIcons name="verified" size={22} color="#01B5E5" />
                ) : null}
              </View>
              <Text className="text-xs font-semibold text-slate-400 mt-1">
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
                  className="bg-rose-50 border border-rose-100 rounded-2xl p-4 mb-3.5"
                >
                  <Text className="text-sm text-rose-600">
                    {localizeSystemError(profile.refreshError)}
                  </Text>
                  <Text className="text-xs font-bold text-rose-600 mt-1">{t('Tap to retry')}</Text>
                </TouchableOpacity>
              ) : null}

              <TouchableOpacity
                onPress={profile.openEdit}
                disabled={!canEdit}
                activeOpacity={0.8}
                style={shadows.card}
                className="bg-white rounded-[22px] p-4 border border-slate-100 flex-row items-center justify-between mb-3.5"
              >
                <View className="flex-row items-center flex-1">
                  <View className="w-11 h-11 rounded-2xl bg-primary/10 items-center justify-center mr-3">
                    <Text className="text-sm font-black text-primary">
                      {getProfileInitials(user?.name)}
                    </Text>
                  </View>
                  <View className="flex-1">
                    <Text className="text-sm font-black text-slate-900">
                      {t('Personal details')}
                    </Text>
                    <Text className="text-xs text-slate-500 mt-0.5" numberOfLines={1}>
                      {user?.email || t('Add your email')}
                    </Text>
                  </View>
                </View>
                <Feather name="chevron-right" size={18} color="#94A3B8" />
              </TouchableOpacity>

              <View
                className="bg-white rounded-[22px] border border-slate-100 mb-3.5 overflow-hidden"
                style={shadows.card}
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
                className="bg-white rounded-[22px] border border-slate-100 mb-3.5 overflow-hidden"
                style={shadows.card}
              >
                <ProfileRow
                  icon="globe"
                  label={t('Language')}
                  value={language === 'tl' ? t('Tagalog') : t('English')}
                  onPress={() => setLanguageOpen(true)}
                  disabled={busy}
                />
                <ProfileRow icon="sun" label={t('Theme')} value={t('Light')} />
                <ProfileRow
                  icon="clock"
                  label={t('Timezone')}
                  value={user?.timezone || 'Asia/Manila'}
                />
              </View>

              {role === 'customer' ? (
                <View className="mb-3.5">
                  <View
                    className="bg-white rounded-[22px] border border-slate-100 overflow-hidden"
                    style={shadows.card}
                  >
                    <View className="p-4">
                      <View className="flex-row items-center gap-3">
                        <View className="h-11 w-11 items-center justify-center rounded-2xl bg-primary/10">
                          <Feather name="award" size={22} color="#01B5E5" />
                        </View>
                        <View className="flex-1">
                          <Text className="text-sm font-black text-slate-900">
                            {t('Loyalty points')}
                          </Text>
                          <Text className="mt-1 text-xs font-semibold text-primary">
                            {loyaltyPoints == null || loyaltyThreshold == null
                              ? t('Loading profile')
                              : user?.loyalty_priority_eligible
                                ? t('Priority unlocked')
                                : t('{value1} more points to unlock priority', {
                                    value1: Math.max(0, loyaltyThreshold - loyaltyPoints),
                                  })}
                          </Text>
                        </View>
                      </View>
                      {loyaltyPoints != null && loyaltyThreshold != null ? (
                        <View
                          accessibilityRole="progressbar"
                          accessibilityValue={{
                            min: 0,
                            max: loyaltyThreshold,
                            now: Math.min(loyaltyPoints, loyaltyThreshold),
                          }}
                          className="my-3 h-1.5 overflow-hidden rounded-full bg-slate-100"
                        >
                          <View
                            className="h-full rounded-full bg-primary"
                            style={{
                              width: `${Math.min(100, (loyaltyPoints / Math.max(1, loyaltyThreshold)) * 100)}%`,
                            }}
                          />
                        </View>
                      ) : null}
                      <Text className="mt-2 text-xs leading-5 text-slate-500">
                        {t(
                          'Earn 5 points per load and 2 bonus points per booking with paid add-ons.',
                        )}
                      </Text>
                      <Text className="mt-1 text-xs leading-5 text-slate-500">
                        {t('Points are awarded after your booking is completed and paid.')}
                      </Text>
                      {loyaltyThreshold != null ? (
                        <Text className="mt-1 text-xs leading-5 text-slate-500">
                          {t('Priority starts at {value1} points.', { value1: loyaltyThreshold })}
                        </Text>
                      ) : null}
                      <Text className="mt-1 text-xs leading-5 text-slate-500">
                        {t(
                          'Priority applies to available machines. Running cycles and reservations stay in place.',
                        )}
                      </Text>
                    </View>
                  </View>
                </View>
              ) : null}

              {role === 'staff' ? (
                <View className="mb-3.5">
                  <View
                    className="bg-white rounded-[22px] border border-slate-100 overflow-hidden"
                    style={shadows.card}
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
                className="bg-white rounded-[22px] border border-slate-100 mb-3.5 overflow-hidden"
                style={shadows.card}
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
                style={shadows.card}
                className="bg-white rounded-2xl py-3.5 items-center justify-center flex-row border border-slate-100 mb-4"
              >
                <Feather name="log-out" size={18} color="#EF4444" />
                <Text className="text-sm font-black text-rose-500 ml-2">
                  {profile.isLoggingOut ? t('Logging out...') : t('Log Out')}
                </Text>
              </TouchableOpacity>
            </View>
          </>
        )}
      </ScrollView>

      <LanguageSelector visible={languageOpen} onClose={() => setLanguageOpen(false)} />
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
