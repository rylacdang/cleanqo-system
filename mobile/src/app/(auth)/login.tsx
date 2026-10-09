import { themeColor, useTheme } from '@/theme';
import { useTranslation, localizeSystemError } from '@/localization';
import React, { useState } from 'react';
import {
  Alert,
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
import Svg, { Path } from 'react-native-svg';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { authService } from '@/services/auth';
import { ApiError } from '@/types/auth';

export default function LoginScreen() {
  useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string; general?: string }>({});

  const handleLogin = async () => {
    Keyboard.dismiss();
    const newErrors: { email?: string; password?: string } = {};

    if (!email.trim()) {
      newErrors.email = t('Please enter your email address');
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      newErrors.email = t('Please enter a valid email address');
    }

    if (!password) {
      newErrors.password = t('Please enter your password');
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setErrors({});
    setLoading(true);

    try {
      const authData = await authService.login({
        email: email.trim(),
        password,
      });

      if (
        authData.redirect_to &&
        authData.redirect_to !== '/staff' &&
        authData.redirect_to !== '/home'
      ) {
        router.replace(authData.redirect_to as any);
      } else if (authData.user.role === 'staff' || authData.redirect_to === '/staff') {
        router.replace('/(staff)/(tabs)' as any);
      } else {
        router.replace('/(customer)/(tabs)' as any);
      }
    } catch (err) {
      const apiError = err as ApiError;
      const fieldErrors: { email?: string; password?: string; general?: string } = {};

      if (apiError.errors) {
        if (apiError.errors.email) fieldErrors.email = apiError.errors.email[0];
        if (apiError.errors.password) fieldErrors.password = apiError.errors.password[0];
      }

      if (Object.keys(fieldErrors).length > 0) {
        setErrors(fieldErrors);
      } else {
        setErrors({
          general: apiError.message || t('Login failed. Please check your credentials.'),
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSocialAuth = (provider: 'google' | 'facebook') => {
    Alert.alert(
      t('{value1} Sign-In', { value1: provider.charAt(0).toUpperCase() + provider.slice(1) }),
      t('Social OAuth token exchange is ready on the backend API.'),
    );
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
                {t('Welcome back')}
              </Text>
              <Text className="mt-0.5 text-xs text-slate-400 dark:text-slate-400">
                {t('Login to your account')}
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
              placeholder="••••••••"
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                if (errors.password || errors.general) {
                  setErrors((prev) => ({ ...prev, password: undefined, general: undefined }));
                }
              }}
              isPassword
              autoComplete="password"
              iconName="lock"
              error={errors.password}
            />

            {/* Remember Me & Forgot Password Row */}
            <View className="flex-row items-center justify-between -mt-1 mb-6">
              <TouchableOpacity
                onPress={() => setRememberMe(!rememberMe)}
                activeOpacity={0.7}
                className="flex-row items-center gap-2.5 py-1"
              >
                <View
                  className={`w-5 h-5 items-center justify-center rounded-md border ${
                    rememberMe
                      ? 'border-primary bg-primary'
                      : 'border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-900'
                  }`}
                >
                  {rememberMe && <Feather name="check" size={12} color={themeColor('#FFFFFF')} />}
                </View>
                <Text className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  {t('Remember me')}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity activeOpacity={0.7} className="py-1">
                <Text className="text-xs font-bold text-primary">{t('Forgot Password?')}</Text>
              </TouchableOpacity>
            </View>

            {/* Primary Sign In Button */}
            <Button
              label={t('Sign In')}
              onPress={handleLogin}
              loading={loading}
              rightIcon={<Feather name="arrow-right" size={18} color={themeColor('#FFFFFF')} />}
            />

            {/* Simple Divider */}
            <View className="my-5 flex-row items-center justify-center">
              <View className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
              <Text className="mx-4 text-xs font-normal text-slate-400 dark:text-slate-400">
                {t('or')}
              </Text>
              <View className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
            </View>

            {/* Social Buttons (1 column stacked) */}
            <View className="gap-3">
              <Button
                label={t('Sign in with Google')}
                variant="social"
                size="lg"
                onPress={() => handleSocialAuth('google')}
                leftIcon={
                  <Svg width={18} height={18} viewBox="0 0 24 24">
                    <Path
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      fill="#4285F4"
                    />
                    <Path
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      fill="#34A853"
                    />
                    <Path
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                      fill="#FBBC05"
                    />
                    <Path
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                      fill="#EA4335"
                    />
                  </Svg>
                }
              />
              <Button
                label={t('Sign in with Facebook')}
                variant="social"
                size="lg"
                onPress={() => handleSocialAuth('facebook')}
                leftIcon={
                  <Svg width={18} height={18} viewBox="0 0 24 24">
                    <Path
                      d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"
                      fill="#1877F2"
                    />
                  </Svg>
                }
              />
            </View>
          </View>

          {/* Bottom Switcher */}
          <View className="mt-8 mb-4 flex-row items-center justify-center">
            <Text className="text-sm text-slate-500 dark:text-slate-400">
              {t("Don't have an account? ")}
            </Text>
            <TouchableOpacity onPress={() => router.push('/register')} activeOpacity={0.7}>
              <Text className="text-sm font-bold text-primary">{t('Sign up')}</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
