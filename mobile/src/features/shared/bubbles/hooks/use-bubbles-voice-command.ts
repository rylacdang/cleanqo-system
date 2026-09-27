import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';
import { RecordingPresets, useAudioRecorder } from 'expo-audio';
import { audioRecorderService } from '@/services/voice/audio-recorder.service';
import { bubblesVoiceService } from '@/services/voice/bubbles-voice.service';
import { useBubblesStore } from '@/store/use-bubbles-store';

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
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [transcription, setTranscription] = useState<string | null>(null);
  const [aiResponse, setAiResponse] = useState<string | null>(null);
  const [isPlayingVoice, setIsPlayingVoice] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY, (status) => {
    if (status.isFinished && isRecording) {
      setIsRecording(false);
    }
  });

  const sendVoiceMessage = useBubblesStore((state) => state.sendVoiceMessage);

  // Clear timer on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
      bubblesVoiceService.stop();
    };
  }, []);

  const startListening = useCallback(async () => {
    setError(null);
    setTranscription(null);
    setAiResponse(null);

    // Stop active speech playback if any
    await bubblesVoiceService.stop();
    setIsPlayingVoice(false);

    const hasPermission = await audioRecorderService.ensurePermissions();
    if (!hasPermission) {
      Alert.alert(
        'Microphone Permission Required',
        'CleanQo needs microphone access to listen to your voice commands. Please enable it in device settings.',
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
      const msg = err instanceof Error ? err.message : 'Could not start recording.';
      setError(msg);
      setIsRecording(false);
      return false;
    }
  }, [recorder]);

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

      const audioUri = recorder.uri;
      if (!audioUri) {
        throw new Error('No audio file was generated from recording.');
      }

      const result = await sendVoiceMessage(role, audioUri);

      if (!result || !result.transcription) {
        setTranscription(null);
        setAiResponse(
          result?.response || "I couldn't quite hear what you said. Please try speaking again!",
        );
        setIsProcessing(false);
        return;
      }

      setTranscription(result.transcription);
      setAiResponse(result.response);
      setIsProcessing(false);
      onSuccess?.(result.transcription, result.response);

      if (autoSpeakResponse && result.response) {
        setIsPlayingVoice(true);
        bubblesVoiceService.speak(result.response, {
          onDone: () => setIsPlayingVoice(false),
          onStopped: () => setIsPlayingVoice(false),
          onError: () => setIsPlayingVoice(false),
        });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Voice command processing failed.';
      setError(msg);
      setIsProcessing(false);
    }
  }, [recorder, role, sendVoiceMessage, autoSpeakResponse, onSuccess]);

  const cancelListening = useCallback(async () => {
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
  }, [recorder]);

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
  };
}
