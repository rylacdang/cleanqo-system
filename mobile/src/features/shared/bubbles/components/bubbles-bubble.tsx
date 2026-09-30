import React, { useState } from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';
import { Image } from 'expo-image';
import Feather from '@expo/vector-icons/Feather';
import { BubblesMessage } from '@/types/bubbles';
import { bubblesVoiceService } from '@/services/voice/bubbles-voice.service';
import { BubblesMarkdown } from './bubbles-markdown';

const MASCOT_IMAGE = require('../../../../../assets/images/mascots/frontal-standing-post.avif');

interface BubblesBubbleProps {
  message: BubblesMessage;
  onRetry?: (text: string) => void;
  onCopy?: (text: string) => void;
}

export const BubblesBubble = React.memo(function BubblesBubble({
  message,
  onRetry,
  onCopy,
}: BubblesBubbleProps) {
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

  const formattedTime = (() => {
    try {
      const d = new Date(message.createdAt);
      return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    } catch {
      return '';
    }
  })();

  const handleCopy = () => {
    setCopied(true);
    onCopy?.(message.text);
    setTimeout(() => setCopied(false), 2000);
  };

  if (isUser) {
    return (
      <View className="my-2.5 flex-row justify-end items-end px-4">
        {/* User Message Bubble */}
        <View className="max-w-[78%] mr-2">
          <View className="rounded-2xl bg-white px-4 py-3 shadow-xs border border-slate-100">
            <Text className="text-sm font-normal leading-relaxed text-slate-800">
              {message.text}
            </Text>
            {message.status === 'sending' ? (
              <View className="mt-1.5 flex-row items-center gap-1.5">
                <ActivityIndicator size="small" color="#94A3B8" />
                <Text className="text-[11px] font-medium text-slate-400">
                  Transcribing voice...
                </Text>
              </View>
            ) : null}
          </View>
          {formattedTime ? (
            <Text className="mr-1 mt-1 text-right text-[10px] font-medium text-slate-400">
              {formattedTime}
            </Text>
          ) : null}
        </View>

        {/* User Circular Avatar on the Right */}
        <View
          className="h-11 w-11 items-center justify-center rounded-full bg-[#E0F7FC] border border-[#01B5E5]/25 overflow-hidden"
          style={{ marginBottom: 18 }}
        >
          <Feather name="user" size={19} color="#0284A8" />
        </View>
      </View>
    );
  }

  return (
    <View className="my-2.5 flex-row justify-start items-start px-4">
      {/* Bot Mascot Avatar on Left */}
      <View className="mr-2.5 h-11 w-11 items-center justify-center rounded-full bg-[#E0F7FC] border border-[#01B5E5]/25 shadow-2xs overflow-hidden mt-0.5">
        <Image
          source={MASCOT_IMAGE}
          style={{ width: 44, height: 44, transform: [{ scale: 1.15 }] }}
          contentFit="contain"
        />
      </View>

      <View className="max-w-[78%]">
        {/* Bubbles Message Card */}
        <View className="rounded-2xl bg-white px-4 py-3 shadow-xs border border-slate-100">
          <BubblesMarkdown content={message.text} />
        </View>

        {/* Action icons row under bot response */}
        <View className="flex-row items-center gap-3.5 mt-2 ml-1">
          {/* Copy Icon */}
          <TouchableOpacity
            onPress={handleCopy}
            activeOpacity={0.7}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Feather
              name={copied ? 'check' : 'copy'}
              size={13}
              color={copied ? '#01B5E5' : '#94A3B8'}
            />
          </TouchableOpacity>

          {/* Speaker / Listen to Bubbles Mascot Voice */}
          <TouchableOpacity
            onPress={handleToggleSpeak}
            activeOpacity={0.7}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Feather
              name={isSpeakingThis ? 'volume-2' : 'volume-1'}
              size={13}
              color={isSpeakingThis ? '#01B5E5' : '#94A3B8'}
            />
          </TouchableOpacity>

          {/* Thumbs Up */}
          <TouchableOpacity
            onPress={() => setFeedback(feedback === 'liked' ? null : 'liked')}
            activeOpacity={0.7}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Feather
              name="thumbs-up"
              size={13}
              color={feedback === 'liked' ? '#01B5E5' : '#94A3B8'}
            />
          </TouchableOpacity>

          {/* Thumbs Down */}
          <TouchableOpacity
            onPress={() => setFeedback(feedback === 'disliked' ? null : 'disliked')}
            activeOpacity={0.7}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Feather
              name="thumbs-down"
              size={13}
              color={feedback === 'disliked' ? '#E11D48' : '#94A3B8'}
            />
          </TouchableOpacity>

          {/* Regenerate / Retry */}
          {onRetry ? (
            <TouchableOpacity
              onPress={() => onRetry(message.text)}
              activeOpacity={0.7}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather name="rotate-cw" size={13} color="#94A3B8" />
            </TouchableOpacity>
          ) : null}

          {formattedTime ? (
            <Text className="ml-auto text-[10px] font-medium text-slate-400">{formattedTime}</Text>
          ) : null}
        </View>
      </View>
    </View>
  );
});
