import { themeStyle, themeColor, useTheme } from '@/theme';
import { BaseModal } from '@/components/ui/modal';
import { useTranslation, localizeSystemError } from '@/localization';
import React, { useEffect } from 'react';
import {
  ActivityIndicator,
  Animated,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useReducedMotion } from 'react-native-reanimated';
import { Image } from 'expo-image';
import Feather from '@expo/vector-icons/Feather';
import { BubblesVoiceResponse } from './bubbles-voice-response';
import { BubblesActivity } from './bubbles-activity';
import { useBubblesStore } from '@/store/use-bubbles-store';
import { useBubblesVoiceCommand } from '../hooks/use-bubbles-voice-command';
import { useVoiceOrbMotion } from '../hooks/use-voice-orb-motion';
import { useVoiceModalEntrance } from '../hooks/use-voice-modal-entrance';
import { bubblesVoiceService } from '@/services/voice/bubbles-voice.service';
import { withLazyModal } from '@/components/ui/lazy-modal';
import { isAskingForBookingAddons } from '../utils/booking-intent';

const VOICE_MASCOT = require('../../../../../assets/images/mascots/bubbles-voice-companion.avif');

interface BubblesVoiceModalProps {
  visible: boolean;
  role: 'customer' | 'staff';
  onClose: () => void;
  onOpenChat?: () => void;
}

export const BubblesVoiceModal = withLazyModal(BubblesVoiceModalContent);

function BubblesVoiceModalContent({ visible, role, onClose, onOpenChat }: BubblesVoiceModalProps) {
  useTheme();
  const { t } = useTranslation();
  const reduceMotion = useReducedMotion();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const latestMessage = useBubblesStore((state) => state.sessions[role].messages.at(-1));
  const {
    isRecording,
    isProcessing,
    recordingSeconds,
    aiResponse,
    isPlayingVoice,
    error,
    startListening,
    stopAndSend,
    cancelListening,
    toggleSpeakResponse,
    stopSpeaking,
    sendTextReply,
  } = useBubblesVoiceCommand({ role, autoSpeakResponse: true });

  const pulse = useVoiceOrbMotion(visible && (isRecording || isPlayingVoice), reduceMotion);
  const entrance = useVoiceModalEntrance(visible, reduceMotion);
  const hasResponse = !!aiResponse;
  const activityMessage =
    isProcessing && latestMessage?.sender === 'bubbles' && latestMessage.status === 'streaming'
      ? latestMessage
      : null;

  // Start listening automatically on open; stop everything immediately on close.
  useEffect(() => {
    if (visible) {
      const timer = setTimeout(() => {
        void startListening();
      }, 200);
      return () => clearTimeout(timer);
    }
    void cancelListening();
    stopSpeaking();
    bubblesVoiceService.stop();
  }, [visible, startListening, cancelListening, stopSpeaking]);

  // Ensure speech stops immediately if component unmounts while active.
  useEffect(
    () => () => {
      void cancelListening();
      stopSpeaking();
      bubblesVoiceService.stop();
    },
    [cancelListening, stopSpeaking],
  );

  const handleClose = () => {
    void cancelListening();
    stopSpeaking();
    bubblesVoiceService.stop();
    onClose();
  };

  const handleNavigateToChat = () => {
    handleClose();
    if (onOpenChat) onOpenChat();
    else if (role === 'staff') router.push('/(staff)/bubbles');
    else router.push('/(customer)/bubbles');
  };

  const timer = `${Math.floor(recordingSeconds / 60)}:${String(recordingSeconds % 60).padStart(2, '0')}`;
  const status = isRecording
    ? 'Listening...'
    : isPlayingVoice
      ? 'Speaking...'
      : isProcessing
        ? aiResponse
          ? 'Preparing your answer'
          : t('Processing your request...')
        : error
          ? t('Try again')
          : t('Talk to Bubbles');
  const subtitle = isRecording
    ? t('Tell me what you need. Tap the arrow when you are done speaking.')
    : isProcessing
      ? t('Turning your words into a helpful answer.')
      : aiResponse
        ? t('Ask a follow-up, or keep the conversation going in chat.')
        : role === 'staff'
          ? t('Ask about your machines, bookings, or the next laundry intake.')
          : t('Ask about laundry services, or let me help with your next booking.');

  return (
    <BaseModal
      variant="custom"
      visible={visible}
      animationType={reduceMotion ? 'none' : 'slide'}
      onClose={handleClose}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <View className="flex-1 bg-primary-50 dark:bg-sky-950">
        <View
          className="flex-1"
          style={{ paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, 16) }}
        >
          <Animated.View
            className="items-center px-6 pb-2 pt-5"
            style={themeStyle(entrance.headerStyle)}
          >
            <Text className="text-sm font-bold tracking-wide text-primary-800 dark:text-primary-300">
              Bubbles
            </Text>
            <Text className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {t('Your laundry companion')}
            </Text>
          </Animated.View>

          <Animated.View
            className="min-h-0 flex-1 px-6 pb-3"
            style={themeStyle(entrance.contentStyle)}
          >
            <View
              className={
                hasResponse
                  ? 'shrink-0 items-center pb-3 pt-2'
                  : 'min-h-0 flex-1 items-center justify-center pb-6 pt-6'
              }
            >
              <View
                className="min-h-10 items-center justify-center"
                accessibilityLiveRegion="polite"
              >
                <Text className="text-center text-2xl font-semibold italic tracking-tight text-primary-900 dark:text-primary-300">
                  {status}
                </Text>
              </View>

              <View
                className={
                  hasResponse
                    ? 'my-2 h-28 w-full max-w-sm items-center justify-center'
                    : 'my-5 min-h-0 max-h-72 w-full max-w-sm flex-1 items-center justify-center'
                }
                pointerEvents="none"
              >
                <Animated.View
                  className={
                    hasResponse
                      ? 'absolute h-24 w-24 rounded-full bg-white/40'
                      : 'absolute h-60 w-60 rounded-full bg-white/40'
                  }
                  style={{
                    transform: [
                      {
                        scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1.08] }),
                      },
                    ],
                    opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] }),
                  }}
                />
                <View className="h-full w-full">
                  <Image
                    source={VOICE_MASCOT}
                    style={{ flex: 1 }}
                    contentFit="contain"
                    accessibilityLabel={t('Bubbles voice companion mascot')}
                  />
                </View>
              </View>

              {activityMessage ? (
                <ScrollView
                  className="w-full max-w-sm"
                  style={{ maxHeight: 160, flexGrow: 0 }}
                  contentContainerStyle={{ paddingHorizontal: 8 }}
                  showsVerticalScrollIndicator
                >
                  <BubblesActivity message={activityMessage} />
                </ScrollView>
              ) : !hasResponse ? (
                <Text className="max-w-xs text-center text-base leading-7 text-slate-600 dark:text-slate-300">
                  {subtitle}
                </Text>
              ) : null}
            </View>

            {error && !isRecording && !isProcessing ? (
              <View
                className="mb-4 flex-row items-start gap-3 rounded-2xl border border-accent-rose/20 bg-white/80 p-4 dark:bg-slate-900/80"
                accessibilityRole="alert"
              >
                <Feather name="alert-circle" size={18} color={themeColor('#F43F5E')} />
                <Text className="flex-1 text-sm leading-5 text-rose-700 dark:text-rose-400">
                  {localizeSystemError(error)}
                </Text>
              </View>
            ) : null}

            {hasResponse && aiResponse ? (
              <BubblesVoiceResponse
                response={aiResponse}
                isStreaming={isProcessing}
                isRecording={isRecording}
                isPlayingVoice={isPlayingVoice}
                onTogglePlayback={toggleSpeakResponse}
              />
            ) : null}
          </Animated.View>

          <Animated.View
            className="items-center px-6 pb-2 pt-3"
            style={themeStyle(entrance.controlsStyle)}
          >
            {!isProcessing ? (
              <View
                className="mb-3 h-9 flex-row items-center justify-center gap-1"
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
              >
                {[10, 20, 28, 20, 10].map((height, index) => (
                  <Animated.View
                    key={index}
                    className="w-1 rounded-full bg-primary-600"
                    style={themeStyle({
                      height,
                      transform: [
                        {
                          scaleY: pulse.interpolate({
                            inputRange: [0, 1],
                            outputRange: [0.65, index % 2 ? 1.15 : 1],
                          }),
                        },
                      ],
                    })}
                  />
                ))}
              </View>
            ) : null}
            {!isProcessing ? (
              <Text className="mb-5 w-full text-center text-xs font-medium tabular-nums text-primary-800 dark:text-primary-300">
                {isRecording
                  ? timer
                  : isPlayingVoice
                    ? t('Playing your answer')
                    : t('Tap mic to speak')}
              </Text>
            ) : null}
            {!isRecording &&
              !isProcessing &&
              aiResponse &&
              isAskingForBookingAddons(aiResponse) && (
                <TouchableOpacity
                  onPress={() => void sendTextReply('No add-ons for this booking, please.')}
                  accessibilityRole="button"
                  activeOpacity={0.7}
                  className="mb-4 self-center rounded-full border border-primary-200 dark:border-sky-800 bg-white px-5 py-2.5 dark:bg-slate-900"
                >
                  <Text className="text-sm font-semibold text-primary-800 dark:text-primary-300">
                    {t('No add-ons')}
                  </Text>
                </TouchableOpacity>
              )}
            <View className="self-center flex-row items-center justify-center gap-6">
              <TouchableOpacity
                onPress={handleNavigateToChat}
                accessibilityRole="button"
                accessibilityLabel={t('Open Bubbles chat')}
                activeOpacity={0.7}
                className="h-14 w-14 items-center justify-center rounded-full border border-white bg-white/70 dark:bg-slate-900/70"
              >
                <Feather name="message-circle" size={22} color={themeColor('#0369A1')} />
              </TouchableOpacity>
              <View className="h-28 w-28 items-center justify-center rounded-full border border-white/80 bg-white/30">
                <View className="h-24 w-24 items-center justify-center rounded-full bg-white/50">
                  <TouchableOpacity
                    onPress={isRecording ? stopAndSend : startListening}
                    disabled={isProcessing}
                    accessibilityRole="button"
                    accessibilityLabel={
                      isRecording
                        ? t('Send voice message')
                        : aiResponse
                          ? t('Ask Bubbles again')
                          : t('Start voice recording')
                    }
                    accessibilityState={{ disabled: isProcessing }}
                    activeOpacity={0.8}
                    className="h-20 w-20 items-center justify-center rounded-full bg-primary"
                    style={{ opacity: isProcessing ? 0.5 : 1 }}
                  >
                    {isProcessing ? (
                      <ActivityIndicator size="small" color={themeColor('#FFFFFF')} />
                    ) : (
                      <Feather
                        name={isRecording ? 'arrow-up' : 'mic'}
                        size={30}
                        color={themeColor('#FFFFFF')}
                      />
                    )}
                  </TouchableOpacity>
                </View>
              </View>
              <TouchableOpacity
                onPress={handleClose}
                accessibilityRole="button"
                accessibilityLabel={t('Close voice assistant')}
                activeOpacity={0.7}
                className="h-14 w-14 items-center justify-center rounded-full border border-white bg-white/70 dark:bg-slate-900/70"
              >
                <Feather name="x" size={24} color={themeColor('#0369A1')} />
              </TouchableOpacity>
            </View>
          </Animated.View>
        </View>
      </View>
    </BaseModal>
  );
}
