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
    void bubblesVoiceService.warmup(language, true);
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
  const operationRef = useRef(0);
  const requestRef = useRef<AbortController | null>(null);
  const speechStreamRef = useRef<ReturnType<typeof bubblesVoiceService.createStream> | null>(null);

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
      requestRef.current?.abort();

      if (timerRef.current) {
        clearInterval(timerRef.current);
      }

      bubblesVoiceService.stop();
    };
  }, []);

  const startListening = useCallback(async () => {
    const operation = ++operationRef.current;

    requestRef.current?.abort();
    isCancelledRef.current = false;
    setError(null);
    setTranscription(null);

    // Stop replies while allowing an idle, silent voice warmup to finish.
    await bubblesVoiceService.stop(true);
    setIsPlayingVoice(false);

    // Warm up local on-device mascot voice in background ahead of time
    bubblesVoiceService.warmup().catch(() => {});

    const hasPermission = await audioRecorderService.ensurePermissions();

    if (operation !== operationRef.current) return false;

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

      if (operation !== operationRef.current) return false;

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
      if (operation !== operationRef.current) return false;

      const msg = err instanceof Error ? err.message : t('Could not start recording.');

      setError(msg);
      setIsRecording(false);

      return false;
    }
  }, [recorder, t]);

  const stopAndSend = useCallback(async () => {
    const operation = operationRef.current;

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
      if (operation !== operationRef.current) return;

      if (isCancelledRef.current) {
        setIsProcessing(false);

        return;
      }

      const audioUri = recorder.uri;

      if (!audioUri) {
        throw new Error(t('No audio file was generated from recording.'));
      }

      // The speech session warms its model while the server prepares the reply.
      const request = new AbortController();

      requestRef.current = request;

      const speech = autoSpeakResponse
        ? bubblesVoiceService.createStream({
            language,
            onStart: () => {
              if (!request.signal.aborted) setIsPlayingVoice(true);
            },
            onDone: () => {
              if (!request.signal.aborted) setIsPlayingVoice(false);
            },
            onStopped: () => {
              if (!request.signal.aborted) setIsPlayingVoice(false);
            },
            onError: () => {
              if (!request.signal.aborted) setIsPlayingVoice(false);
            },
          })
        : null;

      speechStreamRef.current = speech;

      const result = await sendVoiceMessage(role, audioUri, undefined, {
        signal: request.signal,
        onTranscription: (text) => {
          if (!request.signal.aborted) setTranscription(text);
        },
        onText: (text) => {
          if (request.signal.aborted || isCancelledRef.current || !text.trim()) return;

          setAiResponse(text);
          speech?.update(text);
        },
      });

      // CRITICAL: If the user navigated away or closed the modal while waiting for AI response,
      // bail out immediately! Do not update UI and do not speak!
      if (operation !== operationRef.current) return;

      if (isCancelledRef.current) {
        setIsProcessing(false);

        return;
      }

      if (!result) {
        speech?.stop();

        throw new Error(useBubblesStore.getState().error || t('Voice command failed.'));
      }

      if (!result.transcription) {
        speech?.stop();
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

      speech?.finish(result.response);
    } catch (err) {
      if (isCancelledRef.current || operation !== operationRef.current) return;

      speechStreamRef.current?.stop();

      const msg = err instanceof Error ? err.message : t('Voice command processing failed.');

      setError(msg);
      setIsProcessing(false);
    }
  }, [recorder, role, sendVoiceMessage, autoSpeakResponse, onSuccess, t, language]);

  const cancelListening = useCallback(async () => {
    operationRef.current++;
    isCancelledRef.current = true;
    requestRef.current?.abort();
    speechStreamRef.current?.stop();
    setIsProcessing(false);
    setAiResponse(null);
    setTranscription(null);
    setError(null);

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
    speechStreamRef.current?.stop();
    setIsPlayingVoice(false);
    bubblesVoiceService.stop();
  }, []);

  const sendTextReply = useCallback(
    async (text: string) => {
      if (isProcessing || isRecording || useBubblesStore.getState().isLoading) return;

      const operation = ++operationRef.current;

      isCancelledRef.current = false;
      stopSpeaking();
      setError(null);
      setIsProcessing(true);

      try {
        await useBubblesStore.getState().sendMessage(role, text);

        if (isCancelledRef.current || operation !== operationRef.current) return;

        const state = useBubblesStore.getState();

        if (state.error) throw new Error(state.error);

        const messages = state.sessions[role].messages;
        const reply = messages[messages.length - 1];

        if (reply?.sender !== 'bubbles') return;

        setTranscription(text);
        setAiResponse(reply.text);
        onSuccess?.(text, reply.text);

        if (autoSpeakResponse) {
          setIsPlayingVoice(true);
          bubblesVoiceService.speak(reply.text, {
            onDone: () => setIsPlayingVoice(false),
            onStopped: () => setIsPlayingVoice(false),
            onError: () => setIsPlayingVoice(false),
          });
        }
      } catch (err) {
        if (!isCancelledRef.current && operation === operationRef.current) {
          setError(err instanceof Error ? err.message : t('Failed to send message.'));
        }
      } finally {
        if (!isCancelledRef.current && operation === operationRef.current) setIsProcessing(false);
      }
    },
    [isProcessing, isRecording, stopSpeaking, role, onSuccess, autoSpeakResponse, t],
  );

  const toggleSpeakResponse = useCallback(() => {
    if (!aiResponse || isRecording) return;

    if (isPlayingVoice) {
      speechStreamRef.current?.stop();
      bubblesVoiceService.stop();
      setIsPlayingVoice(false);
    } else {
      if (isProcessing) return;

      setIsPlayingVoice(true);
      bubblesVoiceService.speak(aiResponse, {
        onDone: () => setIsPlayingVoice(false),
        onStopped: () => setIsPlayingVoice(false),
        onError: () => setIsPlayingVoice(false),
      });
    }
  }, [aiResponse, isPlayingVoice, isProcessing, isRecording]);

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
    sendTextReply,
  };
}
