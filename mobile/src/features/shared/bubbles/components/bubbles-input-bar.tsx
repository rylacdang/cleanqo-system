import { themeKeyboardAppearance, themeColor, themeStyle, useTheme } from '@/theme';
import { useTranslation } from '@/localization';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Easing,
  Platform,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { RecordingPresets, useAudioRecorder } from 'expo-audio';
import { audioRecorderService } from '@/services/voice/audio-recorder.service';

const MAX_CHAR_COUNT = 1000;
const WAVE_BAR_VARIANTS = 6;
const BASE_BAR_HEIGHTS = [
  6, 8, 12, 16, 22, 18, 14, 10, 15, 20, 24, 18, 12, 16, 22, 14, 10, 8, 12, 18, 12, 8, 6, 6,
];

interface BubblesInputBarProps {
  onSendMessage: (text: string) => void;
  onSendVoiceMessage?: (audioUri: string, durationSeconds?: number) => Promise<void> | void;
  onToggleSuggestions?: () => void;
  showSuggestions?: boolean;
  isLoading?: boolean;
  placeholder?: string;
  inputRef?: React.RefObject<TextInput | null>;
}

export const BubblesInputBar = React.memo(function BubblesInputBar({
  onSendMessage,
  onSendVoiceMessage,
  onToggleSuggestions,
  showSuggestions = false,
  isLoading = false,
  placeholder,
  inputRef: externalInputRef,
}: BubblesInputBarProps) {
  useTheme();
  const { t } = useTranslation();
  const [text, setText] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);

  const internalInputRef = useRef<TextInput>(null);
  const inputRef = externalInputRef || internalInputRef;

  // Real-time timer refs for 1-by-1 second counting (0, 1, 2, 3, 4, 5...)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef<number>(0);
  const pausedAccumulatedMsRef = useRef<number>(0);
  const isPausedRef = useRef<boolean>(false);
  const activeSecondsRef = useRef<number>(0);

  // Native-driver GPU animated soundwaves (0% JS thread overhead)
  const [waveAnims] = useState(() =>
    Array.from({ length: WAVE_BAR_VARIANTS }, () => new Animated.Value(0.25)),
  );

  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY, (status) => {
    if (status.isFinished && isRecording) {
      setIsRecording(false);
      setIsPaused(false);
    }
  });

  // Soundwave animation loop with native driver
  useEffect(() => {
    let animLoop: Animated.CompositeAnimation | null = null;

    if (isRecording && !isPaused) {
      const animations = waveAnims.map((anim, idx) => {
        const speed = 260 + (idx % 3) * 80;
        const maxScale = 0.9 + (idx % 2) * 0.15; // Scale from 0.25 to ~1.0

        return Animated.loop(
          Animated.sequence([
            Animated.timing(anim, {
              toValue: maxScale,
              duration: speed,
              easing: Easing.inOut(Easing.ease),
              useNativeDriver: true,
            }),
            Animated.timing(anim, {
              toValue: 0.25,
              duration: speed,
              easing: Easing.inOut(Easing.ease),
              useNativeDriver: true,
            }),
          ]),
        );
      });

      animLoop = Animated.parallel(animations);
      animLoop.start();
    } else {
      waveAnims.forEach((anim) => {
        anim.setValue(0.25);
      });
    }

    return () => {
      animLoop?.stop();
    };
  }, [isRecording, isPaused, waveAnims]);

  // Clean up timer on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, []);

  const trimmed = text.trim();
  const canSend = trimmed.length > 0 && !isLoading && trimmed.length <= MAX_CHAR_COUNT;
  const isNearLimit = text.length > 850;

  const handleSend = () => {
    if (!canSend) return;
    const content = trimmed;
    setText('');
    onSendMessage(content);
  };

  const startPreciseTimer = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    startTimeRef.current = Date.now();
    pausedAccumulatedMsRef.current = 0;
    isPausedRef.current = false;
    setRecordingSeconds(0);
    activeSecondsRef.current = 0;

    // Checks every 100ms, and updates state cleanly every second: 1, 2, 3, 4, 5...
    timerRef.current = setInterval(() => {
      if (!isPausedRef.current) {
        const now = Date.now();
        const totalElapsedMs = now - startTimeRef.current + pausedAccumulatedMsRef.current;
        const currentSecs = Math.floor(totalElapsedMs / 1000);

        if (currentSecs !== activeSecondsRef.current) {
          activeSecondsRef.current = currentSecs;
          setRecordingSeconds(currentSecs);
        }
      }
    }, 100);
  };

  const stopPreciseTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const handleStartVoiceRecording = async () => {
    if (isLoading || isRecording) return;

    // 1. Instantly open recording bar & start timer (zero UI lag)
    setIsRecording(true);
    setIsPaused(false);
    startPreciseTimer();

    // 2. Prepare audio engine in parallel
    const hasPermission = await audioRecorderService.ensurePermissions();
    if (!hasPermission) {
      stopPreciseTimer();
      setIsRecording(false);
      Alert.alert(
        t('Microphone Permission Required'),
        t('CleanQo needs microphone access to record voice messages.'),
      );
      return;
    }

    try {
      await audioRecorderService.prepareAudioMode();
      await recorder.prepareToRecordAsync();
      recorder.record();
    } catch (err) {
      console.warn('Failed to start recording:', err);
      stopPreciseTimer();
      setIsRecording(false);
      Alert.alert(t('Recording Error'), t('Could not start audio recording. Please try again.'));
    }
  };

  const handleCancelRecording = async () => {
    stopPreciseTimer();

    // Instantly dismiss recording mode
    setIsRecording(false);
    setIsPaused(false);
    setRecordingSeconds(0);

    try {
      if (recorder.isRecording) {
        await recorder.stop();
      }
    } catch {
      // Ignore cancel errors
    } finally {
      void audioRecorderService.resetAudioMode();
    }
  };

  const handleTogglePause = () => {
    try {
      if (isPaused) {
        // Resume recording
        recorder.record();
        setIsPaused(false);
        isPausedRef.current = false;
        startTimeRef.current = Date.now();
      } else {
        // Pause recording
        recorder.pause();
        setIsPaused(true);
        isPausedRef.current = true;
        pausedAccumulatedMsRef.current += Date.now() - startTimeRef.current;
      }
    } catch (err) {
      console.warn('Toggle pause error:', err);
    }
  };

  const handleSendVoice = async () => {
    const finalSeconds = activeSecondsRef.current;
    stopPreciseTimer();

    // Instantly dismiss voice recorder bar and restore text input bar (0ms latency)
    setIsRecording(false);
    setIsPaused(false);
    setRecordingSeconds(0);

    try {
      await recorder.stop();
      const audioUri = recorder.uri;

      if (audioUri && onSendVoiceMessage) {
        // Dispatch immediately without waiting on audio mode teardown
        void onSendVoiceMessage(audioUri, finalSeconds);
      }
    } catch (err) {
      console.warn('Send voice error:', err);
    } finally {
      // Reset audio mode in background (non-blocking)
      void audioRecorderService.resetAudioMode();
    }
  };

  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  return (
    <View className="px-4 py-2">
      {isNearLimit && !isRecording ? (
        <View className="mb-1 flex-row justify-end pr-4">
          <Text
            className={`text-[10px] font-bold ${
              text.length >= MAX_CHAR_COUNT ? 'text-rose-500' : 'text-amber-500'
            }`}
          >
            {text.length}/{MAX_CHAR_COUNT}
          </Text>
        </View>
      ) : null}

      {isRecording ? (
        /* =========================================================
         * MESSENGER-STYLE VOICE RECORDING BAR (CleanQo Color Palette)
         * ========================================================= */
        <View className="flex-row items-center justify-between">
          {/* Left: Discard / Trash Icon (CleanQo accent.rose #F43F5E) */}
          <TouchableOpacity
            onPress={handleCancelRecording}
            activeOpacity={0.7}
            className="h-11 w-11 items-center justify-center rounded-full bg-rose-50 border border-rose-100 dark:bg-rose-950 dark:border-rose-800"
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Feather name="trash-2" size={19} color={themeColor('#F43F5E')} />
          </TouchableOpacity>

          {/* Center Pill: CleanQo Primary Cyan Capsule + White Controls */}
          <View
            style={themeStyle({
              backgroundColor: '#01B5E5', // CleanQo Primary DEFAULT
              borderRadius: 24,
              height: 48,
              shadowColor: '#01B5E5',
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.18,
              shadowRadius: 5,
              elevation: 2,
            })}
            className="flex-1 flex-row items-center px-3 mx-2 justify-between"
          >
            {/* White Circular Pause/Resume Toggle with CleanQo Sky Blue Icon */}
            <TouchableOpacity
              onPress={handleTogglePause}
              activeOpacity={0.8}
              style={{ width: 28, height: 28, borderRadius: 14 }}
              className="bg-white items-center justify-center shadow-xs dark:bg-slate-900"
            >
              <Feather name={isPaused ? 'play' : 'pause'} size={13} color={themeColor('#0284C7')} />
            </TouchableOpacity>

            {/* Live Audio Waveform Bars / Dots in Crisp CleanQo White (GPU-accelerated) */}
            <View className="flex-1 flex-row items-center justify-center mx-2 gap-[3px] overflow-hidden">
              {BASE_BAR_HEIGHTS.map((baseH, idx) => {
                const anim = waveAnims[idx % WAVE_BAR_VARIANTS];
                return (
                  <Animated.View
                    key={idx}
                    style={themeStyle({
                      width: 2.5,
                      height: baseH,
                      borderRadius: 1.25,
                      backgroundColor: '#FFFFFF',
                      opacity: isPaused ? 0.35 : 0.98,
                      transform: [{ scaleY: anim }],
                    })}
                  />
                );
              })}
            </View>

            {/* Duration Timer counting 1-by-1 (0:01, 0:02, 0:03...) in CleanQo White */}
            <Text
              style={{
                fontVariant: ['tabular-nums'],
              }}
              className="text-xs font-bold text-white tracking-wide mr-1"
            >
              {formatTimer(recordingSeconds)}
            </Text>
          </View>

          {/* Right: Send Paper-Airplane Button (CleanQo Primary Cyan #01B5E5) */}
          <TouchableOpacity
            onPress={handleSendVoice}
            activeOpacity={0.8}
            className="h-11 w-11 items-center justify-center rounded-full bg-[#01B5E5] shadow-xs"
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Feather
              name="send"
              size={18}
              color={themeColor('#FFFFFF')}
              style={{ marginLeft: 2 }}
            />
          </TouchableOpacity>
        </View>
      ) : (
        /* =========================================================
         * STANDARD TEXT INPUT BAR + CIRCULAR SEND / MIC BUTTON
         * ========================================================= */
        <View className="flex-row items-end gap-2.5">
          {/* Main Input Container */}
          <View
            className="flex-1 flex-row items-end bg-white px-3.5 py-1.5 shadow-sm border border-slate-100 dark:bg-slate-900 dark:border-slate-800"
            style={{
              borderRadius: 24,
              minHeight: 46,
            }}
          >
            {/* Plus / Suggestions Toggle Button */}
            {onToggleSuggestions ? (
              <TouchableOpacity
                onPress={onToggleSuggestions}
                activeOpacity={0.7}
                className={`mr-1.5 h-8 w-8 items-center justify-center rounded-full mb-0.5 ${
                  showSuggestions ? 'bg-primary/20' : 'bg-[#E0F7FC] dark:bg-[#083344]'
                }`}
              >
                <Feather
                  name={showSuggestions ? 'x' : 'plus'}
                  size={16}
                  color={themeColor('#01B5E5')}
                />
              </TouchableOpacity>
            ) : (
              <View className="mr-1.5 h-8 w-8 items-center justify-center rounded-full bg-[#E0F7FC] mb-0.5 dark:bg-[#083344]">
                <Feather name="paperclip" size={15} color={themeColor('#01B5E5')} />
              </View>
            )}

            {/* Text Input - Always interactive without locking the user out */}
            <TextInput
              keyboardAppearance={themeKeyboardAppearance()}
              ref={inputRef}
              value={text}
              onChangeText={setText}
              placeholder={placeholder || t('Type your message...')}
              placeholderTextColor={themeColor('#94A3B8')}
              maxLength={MAX_CHAR_COUNT}
              multiline
              className="max-h-28 flex-1 px-1.5 text-sm font-medium text-slate-800 dark:text-slate-200"
              style={{
                textAlignVertical: 'top',
                paddingTop: Platform.OS === 'ios' ? 8 : 6,
                paddingBottom: Platform.OS === 'ios' ? 8 : 6,
                minHeight: 34,
              }}
              returnKeyType="default"
              blurOnSubmit={false}
            />
          </View>

          {/* Circular Action / Send / Mic Button */}
          <TouchableOpacity
            onPress={canSend ? handleSend : handleStartVoiceRecording}
            disabled={isLoading && !canSend}
            activeOpacity={0.8}
            className="h-11 w-11 items-center justify-center rounded-full shadow-sm bg-[#01B5E5] mb-0.5"
          >
            {isLoading && !canSend ? (
              <ActivityIndicator size="small" color={themeColor('#FFFFFF')} />
            ) : (
              <Feather
                name={canSend ? 'arrow-up' : 'mic'}
                size={18}
                color={themeColor('#FFFFFF')}
              />
            )}
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
});
