import { themeColor, useTheme } from '@/theme';
import { useTranslation, localizeSystemError } from '@/localization';
import React, { useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Feather from '@expo/vector-icons/Feather';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { authService } from '@/services/auth';
import { ApiError } from '@/types/auth';

export default function RegisterScreen() {
  useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{
    name?: string;
    email?: string;
    password?: string;
    confirmPassword?: string;
    terms?: string;
    general?: string;
  }>({});

  const handleRegister = async () => {
    Keyboard.dismiss();
    const newErrors: {
      name?: string;
      email?: string;
      password?: string;
      confirmPassword?: string;
      terms?: string;
    } = {};

    if (!name.trim()) newErrors.name = t('Please enter your full name');
    if (!email.trim()) {
      newErrors.email = t('Please enter your email');
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      newErrors.email = t('Please enter a valid email address');
    }

    if (!password) {
      newErrors.password = t('Please create a password');
    } else if (password.length < 8) {
      newErrors.password = t('Password must be at least 8 characters');
    }

    if (password !== confirmPassword) {
      newErrors.confirmPassword = t('Passwords do not match');
    }

    if (!agreeTerms) {
      newErrors.terms = t('Please accept the terms to create your account');
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setErrors({});
    setLoading(true);

    try {
      await authService.register({
        name: name.trim(),
        email: email.trim(),
        password,
      });

      router.replace('/(customer)/(tabs)' as any);
    } catch (err) {
      const apiError = err as ApiError;
      const fieldErrors: {
        name?: string;
        email?: string;
        password?: string;
        general?: string;
      } = {};

      if (apiError.errors) {
        if (apiError.errors.name) fieldErrors.name = apiError.errors.name[0];
        if (apiError.errors.email) fieldErrors.email = apiError.errors.email[0];
        if (apiError.errors.password) fieldErrors.password = apiError.errors.password[0];
      }

      if (Object.keys(fieldErrors).length > 0) {
        setErrors(fieldErrors);
      } else {
        setErrors({ general: apiError.message || t('Registration failed. Please try again.') });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-white dark:bg-slate-900" edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1"
      >
        <ScrollView
          contentContainerStyle={{ flexGrow: 1 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          className="px-6 pt-6 pb-8"
        >
          {/* Header Bar */}
          <View className="mb-6 pt-1 relative items-center justify-center min-h-[44px]">
            <TouchableOpacity
              onPress={() => router.canGoBack() && router.back()}
              className="absolute left-0 top-0 size-10 items-center justify-center -ml-2 z-10"
              activeOpacity={0.7}
            >
              <Feather name="chevron-left" size={24} color={themeColor('#0F172A')} />
            </TouchableOpacity>

            <View className="items-center">
              <Text className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                {t("Let's get started!")}
              </Text>
              <Text className="mt-0.5 text-xs text-slate-400 dark:text-slate-400">
                {t('Create your new account')}
              </Text>
            </View>
          </View>

          {/* General Error Banner */}
          {errors.general && (
            <View className="mb-4 rounded-xl bg-rose-50 p-3.5 border border-rose-200 dark:bg-rose-950 dark:border-rose-800">
              <Text className="text-xs font-medium text-rose-600 text-center dark:text-rose-400">
                {localizeSystemError(errors.general)}
              </Text>
            </View>
          )}

          {/* Inputs Form */}
          <View className="mt-8">
            <Input
              label={t('Full Name')}
              placeholder="Juan Dela Cruz"
              value={name}
              onChangeText={(text) => {
                setName(text);
                if (errors.name || errors.general) {
                  setErrors((prev) => ({ ...prev, name: undefined, general: undefined }));
                }
              }}
              autoCapitalize="words"
              autoComplete="name"
              iconName="user"
              error={errors.name}
            />

            <Input
              label={t('Email Address')}
              placeholder="name@example.com"
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                if (errors.email || errors.general) {
                  setErrors((prev) => ({ ...prev, email: undefined, general: undefined }));
                }
              }}
              keyboardType="email-address"
              autoComplete="email"
              iconName="mail"
              error={errors.email}
            />

            <Input
              label={t('Password')}
              placeholder={t('At least 8 characters')}
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                if (errors.password || errors.general) {
                  setErrors((prev) => ({ ...prev, password: undefined, general: undefined }));
                }
              }}
              isPassword
              autoComplete="new-password"
              iconName="lock"
              error={errors.password}
            />

            <Input
              label={t('Confirm Password')}
              placeholder={t('Re-enter your password')}
              value={confirmPassword}
              onChangeText={(text) => {
                setConfirmPassword(text);
                if (errors.confirmPassword || errors.general) {
                  setErrors((prev) => ({
                    ...prev,
                    confirmPassword: undefined,
                    general: undefined,
                  }));
                }
              }}
              isPassword
              autoComplete="new-password"
              iconName="lock"
              error={errors.confirmPassword}
            />

            {/* Terms Checkbox */}
            <TouchableOpacity
              onPress={() => {
                setAgreeTerms(!agreeTerms);
                if (errors.terms || errors.general) {
                  setErrors((prev) => ({ ...prev, terms: undefined, general: undefined }));
                }
              }}
              activeOpacity={0.7}
              className="my-3 flex-row items-start gap-2.5"
            >
              <View
                className={`mt-0.5 w-5 h-5 items-center justify-center rounded-md border ${
                  agreeTerms
                    ? 'border-primary bg-primary'
                    : 'border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-900'
                }`}
              >
                {agreeTerms && <Feather name="check" size={12} color={themeColor('#FFFFFF')} />}
              </View>
              <Text className="flex-1 text-xs leading-5 text-slate-600 dark:text-slate-300">
                {t("I agree to CleanQo's ")}
                <Text className="font-semibold text-primary">{t('Terms of Service')}</Text>{' '}
                {t('and')} <Text className="font-semibold text-primary">{t('Privacy Policy')}</Text>
                .
              </Text>
            </TouchableOpacity>
            {errors.terms ? (
              <Text className="mb-3 text-xs font-medium text-rose-500">{errors.terms}</Text>
            ) : null}

            {/* Primary Action Button */}
            <Button
              label={t('Create account')}
              onPress={handleRegister}
              loading={loading}
              className="mt-2"
              rightIcon={<Feather name="arrow-right" size={18} color={themeColor('#FFFFFF')} />}
            />
          </View>

          {/* Bottom Switcher */}
          <View className="mt-8 mb-4 flex-row items-center justify-center">
            <Text className="text-sm text-slate-500 dark:text-slate-400">
              {t('Already have an account?')}
            </Text>
            <TouchableOpacity onPress={() => router.push('/login')} activeOpacity={0.7}>
              <Text className="text-sm font-bold text-primary">{t('Sign in')}</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
