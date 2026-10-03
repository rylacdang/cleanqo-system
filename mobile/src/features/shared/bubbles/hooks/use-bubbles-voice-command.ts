import { useTranslation } from '@/localization';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';
import { RecordingPresets, useAudioRecorder } from 'expo-audio';
import { audioRecorderService } from '@/services/voice/audio-recorder.service';
import { bubblesVoiceService } from '@/services/voice/bubbles-voice.service';
import { useBubblesStore } from '@/store/use-bubbles-store';
import { useLanguageStore } from '@/store/use-language-store';

export interface UseBubblesVoiceCommandOptions {
  role: 'customer' | 'staff';
  autoSpeakResponse?: boolean;
  onSuccess?: (transcription: string, response: string) => void;
}

export function useBubblesVoiceCommand({
  role,
  autoSpeakResponse = true,
  onSuccess,
}: UseBubblesVoiceCommandOptions) {
  const { t } = useTranslation();
  const language = useLanguageStore((state) => state.language);
  useEffect(() => {
    void bubblesVoiceService.warmup(language);
  }, [language]);
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [transcription, setTranscription] = useState<string | null>(null);
  const [aiResponse, setAiResponse] = useState<string | null>(null);
  const [isPlayingVoice, setIsPlayingVoice] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isCancelledRef = useRef(false);

  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY, (status) => {
    if (status.isFinished && isRecording) {
      setIsRecording(false);
    }
  });

  const sendVoiceMessage = useBubblesStore((state) => state.sendVoiceMessage);

  // Clear timer and cancel any active/pending speech on unmount
  useEffect(() => {
    return () => {
      isCancelledRef.current = true;
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
      bubblesVoiceService.stop();
    };
  }, []);

  const startListening = useCallback(async () => {
    isCancelledRef.current = false;
    setError(null);
    setTranscription(null);
    setAiResponse(null);

    // Stop active speech playback if any
    await bubblesVoiceService.stop();
    setIsPlayingVoice(false);

    // Warm up local on-device mascot voice in background ahead of time
    bubblesVoiceService.warmup().catch(() => {});

    const hasPermission = await audioRecorderService.ensurePermissions();
    if (!hasPermission) {
      Alert.alert(
        t('Microphone Permission Required'),
        t(
          'CleanQo needs microphone access to listen to your voice commands. Please enable it in device settings.',
        ),
      );
      return false;
    }

    try {
      await audioRecorderService.prepareAudioMode();
      await recorder.prepareToRecordAsync();
      recorder.record();

      setIsRecording(true);
      setRecordingSeconds(0);

      if (timerRef.current) clearInterval(timerRef.current);
      const startTime = Date.now();
      let lastSec = 0;
      timerRef.current = setInterval(() => {
        const sec = Math.floor((Date.now() - startTime) / 1000);
        if (sec !== lastSec) {
          lastSec = sec;
          setRecordingSeconds(sec);
        }
      }, 100);

      return true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : t('Could not start recording.');
      setError(msg);
      setIsRecording(false);
      return false;
    }
  }, [recorder, t]);

  const stopAndSend = useCallback(async () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    if (!recorder.isRecording) {
      setIsRecording(false);
      return;
    }

    setIsRecording(false);
    setIsProcessing(true);
    setError(null);

    try {
      await recorder.stop();
      await audioRecorderService.resetAudioMode();

      // Bail out if user closed the modal or cancelled during stop
      if (isCancelledRef.current) {
        setIsProcessing(false);
        return;
      }

      const audioUri = recorder.uri;
      if (!audioUri) {
        throw new Error(t('No audio file was generated from recording.'));
      }

      // Load the speech model while the server transcribes and generates its reply.
      if (autoSpeakResponse) void bubblesVoiceService.warmup(undefined, true);
      const result = await sendVoiceMessage(role, audioUri);

      // CRITICAL: If the user navigated away or closed the modal while waiting for AI response,
      // bail out immediately! Do not update UI and do not speak!
      if (isCancelledRef.current) {
        setIsProcessing(false);
        return;
      }

      if (!result || !result.transcription) {
        setTranscription(null);
        setAiResponse(
          result?.response || t("I couldn't quite hear what you said. Please try speaking again!"),
        );
        setIsProcessing(false);
        return;
      }

      setTranscription(result.transcription);
      setAiResponse(result.response);
      setIsProcessing(false);
      onSuccess?.(result.transcription, result.response);

      if (autoSpeakResponse && result.response && !isCancelledRef.current) {
        setIsPlayingVoice(true);
        bubblesVoiceService.speak(result.response, {
          onDone: () => setIsPlayingVoice(false),
          onStopped: () => setIsPlayingVoice(false),
          onError: () => setIsPlayingVoice(false),
        });
      }
    } catch (err) {
      if (isCancelledRef.current) return;
      const msg = err instanceof Error ? err.message : t('Voice command processing failed.');
      setError(msg);
      setIsProcessing(false);
    }
  }, [recorder, role, sendVoiceMessage, autoSpeakResponse, onSuccess, t]);

  const cancelListening = useCallback(async () => {
    isCancelledRef.current = true;
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    try {
      if (recorder.isRecording) {
        await recorder.stop();
      }
      await audioRecorderService.resetAudioMode();
    } catch {
      // Ignore cancel errors
    }

    setIsRecording(false);
    setRecordingSeconds(0);
    setIsPlayingVoice(false);
    bubblesVoiceService.stop();
  }, [recorder]);

  const stopSpeaking = useCallback(() => {
    isCancelledRef.current = true;
    setIsPlayingVoice(false);
    bubblesVoiceService.stop();
  }, []);

  const toggleSpeakResponse = useCallback(() => {
    if (!aiResponse) return;

    if (isPlayingVoice) {
      bubblesVoiceService.stop();
      setIsPlayingVoice(false);
    } else {
      setIsPlayingVoice(true);
      bubblesVoiceService.speak(aiResponse, {
        onDone: () => setIsPlayingVoice(false),
        onStopped: () => setIsPlayingVoice(false),
        onError: () => setIsPlayingVoice(false),
      });
    }
  }, [aiResponse, isPlayingVoice]);

  return {
    isRecording,
    isProcessing,
    recordingSeconds,
    transcription,
    aiResponse,
    isPlayingVoice,
    error,
    startListening,
    stopAndSend,
    cancelListening,
    toggleSpeakResponse,
    stopSpeaking,
  };
}
