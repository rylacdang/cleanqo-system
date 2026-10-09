import { useTheme } from '@/theme';
import { t, useTranslation } from '@/localization';
import React from 'react';
import { useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BaseModal } from '@/components/ui/modal';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { AddressForm } from '@/types/profile';

const ADDRESS_FIELDS: {
  key: keyof AddressForm;
  label: string;
  maxLength: number;
}[] = [
  {
    key: 'address_line_1',
    get label() {
      return t('Street address');
    },
    maxLength: 255,
  },
  {
    key: 'address_line_2',
    get label() {
      return t('Unit / building / barangay');
    },
    maxLength: 255,
  },
  {
    key: 'city',
    get label() {
      return t('City / municipality');
    },
    maxLength: 100,
  },
  {
    key: 'province',
    get label() {
      return t('Province');
    },
    maxLength: 100,
  },
  {
    key: 'postal_code',
    get label() {
      return t('Postal code');
    },
    maxLength: 20,
  },
];

interface EditAddressModalProps {
  visible: boolean;
  form: AddressForm;
  errors?: Record<string, string[]>;
  isSaving: boolean;
  onChange: (field: keyof AddressForm, value: string) => void;
  onSave: () => void;
  onClose: () => void;
}

export function EditAddressModal({
  visible,
  form,
  errors,
  isSaving,
  onChange,
  onSave,
  onClose,
}: EditAddressModalProps) {
  useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();

  return (
    <BaseModal
      visible={visible}
      onClose={onClose}
      variant="bottom-sheet"
      title={t('Edit address')}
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
        {ADDRESS_FIELDS.map((field) => (
          <Input
            key={field.key}
            label={field.label}
            value={form[field.key]}
            onChangeText={(value) =>
              onChange(field.key, field.key === 'postal_code' ? value.replace(/\D/g, '') : value)
            }
            keyboardType={field.key === 'postal_code' ? 'number-pad' : 'default'}
            maxLength={field.maxLength}
            autoCapitalize={field.key === 'postal_code' ? 'none' : 'words'}
            autoCorrect={field.key !== 'postal_code'}
            editable={!isSaving}
            error={errors?.[field.key]?.[0]}
          />
        ))}
      </View>
    </BaseModal>
  );
}
