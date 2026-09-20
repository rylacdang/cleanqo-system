import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { ChatMessage } from '@/types/chat';

interface ChatBubbleProps {
  message: ChatMessage;
  isMine: boolean;
  showAvatar?: boolean;
  showTime?: boolean;
}

export const ChatBubble = React.memo(function ChatBubble({
  message,
  isMine,
  showAvatar = true,
}: ChatBubbleProps) {
  // Messenger behavior: time + Seen are hidden until you tap the bubble.
  const [expanded, setExpanded] = useState(false);
  const formatTime = (dateString?: string | null) => {
    if (!dateString) return '';
    try {
      const d = new Date(dateString);
      return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    } catch {
      return '';
    }
  };

  const initials = message.sender.name
    ? message.sender.name
        .split(' ')
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'U';

  const hasImage = Boolean(message.attachment && message.attachment.type === 'image');
  const hasBody = Boolean(message.body);

  return (
    <View className="px-4" style={{ marginVertical: 2 }}>
      <View className={`flex-row ${isMine ? 'justify-end' : 'justify-start'}`}>
        {!isMine && (
          <View
            style={{ width: 36, marginRight: 8, alignItems: 'center', justifyContent: 'flex-end' }}
          >
            {showAvatar ? (
              <View className="h-8 w-8 items-center justify-center rounded-full border border-primary/20 bg-primary/10">
                <Text className="text-[11px] font-black text-primary">{initials}</Text>
              </View>
            ) : (
              <View className="h-8 w-8" />
            )}
          </View>
        )}

        <View
          style={{
            maxWidth: isMine ? '78%' : '72%',
            alignItems: isMine ? 'flex-end' : 'flex-start',
            flexShrink: 1,
          }}
        >
          <Pressable onPress={() => setExpanded((v) => !v)}>
            {hasImage && (
              <View
                className="overflow-hidden border border-slate-200"
                style={{
                  borderRadius: 18,
                  borderBottomRightRadius: isMine ? 4 : 18,
                  borderBottomLeftRadius: isMine ? 18 : 4,
                  backgroundColor: '#F1F5F9',
                }}
              >
                <Image
                  source={{ uri: message.attachment!.url }}
                  style={{ width: 220, height: 160 }}
                  contentFit="cover"
                  transition={200}
                />
              </View>
            )}

            {hasBody && (
              <View
                style={{
                  marginTop: hasImage ? 4 : 0,
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  borderRadius: 18,
                  borderBottomRightRadius: isMine ? 4 : 18,
                  borderBottomLeftRadius: isMine ? 18 : 4,
                  backgroundColor: isMine ? '#01B5E5' : '#FFFFFF',
                  borderWidth: isMine ? 0 : 1,
                  borderColor: '#E2E8F0',
                }}
              >
                <Text
                  style={{
                    fontSize: 15,
                    lineHeight: 20,
                    color: isMine ? '#FFFFFF' : '#0F172A',
                  }}
                >
                  {message.body}
                </Text>
              </View>
            )}
          </Pressable>
        </View>

        {isMine && <View style={{ width: 8 }} />}
      </View>

      {expanded ? (
        <Text
          style={{
            marginTop: 2,
            fontSize: 10,
            color: '#94A3B8',
            textAlign: isMine ? 'right' : 'left',
            marginLeft: isMine ? 0 : 44,
            marginRight: isMine ? 8 : 0,
            alignSelf: isMine ? 'flex-end' : 'flex-start',
          }}
        >
          {formatTime(message.created_at)}
          {isMine && message.is_read ? ' · Seen' : ''}
        </Text>
      ) : null}
    </View>
  );
});
