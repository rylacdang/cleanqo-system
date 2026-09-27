import React, { useRef, useState } from 'react';
import { ActivityIndicator, Platform, Text, TextInput, TouchableOpacity, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';

const MAX_CHAR_COUNT = 1000;

interface BubblesInputBarProps {
  onSendMessage: (text: string) => void;
  onToggleSuggestions?: () => void;
  onStartVoiceCommand?: () => void;
  showSuggestions?: boolean;
  isLoading?: boolean;
  isListeningVoice?: boolean;
  placeholder?: string;
  inputRef?: React.RefObject<TextInput | null>;
}

export const BubblesInputBar = React.memo(function BubblesInputBar({
  onSendMessage,
  onToggleSuggestions,
  onStartVoiceCommand,
  showSuggestions = false,
  isLoading = false,
  isListeningVoice = false,
  placeholder,
  inputRef: externalInputRef,
}: BubblesInputBarProps) {
  const [text, setText] = useState('');
  const internalInputRef = useRef<TextInput>(null);
  const inputRef = externalInputRef || internalInputRef;

  const trimmed = text.trim();
  const canSend = trimmed.length > 0 && !isLoading && trimmed.length <= MAX_CHAR_COUNT;
  const isNearLimit = text.length > 850;

  const handleSend = () => {
    if (!canSend) return;
    const content = trimmed;
    setText('');
    onSendMessage(content);
  };

  const handleActionPress = () => {
    if (canSend) {
      handleSend();
    } else if (onStartVoiceCommand) {
      onStartVoiceCommand();
    }
  };

  return (
    <View className="px-4 py-2">
      {isNearLimit ? (
        <View className="mb-1 flex-row justify-end pr-4">
          <Text
            className={`text-[10px] font-bold ${
              text.length >= MAX_CHAR_COUNT ? 'text-rose-500' : 'text-amber-500'
            }`}
          >
            {text.length}/{MAX_CHAR_COUNT}
          </Text>
        </View>
      ) : null}

      {/* Floating Input + Circular Action Button */}
      <View className="flex-row items-end gap-2.5">
        {/* Main Input Container */}
        <View
          className="flex-1 flex-row items-end bg-white px-3.5 py-1.5 shadow-sm border border-slate-100"
          style={{
            borderRadius: 24,
            minHeight: 46,
          }}
        >
          {/* Plus / Toggle Button */}
          {onToggleSuggestions ? (
            <TouchableOpacity
              onPress={onToggleSuggestions}
              activeOpacity={0.7}
              className={`mr-1.5 h-8 w-8 items-center justify-center rounded-full mb-0.5 ${
                showSuggestions ? 'bg-primary/20' : 'bg-[#E0F7FC]'
              }`}
            >
              <Feather name={showSuggestions ? 'x' : 'plus'} size={16} color="#01B5E5" />
            </TouchableOpacity>
          ) : (
            <View className="mr-1.5 h-8 w-8 items-center justify-center rounded-full bg-[#E0F7FC] mb-0.5">
              <Feather name="paperclip" size={15} color="#01B5E5" />
            </View>
          )}

          {/* Text Input */}
          <TextInput
            ref={inputRef}
            value={text}
            onChangeText={setText}
            placeholder={placeholder || 'Type your message...'}
            placeholderTextColor="#94A3B8"
            maxLength={MAX_CHAR_COUNT}
            multiline
            editable={!isLoading}
            className="max-h-28 flex-1 px-1.5 text-sm font-medium text-slate-800"
            style={{
              textAlignVertical: 'top',
              paddingTop: Platform.OS === 'ios' ? 8 : 6,
              paddingBottom: Platform.OS === 'ios' ? 8 : 6,
              minHeight: 34,
            }}
            returnKeyType="default"
            blurOnSubmit={false}
          />
        </View>

        {/* Circular Action / Send / Mic Button */}
        <TouchableOpacity
          onPress={handleActionPress}
          disabled={isLoading || (!canSend && !onStartVoiceCommand)}
          activeOpacity={0.8}
          className={`h-11 w-11 items-center justify-center rounded-full shadow-sm mb-0.5 ${
            isListeningVoice ? 'bg-rose-500' : 'bg-[#01B5E5]'
          }`}
        >
          {isLoading ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Feather
              name={canSend ? 'arrow-up' : isListeningVoice ? 'square' : 'mic'}
              size={18}
              color="#FFFFFF"
            />
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
});
