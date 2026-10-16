import { useTheme } from '@/theme';
import { phoneNumberInput } from '@/utils/phone';
import { t, useTranslation } from '@/localization';
import React from 'react';
import { TextInputProps, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BaseModal } from '@/components/ui/modal';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ProfileForm } from '@/types/profile';
import { BirthdayField } from './birthday-field';

const PROFILE_FIELDS: {
  key: keyof ProfileForm;
  label: string;
  placeholder?: string;
  keyboardType?: TextInputProps['keyboardType'];
  maxLength?: number;
}[] = [
  {
    key: 'name',
    get label() {
      return t('Full name');
    },
    maxLength: 255,
  },
  {
    key: 'email',
    get label() {
      return t('Email');
    },
    keyboardType: 'email-address',
    maxLength: 255,
  },
  {
    key: 'phone',
    get label() {
      return t('Phone number');
    },
    get placeholder() {
      return t('09XXXXXXXXX (11 digits)');
    },
    keyboardType: 'phone-pad',
    maxLength: 11,
  },
];

interface EditProfileModalProps {
  visible: boolean;
  form: ProfileForm;
  errors?: Record<string, string[]>;
  isSaving: boolean;
  onChange: (field: keyof ProfileForm, value: string) => void;
  onSave: () => void;
  onClose: () => void;
}

export function EditProfileModal({
  visible,
  form,
  errors,
  isSaving,
  onChange,
  onSave,
  onClose,
}: EditProfileModalProps) {
  useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();

  return (
    <BaseModal
      visible={visible}
      onClose={onClose}
      variant="bottom-sheet"
      title={t('Edit profile')}
      className="px-5 pb-0 pt-4"
      sheetHeight={height * 0.75}
      scrollable
      contentContainerClassName="flex-1"
      footer={
        <View
          className="pt-3"
          style={{ paddingBottom: Math.max(insets.bottom, 20), flexShrink: 0 }}
        >
          <Button label={t('Save Changes')} loading={isSaving} onPress={onSave} />
        </View>
      }
    >
      <View>
        {PROFILE_FIELDS.map((field) => (
          <Input
            key={field.key}
            label={field.label}
            value={form[field.key]}
            onChangeText={(value) =>
              onChange(field.key, field.key === 'phone' ? phoneNumberInput(value) : value)
            }
            placeholder={field.placeholder}
            keyboardType={field.keyboardType}
            maxLength={field.maxLength}
            autoCapitalize={field.key === 'email' ? 'none' : 'words'}
            autoCorrect={field.key !== 'email' && field.key !== 'phone'}
            editable={!isSaving}
            error={errors?.[field.key]?.[0]}
          />
        ))}
        {visible ? (
          <BirthdayField
            value={form.birthday}
            onChange={(value) => onChange('birthday', value)}
            disabled={isSaving}
            error={errors?.birthday?.[0]}
          />
        ) : null}
      </View>
    </BaseModal>
  );
}
