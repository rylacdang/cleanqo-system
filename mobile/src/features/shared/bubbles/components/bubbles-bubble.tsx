import { themeColor, useTheme } from '@/theme';
import { useTranslation } from '@/localization';
import React, { useState } from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { BubblesMessage } from '@/types/bubbles';
import { bubblesVoiceService } from '@/services/voice/bubbles-voice.service';
import { BubblesMarkdown } from './bubbles-markdown';
import { BubblesResponseHeader } from './bubbles-response-header';
import { BubblesConfirmationActions } from './bubbles-confirmation-actions';
import type { BubblesConfirmation } from '../utils/confirmation-intent';

interface BubblesBubbleProps {
  message: BubblesMessage;
  onRetry?: (text: string) => void;
  onCopy?: (text: string) => void;
  confirmation?: BubblesConfirmation | null;
  onConfirm?: (text: string) => void;
  disabled?: boolean;
}

export const BubblesBubble = React.memo(function BubblesBubble({
  message,
  onRetry,
  onCopy,
  confirmation,
  onConfirm,
  disabled = false,
}: BubblesBubbleProps) {
  useTheme();
  const { t } = useTranslation();
  const isUser = message.sender === 'user';
  const [feedback, setFeedback] = useState<'liked' | 'disliked' | null>(null);
  const [copied, setCopied] = useState(false);
  const [isSpeakingThis, setIsSpeakingThis] = useState(false);

  const handleToggleSpeak = async () => {
    if (isSpeakingThis) {
      await bubblesVoiceService.stop();
      setIsSpeakingThis(false);
    } else {
      setIsSpeakingThis(true);
      await bubblesVoiceService.speak(message.text, {
        onDone: () => setIsSpeakingThis(false),
        onStopped: () => setIsSpeakingThis(false),
        onError: () => setIsSpeakingThis(false),
      });
    }
  };

  const handleCopy = () => {
    setCopied(true);
    onCopy?.(message.text);
    setTimeout(() => setCopied(false), 2000);
  };

  if (isUser) {
    return (
      <View className="my-2.5 flex-row justify-end items-end px-4">
        {/* User Message Bubble */}
        <View className="max-w-[85%]">
          <View className="rounded-2xl bg-white px-4 py-3 shadow-xs border border-slate-100 dark:bg-slate-900 dark:border-slate-800">
            <Text className="text-sm font-normal leading-relaxed text-slate-800 dark:text-slate-200">
              {message.text}
            </Text>
            {message.status === 'sending' ? (
              <View className="mt-1.5 flex-row items-center gap-1.5">
                <ActivityIndicator size="small" color={themeColor('#94A3B8')} />
                <Text className="text-[11px] font-medium text-slate-400 dark:text-slate-400">
                  {t('Transcribing voice...')}
                </Text>
              </View>
            ) : null}
          </View>
        </View>
      </View>
    );
  }

  return (
    <View className="mt-1 mb-0 px-4">
      <BubblesResponseHeader />

      <View className="w-full">
        <View className="px-4 pt-1 pb-0">
          <BubblesMarkdown content={message.text} streaming={message.status === 'streaming'} />
        </View>

        {confirmation && onConfirm ? (
          <BubblesConfirmationActions
            key={message.id}
            confirmation={confirmation}
            disabled={disabled}
            onReply={onConfirm}
          />
        ) : null}

        {/* Action icons row under bot response */}
        {message.status === 'sent' ? (
          <View className="flex-row items-center px-1">
            {/* Copy Icon */}
            <TouchableOpacity
              onPress={handleCopy}
              activeOpacity={0.7}
              className="h-11 w-11 shrink-0 items-center justify-center"
              accessibilityRole="button"
              accessibilityLabel={copied ? t('Response copied') : t('Copy response')}
            >
              <Feather
                name={copied ? 'check' : 'copy'}
                size={14}
                color={themeColor(copied ? '#01B5E5' : '#94A3B8')}
              />
            </TouchableOpacity>

            {/* Speaker / Listen to Bubbles Mascot Voice */}
            <TouchableOpacity
              onPress={handleToggleSpeak}
              activeOpacity={0.7}
              className="h-11 w-11 shrink-0 items-center justify-center"
              accessibilityRole="button"
              accessibilityLabel={
                isSpeakingThis ? t('Stop spoken response') : t('Listen to response')
              }
            >
              <Feather
                name={isSpeakingThis ? 'volume-2' : 'volume-1'}
                size={14}
                color={themeColor(isSpeakingThis ? '#01B5E5' : '#94A3B8')}
              />
            </TouchableOpacity>

            {/* Thumbs Up */}
            <TouchableOpacity
              onPress={() => setFeedback(feedback === 'liked' ? null : 'liked')}
              activeOpacity={0.7}
              className="h-11 w-11 shrink-0 items-center justify-center"
              accessibilityRole="button"
              accessibilityLabel={t('Like response')}
              accessibilityState={{ selected: feedback === 'liked' }}
            >
              <Feather
                name="thumbs-up"
                size={14}
                color={themeColor(feedback === 'liked' ? '#01B5E5' : '#94A3B8')}
              />
            </TouchableOpacity>

            {/* Thumbs Down */}
            <TouchableOpacity
              onPress={() => setFeedback(feedback === 'disliked' ? null : 'disliked')}
              activeOpacity={0.7}
              className="h-11 w-11 shrink-0 items-center justify-center"
              accessibilityRole="button"
              accessibilityLabel={t('Dislike response')}
              accessibilityState={{ selected: feedback === 'disliked' }}
            >
              <Feather
                name="thumbs-down"
                size={14}
                color={themeColor(feedback === 'disliked' ? '#E11D48' : '#94A3B8')}
              />
            </TouchableOpacity>

            {/* Regenerate / Retry */}
            {onRetry ? (
              <TouchableOpacity
                onPress={() => onRetry(message.text)}
                activeOpacity={0.7}
                className="h-11 w-11 shrink-0 items-center justify-center"
                accessibilityRole="button"
                accessibilityLabel={t('Regenerate response')}
              >
                <Feather name="rotate-cw" size={14} color={themeColor('#94A3B8')} />
              </TouchableOpacity>
            ) : null}
          </View>
        ) : null}
      </View>
    </View>
  );
});
