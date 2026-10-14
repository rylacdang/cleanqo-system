import { themeColor, useTheme } from '@/theme';
import { useTranslation } from '@/localization';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { BubblesMarkdown } from './bubbles-markdown';

interface BubblesVoiceResponseProps {
  response: string;
  isStreaming?: boolean;
  isRecording?: boolean;
  isPlayingVoice: boolean;
  onTogglePlayback: () => void;
}

export function BubblesVoiceResponse({
  response,
  isStreaming = false,
  isRecording = false,
  isPlayingVoice,
  onTogglePlayback,
}: BubblesVoiceResponseProps) {
  useTheme();
  const { t } = useTranslation();
  return (
    <View className="min-h-0 flex-1 overflow-hidden">
      <View className="shrink-0 flex-row items-center gap-3 px-4 py-3">
        <View className="h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-primary-100 dark:bg-sky-900">
          <Feather name="message-circle" size={18} color={themeColor('#0284C7')} />
        </View>
        <Text className="flex-1 text-sm font-bold text-primary-900 dark:text-primary-300">
          {t('Bubbles’ answer')}
        </Text>
        <TouchableOpacity
          onPress={onTogglePlayback}
          disabled={isRecording || (isStreaming && !isPlayingVoice)}
          accessibilityRole="button"
          accessibilityLabel={
            isPlayingVoice ? t('Stop spoken response') : t('Play spoken response')
          }
          accessibilityState={{
            selected: isPlayingVoice,
            disabled: isRecording || (isStreaming && !isPlayingVoice),
          }}
          activeOpacity={0.7}
          className={`h-11 w-11 shrink-0 items-center justify-center rounded-full ${
            isPlayingVoice
              ? 'bg-primary'
              : 'border border-primary-100 dark:border-sky-800 bg-primary-50 dark:bg-sky-950'
          }`}
        >
          <Feather
            name={isPlayingVoice ? 'square' : 'play'}
            size={17}
            color={themeColor(isPlayingVoice ? '#FFFFFF' : '#0284C7')}
          />
        </TouchableOpacity>
      </View>
      <ScrollView
        className="min-h-0 flex-1"
        contentContainerClassName="px-5 pb-5 pt-4"
        showsVerticalScrollIndicator
        contentInsetAdjustmentBehavior="never"
        automaticallyAdjustContentInsets={false}
      >
        <BubblesMarkdown content={response} streaming={isStreaming} size="lg" />
      </ScrollView>
    </View>
  );
}
