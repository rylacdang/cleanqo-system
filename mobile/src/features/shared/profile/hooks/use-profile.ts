import { useTranslation } from '@/localization';
import { isValidPhoneNumber, PHONE_NUMBER_ERROR } from '@/utils/phone';
import { useCallback, useRef, useState } from 'react';
import { Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { toast } from '@/components/ui/sonner';
import { useScreenFocusEffect } from '@/hooks/use-screen-focus-effect';
import { authService } from '@/services/auth';
import { profileService } from '@/services/profile';
import { useAuthStore } from '@/store/use-auth-store';
import { AddressForm, ProfileForm, ProfileSecurityAction } from '@/types/profile';
import {
  createAddressForm,
  createAddressPayload,
  createProfileForm,
  createProfilePayload,
  getProfileError,
} from '../utils/profile';

export function useProfile() {
  const { t } = useTranslation();
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const isProfileLoaded = useAuthStore((state) => state.isProfileLoaded);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [initialLoadFinished, setInitialLoadFinished] = useState(false);
  const isInitialLoading = !isProfileLoaded && !initialLoadFinished;
  const [refreshError, setRefreshError] = useState<string | null>(null);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [form, setForm] = useState(() => createProfileForm(user));
  const [isAddressOpen, setIsAddressOpen] = useState(false);
  const [addressForm, setAddressForm] = useState(() => createAddressForm(user));
  const [errors, setErrors] = useState<Record<string, string[]> | undefined>();
  const [isSaving, setIsSaving] = useState(false);
  const [securityAction, setSecurityAction] = useState<ProfileSecurityAction | null>(null);
  const [currentPassword, setCurrentPassword] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const mutationRef = useRef(false);
  const refreshInFlightRef = useRef(false);

  const refreshProfile = useCallback(async () => {
    if (refreshInFlightRef.current) return;

    refreshInFlightRef.current = true;
    setIsRefreshing(true);
    setRefreshError(null);

    try {
      await profileService.getProfile();
    } catch (error) {
      setRefreshError(getProfileError(error).message);
    } finally {
      refreshInFlightRef.current = false;
      setIsRefreshing(false);
      setInitialLoadFinished(true);
    }
  }, []);

  useScreenFocusEffect(
    useCallback(() => {
      if (!useAuthStore.getState().isProfileLoaded) {
        void refreshProfile();
      }
    }, [refreshProfile]),
  );

  const openEdit = () => {
    setForm(createProfileForm(useAuthStore.getState().user));
    setErrors(undefined);
    setIsEditOpen(true);
  };

  const closeEdit = () => {
    if (!mutationRef.current) setIsEditOpen(false);
  };

  const updateField = (field: keyof ProfileForm, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => (current ? { ...current, [field]: [] } : current));
  };

  const saveProfile = async () => {
    if (mutationRef.current) return;
    if (!isValidPhoneNumber(form.phone)) {
      setErrors({ phone: [t(PHONE_NUMBER_ERROR)] });
      return;
    }

    mutationRef.current = true;
    setIsSaving(true);
    setErrors(undefined);

    try {
      await profileService.updateProfile(createProfilePayload(form));
      setIsEditOpen(false);
      toast.success(t('Profile updated'));
    } catch (error) {
      const failure = getProfileError(error);

      setErrors(failure.errors);
      Alert.alert(t('Unable to save profile'), failure.message);
    } finally {
      mutationRef.current = false;
      setIsSaving(false);
    }
  };

  const openAddress = () => {
    setAddressForm(createAddressForm(useAuthStore.getState().user));
    setErrors(undefined);
    setIsAddressOpen(true);
  };

  const closeAddress = () => {
    if (!mutationRef.current) setIsAddressOpen(false);
  };

  const updateAddressField = (field: keyof AddressForm, value: string) => {
    setAddressForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => (current ? { ...current, [field]: [] } : current));
  };

  const saveAddress = async () => {
    if (mutationRef.current) return;

    mutationRef.current = true;
    setIsSaving(true);
    setErrors(undefined);

    try {
      await profileService.updateProfile(createAddressPayload(addressForm));
      setIsAddressOpen(false);
      toast.success(t('Address updated'));
    } catch (error) {
      const failure = getProfileError(error);

      setErrors(failure.errors);
      Alert.alert(t('Unable to save address'), failure.message);
    } finally {
      mutationRef.current = false;
      setIsSaving(false);
    }
  };

  const openSecurity = (action: ProfileSecurityAction) => {
    setErrors(undefined);
    setCurrentPassword('');
    setPassword('');
    setConfirmation('');
    setSecurityAction(action);
  };

  const closeSecurity = () => {
    if (mutationRef.current) return;

    setSecurityAction(null);
    setCurrentPassword('');
    setPassword('');
    setConfirmation('');
  };

  const submitSecurity = async () => {
    if (!securityAction || mutationRef.current) return;

    mutationRef.current = true;
    setIsSubmitting(true);
    setErrors(undefined);

    try {
      if (securityAction === 'delete') {
        await profileService.deleteAccount(currentPassword);
        router.replace('/login');
      } else {
        await profileService.updatePassword({
          current_password: currentPassword,
          password,
          password_confirmation: confirmation,
        });
        toast.success(t('Password updated'), {
          description: t('Other devices have been signed out.'),
        });
      }

      setSecurityAction(null);
      setCurrentPassword('');
      setPassword('');
      setConfirmation('');
    } catch (error) {
      const failure = getProfileError(error);

      setErrors(failure.errors);
      Alert.alert(
        securityAction === 'delete'
          ? t('Unable to delete account')
          : t('Unable to change password'),
        failure.message,
      );
    } finally {
      mutationRef.current = false;
      setIsSubmitting(false);
    }
  };

  const logout = () => {
    if (mutationRef.current) return;

    Alert.alert(t('Log Out'), t('Are you sure you want to log out of CleanQo?'), [
      { text: t('Cancel'), style: 'cancel' },
      { text: t('Log Out'), style: 'destructive', onPress: () => void confirmLogout() },
    ]);
  };

  const confirmLogout = async () => {
    if (mutationRef.current) return;

    mutationRef.current = true;
    setIsLoggingOut(true);

    try {
      await authService.logout();
      router.replace('/login');
    } catch {
      Alert.alert(t('Unable to log out'), t('Unable to complete this request. Please try again.'));
    } finally {
      mutationRef.current = false;
      setIsLoggingOut(false);
    }
  };

  return {
    user,
    isRefreshing,
    isInitialLoading,
    refreshError,
    refreshProfile,
    isEditOpen,
    form,
    errors,
    isSaving,
    openEdit,
    closeEdit,
    updateField,
    saveProfile,
    isAddressOpen,
    addressForm,
    openAddress,
    closeAddress,
    updateAddressField,
    saveAddress,
    securityAction,
    openSecurity,
    closeSecurity,
    currentPassword,
    setCurrentPassword,
    password,
    setPassword,
    confirmation,
    setConfirmation,
    isSubmitting,
    submitSecurity,
    isLoggingOut,
    logout,
  };
}
