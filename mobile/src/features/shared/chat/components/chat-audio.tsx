import { useCallback, useEffect } from 'react';
import { useFocusEffect } from 'expo-router';
import { ActivityIndicator, AppState, Text, TouchableOpacity, View } from 'react-native';
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import Feather from '@expo/vector-icons/Feather';
import { useTranslation } from '@/localization';
import { themeColor } from '@/theme';
import { toast } from '@/components/ui/sonner';
import { ChatVoiceWaveform } from './chat-voice-waveform';

const formatTime = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

export function ChatAudio({ uri, isMine = false }: { uri: string; isMine?: boolean }) {
  const { t } = useTranslation();
  const player = useAudioPlayer({ uri }, { updateInterval: 250 });
  const status = useAudioPlayerStatus(player);
  const foreground = isMine ? '#FFFFFF' : themeColor('#475569');
  useFocusEffect(
    useCallback(
      () => () => {
        try {
          player.pause();
        } catch {
          /* The player may already be released on unmount. */
        }
      },
      [player],
    ),
  );
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') player.pause();
    });
    return () => subscription.remove();
  }, [player]);

  const toggle = async () => {
    try {
      if (status.error) {
        player.replace({ uri });
        return;
      }
      if (status.playing) {
        player.pause();
        return;
      }
      await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
      if (status.didJustFinish || (status.duration > 0 && status.currentTime >= status.duration))
        await player.seekTo(0);
      player.play();
    } catch {
      toast.error(t('Could not play voice message. Please try again.'));
    }
  };

  return (
    <View
      className={`max-w-full flex-row items-center gap-2 rounded-[22px] px-2 py-1.5 ${isMine ? 'bg-primary' : 'border border-slate-100 bg-white dark:border-slate-700 dark:bg-slate-800'}`}
      style={{ width: 244 }}
    >
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={t(
          status.error ? 'Retry' : status.playing ? 'Pause voice message' : 'Play voice message',
        )}
        disabled={!status.isLoaded && !status.error}
        onPress={toggle}
        className="h-11 w-11 items-center justify-center rounded-full"
      >
        {(!status.isLoaded || status.isBuffering) && !status.error ? (
          <ActivityIndicator color={foreground} />
        ) : (
          <Feather
            name={status.error ? 'refresh-cw' : status.playing ? 'pause' : 'play'}
            size={20}
            color={foreground}
          />
        )}
      </TouchableOpacity>
      {status.error ? (
        <Text className="flex-1 text-xs" style={{ color: foreground }}>
          {t('Could not load audio')}
        </Text>
      ) : (
        <ChatVoiceWaveform
          color={foreground}
          progress={status.duration > 0 ? Math.min(1, status.currentTime / status.duration) : 0}
        />
      )}
      <Text
        className="min-w-8 pr-2 text-right text-xs font-semibold"
        style={{ color: foreground, fontVariant: ['tabular-nums'] }}
      >
        {formatTime(
          status.playing || status.currentTime > 0 ? status.currentTime : status.duration,
        )}
      </Text>
    </View>
  );
}
