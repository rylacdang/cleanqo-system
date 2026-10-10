import { Alert } from 'react-native';
import { useTranslation } from '@/localization';
import { toast } from '@/components/ui/sonner';
import { useOperationStore } from '@/store/use-operation-store';

export function useOperationControl() {
  const { t } = useTranslation();
  const { status, isSubmitting, change, refresh } = useOperationStore();

  const confirm = () => {
    if (!status || isSubmitting) return;

    const isOpen = !status.is_open;

    Alert.alert(
      t(isOpen ? 'Reopen operation' : 'Temporarily close operation'),
      t(
        isOpen
          ? 'Resume booking actions and saved machine countdowns? Staff must restart the physical appliances separately.'
          : 'Pause all booking actions and machine countdowns? Staff must stop the physical appliances separately.',
      ),
      [
        { text: t('Cancel'), style: 'cancel' },
        {
          text: t(isOpen ? 'Reopen operation' : 'Close operation'),
          style: isOpen ? 'default' : 'destructive',
          onPress: () => {
            void change(isOpen)
              .then(() =>
                toast.success(t(isOpen ? 'Operation reopened' : 'Operation temporarily closed')),
              )
              .catch((error: unknown) =>
                Alert.alert(
                  t('Unable to update operation'),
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
