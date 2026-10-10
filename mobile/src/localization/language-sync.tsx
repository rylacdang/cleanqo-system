import { useEffect } from 'react';
import { AppState } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import { languageService } from '@/services/language';
import { useAuthStore } from '@/store/use-auth-store';
import { useLanguageStore } from '@/store/use-language-store';
import { useTranslation } from './index';
import { toast } from '@/components/ui/sonner';

export function LanguageSync() {
  const { t } = useTranslation();
  const token = useAuthStore((state) => state.token);
  const syncError = useLanguageStore((state) => state.syncError);
  const storageError = useLanguageStore((state) => state.storageError);

  useEffect(() => {
    if (!syncError && !storageError) return;

    toast.error(t('Language save failed'), {
      description: storageError
        ? t('We could not save your language on this device. Tap to retry.')
        : t(
            'Your language changed on this device. We could not save it to your account. Tap to retry.',
          ),
      action: {
        label: t('Try again'),
        onClick: () => {
          const language = useLanguageStore.getState().language;

          if (useAuthStore.getState().user) void languageService.selectAccount(language);
          else languageService.selectWelcome(language);
        },
      },
    });
  }, [syncError, storageError, t]);
  useEffect(() => {
    if (!token) return;

    void languageService.syncPending();

    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') void languageService.syncPending();
    });
    const unsubscribe = NetInfo.addEventListener((state) => {
      if (state.isConnected && state.isInternetReachable !== false)
        void languageService.syncPending();
    });

    return () => {
      appState.remove();
      unsubscribe();
    };
  }, [token]);

  return null;
}
