import React from 'react';
import { Text, View } from 'react-native';
import { Image } from 'expo-image';
import Feather from '@expo/vector-icons/Feather';
import { ChatMessage } from '@/types/chat';

interface ChatBubbleProps {
  message: ChatMessage;
  isMine: boolean;
}

export const ChatBubble = React.memo(function ChatBubble({ message, isMine }: ChatBubbleProps) {
  const formatTime = (dateString?: string | null) => {
    if (!dateString) return '';
    try {
      const d = new Date(dateString);
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  };

  return (
    <View className={`my-1.5 flex-row px-4 ${isMine ? 'justify-end' : 'justify-start'}`}>
      <View
        className={`max-w-[80%] rounded-2xl p-3.5 ${
          isMine
            ? 'bg-primary rounded-br-xs'
            : 'bg-white rounded-bl-xs border border-slate-100 shadow-xs'
        }`}
      >
        {/* Incoming sender name */}
        {!isMine && (
          <Text className="text-[11px] font-bold text-slate-400 mb-1">{message.sender.name}</Text>
        )}

        {/* Attachment Image (if present) */}
        {message.attachment && message.attachment.type === 'image' && (
          <View className="mb-2 overflow-hidden rounded-xl bg-slate-100">
            <Image
              source={{ uri: message.attachment.url }}
              style={{ width: 220, height: 160 }}
              contentFit="cover"
              transition={200}
            />
          </View>
        )}

        {/* Text Body */}
        {Boolean(message.body) && (
          <Text
            className={`text-[13px] leading-5 ${
              isMine ? 'font-medium text-white' : 'font-medium text-slate-900'
            }`}
          >
            {message.body}
          </Text>
        )}

        {/* Footer: Time & Status */}
        <View className="mt-1 flex-row items-center justify-end">
          <Text className={`text-[10px] ${isMine ? 'text-white/80' : 'text-slate-400'}`}>
            {formatTime(message.created_at)}
          </Text>

          {isMine && (
            <View className="ml-1">
              <Feather
                name={message.is_read ? 'check-circle' : 'check'}
                size={11}
                color={message.is_read ? '#FFFFFF' : 'rgba(255,255,255,0.7)'}
              />
            </View>
          )}
        </View>
      </View>
    </View>
  );
});
