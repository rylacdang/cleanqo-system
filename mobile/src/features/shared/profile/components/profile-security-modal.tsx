import { useTheme } from '@/theme';
import { useTranslation } from '@/localization';
import React from 'react';
import { Text, View } from 'react-native';
import { BaseModal } from '@/components/ui/modal';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ProfileSecurityAction } from '@/types/profile';

interface ProfileSecurityModalProps {
  action: ProfileSecurityAction | null;
  currentPassword: string;
  password: string;
  confirmation: string;
  errors?: Record<string, string[]>;
  isSubmitting: boolean;
  onCurrentPasswordChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onConfirmationChange: (value: string) => void;
  onSubmit: () => void;
  onClose: () => void;
}

export function ProfileSecurityModal({
  action,
  currentPassword,
  password,
  confirmation,
  errors,
  isSubmitting,
  onCurrentPasswordChange,
  onPasswordChange,
  onConfirmationChange,
  onSubmit,
  onClose,
}: ProfileSecurityModalProps) {
  useTheme();
  const { t } = useTranslation();
  const isDeleting = action === 'delete';

  return (
    <BaseModal
      visible={action !== null}
      onClose={onClose}
      title={isDeleting ? t('Delete account') : t('Change password')}
      scrollable
    >
      <View className="px-5 py-5">
        <Text className="text-sm text-slate-500 mb-5 dark:text-slate-400">
          {isDeleting
            ? t(
                'This permanently deletes your account. Finish or cancel active bookings first. Completed booking records are retained by the shop.',
              )
            : t(
                'Enter your current password and a new password. Your other devices will be signed out.',
              )}
        </Text>
        <Input
          label={t('Current password')}
          value={currentPassword}
          onChangeText={onCurrentPasswordChange}
          isPassword
          autoCorrect={false}
          editable={!isSubmitting}
          error={errors?.[isDeleting ? 'password' : 'current_password']?.[0]}
        />
        {!isDeleting && (
          <>
            <Input
              label={t('New password')}
              value={password}
              onChangeText={onPasswordChange}
              isPassword
              autoCorrect={false}
              editable={!isSubmitting}
              error={errors?.password?.[0]}
            />
            <Input
              label={t('Confirm new password')}
              value={confirmation}
              onChangeText={onConfirmationChange}
              isPassword
              autoCorrect={false}
              editable={!isSubmitting}
              error={errors?.password_confirmation?.[0]}
            />
          </>
        )}
        <Button
          label={isDeleting ? t('Delete My Account') : t('Update Password')}
          loading={isSubmitting}
          disabled={!currentPassword || (!isDeleting && (!password || !confirmation))}
          className={isDeleting ? 'bg-rose-500' : ''}
          onPress={onSubmit}
        />
      </View>
    </BaseModal>
  );
}
