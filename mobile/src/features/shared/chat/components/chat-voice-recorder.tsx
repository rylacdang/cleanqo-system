import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { ActivityIndicator, AppState, Platform, Text, TouchableOpacity, View } from 'react-native';
import { RecordingPresets, useAudioRecorder, useAudioRecorderState } from 'expo-audio';
import { File } from 'expo-file-system';
import Feather from '@expo/vector-icons/Feather';
import { audioRecorderService } from '@/services/voice/audio-recorder.service';
import { toast } from '@/components/ui/sonner';
import { useTranslation } from '@/localization';
import { themeColor } from '@/theme';
import type { ChatUploadAttachment } from '@/types/chat';
import { ChatVoiceWaveform } from './chat-voice-waveform';

const RECORDING_OPTIONS = { ...RecordingPresets.HIGH_QUALITY, isMeteringEnabled: true };

export function ChatVoiceRecorder({
  onRecorded,
  onCancel,
}: {
  onRecorded: (attachment: ChatUploadAttachment) => void;
  onCancel: () => void;
}) {
  const { t } = useTranslation();
  const recorder = useAudioRecorder(RECORDING_OPTIONS);
  const status = useAudioRecorderState(recorder, 250);
  const [busy, setBusy] = useState(true);
  const [levels, setLevels] = useState<number[]>(Array(18).fill(4));
  const finishing = useRef(false);
  const mounted = useRef(true);
  const seconds = Math.floor(status.durationMillis / 1000);
  useEffect(() => {
    const interval = setInterval(() => {
      const current = recorder.getStatus();
      if (!current.isRecording) return;
      const level = Math.max(4, Math.min(32, ((current.metering ?? -60) + 60) / 2));
      setLevels((previous) => [...previous.slice(1), level]);
    }, 250);
    return () => clearInterval(interval);
  }, [recorder]);
  useFocusEffect(useCallback(() => onCancel, [onCancel]));

  useEffect(() => {
    let cancelled = false;
    mounted.current = true;
    void (async () => {
      try {
        const granted = await audioRecorderService.ensurePermissions();
        if (cancelled) return;
        if (!granted) {
          toast.error(t('Microphone access is required to send voice messages.'));
          onCancel();
          return;
        }
        await audioRecorderService.prepareAudioMode();
        await recorder.prepareToRecordAsync();
        if (cancelled) {
          await audioRecorderService.resetAudioMode();
          return;
        }
        recorder.record();
        setBusy(false);
      } catch {
        if (!cancelled) {
          toast.error(t('Could not start audio recording. Please try again.'));
          onCancel();
        }
      }
    })();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'background' || (state === 'inactive' && recorder.isRecording)) onCancel();
    });
    return () => {
      cancelled = true;
      mounted.current = false;
      subscription.remove();
      void (async () => {
        try {
          if (recorder.isRecording) await recorder.stop();
        } finally {
          await audioRecorderService.resetAudioMode();
        }
      })().catch(() => undefined);
    };
  }, [onCancel, recorder, t]);

  const finish = async () => {
    if (busy || finishing.current) return;
    finishing.current = true;
    setBusy(true);
    try {
      await recorder.stop();
      await audioRecorderService.resetAudioMode();
      const uri = recorder.uri;
      if (!mounted.current) return;
      if (!uri) throw new Error('No recording file was generated.');
      const file = Platform.OS === 'web' ? await (await fetch(uri)).blob() : undefined;
      const size = file?.size ?? new File(uri).size;
      if (!size || size > 10 * 1024 * 1024) {
        toast.error(t('Choose a file smaller than 10 MB.'));
        onCancel();
        return;
      }
      if (!mounted.current) return;
      onRecorded({
        uri,
        file,
        size,
        name:
          Platform.OS === 'web' && !file?.type.includes('mp4')
            ? 'voice-message.webm'
            : 'voice-message.m4a',
        mimeType: file?.type || 'audio/mp4',
      });
    } catch {
      if (mounted.current) {
        toast.error(t('Could not save the recording. Please try again.'));
        onCancel();
      }
    }
  };

  return (
    <View className="flex-row items-center gap-1">
      <View className="min-w-0 flex-1 flex-row items-center gap-2 rounded-full bg-sky-50 px-1.5 py-1 dark:bg-sky-950">
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={t('Stop recording and preview')}
          disabled={busy}
          onPress={finish}
          className="h-11 w-11 items-center justify-center rounded-full"
        >
          <View className="h-8 w-8 items-center justify-center rounded-full bg-primary">
            {busy ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <View className="h-3 w-3 rounded-sm bg-white" />
            )}
          </View>
        </TouchableOpacity>
        <ChatVoiceWaveform heights={levels} color={themeColor('#01B5E5')} />
        <View className="mr-1 rounded-full bg-white px-2.5 py-1.5 dark:bg-slate-900">
          <Text
            className="text-xs font-semibold text-primary"
            style={{ fontVariant: ['tabular-nums'] }}
          >
            {`${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`}
          </Text>
        </View>
      </View>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={t('Cancel recording')}
        onPress={onCancel}
        className="h-11 w-11 items-center justify-center rounded-full"
      >
        <Feather name="x-circle" size={22} color={themeColor('#01B5E5')} />
      </TouchableOpacity>
    </View>
  );
}
