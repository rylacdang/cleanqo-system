import React, { useRef, useState } from 'react';
import { ActivityIndicator, Platform, Text, TextInput, TouchableOpacity, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';

const MAX_CHAR_COUNT = 500;

interface BubblesInputBarProps {
  onSendMessage: (text: string) => void;
  isLoading?: boolean;
}

export const BubblesInputBar = React.memo(function BubblesInputBar({
  onSendMessage,
  isLoading = false,
}: BubblesInputBarProps) {
  const [text, setText] = useState('');
  const inputRef = useRef<TextInput>(null);

  const trimmed = text.trim();
  const canSend = trimmed.length > 0 && !isLoading && trimmed.length <= MAX_CHAR_COUNT;
  const isNearLimit = text.length > 400;

  const handleSend = () => {
    if (!canSend) return;
    const content = trimmed;
    setText('');
    onSendMessage(content);
  };

  return (
    <View className="border-t border-slate-100 bg-white px-4 pt-2.5 pb-2">
      {isNearLimit ? (
        <View className="mb-1 flex-row justify-end pr-2">
          <Text
            className={`text-[10px] font-bold ${
              text.length >= MAX_CHAR_COUNT ? 'text-rose-500' : 'text-amber-500'
            }`}
          >
            {text.length}/{MAX_CHAR_COUNT}
          </Text>
        </View>
      ) : null}

      <View className="flex-row items-center rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-1.5 focus:border-[#01B5E5]">
        <TextInput
          ref={inputRef}
          value={text}
          onChangeText={setText}
          placeholder="Ask Bubbles anything..."
          placeholderTextColor="#94A3B8"
          maxLength={MAX_CHAR_COUNT}
          multiline
          editable={!isLoading}
          className="max-h-24 min-h-[38px] flex-1 text-sm font-medium text-slate-800"
          style={{
            paddingTop: Platform.OS === 'ios' ? 8 : 4,
            paddingBottom: Platform.OS === 'ios' ? 8 : 4,
          }}
          returnKeyType="send"
          onSubmitEditing={handleSend}
          blurOnSubmit={false}
        />

        <TouchableOpacity
          onPress={handleSend}
          disabled={!canSend}
          activeOpacity={0.8}
          className={`ml-2 h-9 w-9 items-center justify-center rounded-xl ${
            canSend ? 'bg-[#01B5E5]' : 'bg-slate-200'
          }`}
        >
          {isLoading ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Feather name="send" size={16} color={canSend ? '#FFFFFF' : '#94A3B8'} />
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
});
