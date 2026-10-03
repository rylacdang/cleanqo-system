import { Alert } from 'react-native';
import { useTranslation } from '@/localization';
import { toast } from '@/components/ui/sonner';
import { useShopStore } from '@/store/use-shop-store';

export function useShopControl() {
  const { t } = useTranslation();
  const { status, isSubmitting, change, refresh } = useShopStore();
  const confirm = () => {
    if (!status || isSubmitting) return;
    const isOpen = !status.is_open;
    Alert.alert(
      t(isOpen ? 'Reopen Shop' : 'Temporarily Close Shop'),
      t(
        isOpen
          ? 'Resume booking actions and saved machine countdowns? Staff must restart the physical appliances separately.'
          : 'Pause all booking actions and machine countdowns? Staff must stop the physical appliances separately.',
      ),
      [
        { text: t('Cancel'), style: 'cancel' },
        {
          text: t(isOpen ? 'Reopen Shop' : 'Close Shop'),
          style: isOpen ? 'default' : 'destructive',
          onPress: () => {
            void change(isOpen)
              .then(() => toast.success(t(isOpen ? 'Shop reopened' : 'Shop temporarily closed')))
              .catch((error: unknown) =>
                Alert.alert(
                  t('Unable to update shop'),
                  error && typeof error === 'object' && 'message' in error
                    ? String(error.message)
                    : t('Please try again.'),
                ),
              );
          },
        },
      ],
    );
  };
  return { status, isSubmitting, confirm, refresh };
}
