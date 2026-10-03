import { useTranslation } from '@/localization';
import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  Platform,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import Feather from '@expo/vector-icons/Feather';
import { EmojiPicker } from './emoji-picker';

interface ChatInputBarProps {
  onTypingChange?: (text: string) => void;
  onStopTyping?: () => void;
  onSendMessage: (body: string, attachmentUri?: string) => Promise<void>;
  isSending?: boolean;
}

export const ChatInputBar = React.memo(function ChatInputBar({
  onTypingChange,
  onStopTyping,
  onSendMessage,
  isSending = false,
}: ChatInputBarProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const inputRef = useRef<TextInput>(null);
  const [text, setText] = useState('');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [showEmoji, setShowEmoji] = useState(false);

  const handlePickImage = async () => {
    try {
      Keyboard.dismiss();
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        alert(t('Permission to access photo gallery is required to send images.'));
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.8,
      });

      if (!result.canceled && result.assets?.[0]?.uri) {
        setSelectedImage(result.assets[0].uri);
      }
    } catch (err) {
      console.warn('Image picker error:', err);
    }
  };

  const handleSend = async () => {
    const trimmed = text.trim();
    if (!trimmed && !selectedImage) return;
    if (isSending) return;

    const currentText = trimmed;
    onStopTyping?.();
    const currentImg = selectedImage || undefined;

    setText('');
    setSelectedImage(null);
    setShowEmoji(false);

    try {
      await onSendMessage(currentText, currentImg);
    } catch {
      setText(currentText);
      if (currentImg) setSelectedImage(currentImg);
    }
  };

  const handleEmojiSelect = (emoji: string) => {
    onTypingChange?.(`${text}${emoji}`);
    setText((prev) => `${prev}${emoji}`);
    setShowEmoji(false);
    setTimeout(() => inputRef.current?.focus(), 100);
  };

  const openEmoji = () => {
    Keyboard.dismiss();
    setShowEmoji(true);
  };

  const hasContent = Boolean(text.trim() || selectedImage);
  const isButtonDisabled = !hasContent || isSending;

  return (
    <View
      className="border-t border-slate-200 bg-white px-4 pt-2"
      style={{
        paddingBottom: Math.max(insets.bottom, 12) + (Platform.OS === 'android' ? 6 : 2),
      }}
    >
      {selectedImage && (
        <View className="mb-2 flex-row items-center rounded-2xl border border-slate-200 bg-slate-50 p-2">
          <View className="relative overflow-hidden rounded-xl">
            <Image
              source={{ uri: selectedImage }}
              style={{ width: 64, height: 64 }}
              contentFit="cover"
            />
            <TouchableOpacity
              onPress={() => setSelectedImage(null)}
              activeOpacity={0.8}
              className="absolute right-1 top-1 h-6 w-6 items-center justify-center rounded-full bg-black/60"
            >
              <Feather name="x" size={13} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
          <Text className="ml-2.5 flex-1 text-xs font-medium text-slate-500">
            {t('Photo ready to send')}
          </Text>
        </View>
      )}

      <View className="flex-row items-end gap-1">
        {!hasContent ? (
          <>
            <TouchableOpacity
              onPress={handlePickImage}
              disabled={isSending}
              activeOpacity={0.6}
              className="h-10 w-10 items-center justify-center"
              style={{ alignSelf: 'flex-end', marginBottom: 2 }}
            >
              <Feather name="plus-circle" size={24} color="#01B5E5" />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handlePickImage}
              disabled={isSending}
              activeOpacity={0.6}
              className="h-10 w-10 items-center justify-center"
              style={{ alignSelf: 'flex-end', marginBottom: 2 }}
            >
              <Feather name="camera" size={22} color="#01B5E5" />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handlePickImage}
              disabled={isSending}
              activeOpacity={0.6}
              className="h-10 w-10 items-center justify-center"
              style={{ alignSelf: 'flex-end', marginBottom: 2 }}
            >
              <Feather name="image" size={22} color="#01B5E5" />
            </TouchableOpacity>
          </>
        ) : null}

        <View
          className="min-h-[40px] flex-1 flex-row border border-slate-200 bg-slate-50"
          style={{
            borderRadius: 20,
            paddingHorizontal: 6,
            paddingVertical: 2,
            alignItems: 'flex-end',
          }}
        >
          <TextInput
            ref={inputRef}
            multiline
            scrollEnabled
            value={text}
            onChangeText={(value) => {
              setText(value);
              onTypingChange?.(value);
            }}
            onBlur={onStopTyping}
            placeholder="Aa"
            placeholderTextColor="#94A3B8"
            className="max-h-24 flex-1 text-[15px] text-slate-900"
            style={{
              paddingHorizontal: 8,
              paddingTop: 8,
              paddingBottom: 8,
              lineHeight: 20,
              textAlignVertical: 'center',
            }}
            blurOnSubmit={false}
            returnKeyType="default"
          />

          <TouchableOpacity
            onPress={openEmoji}
            activeOpacity={0.6}
            className="h-9 w-9 items-center justify-center rounded-full"
            style={{ alignSelf: 'flex-end', marginBottom: 2 }}
          >
            <Feather name="smile" size={22} color="#01B5E5" />
          </TouchableOpacity>
        </View>

        {hasContent ? (
          <TouchableOpacity
            onPress={handleSend}
            disabled={isButtonDisabled}
            activeOpacity={0.7}
            className="h-10 w-10 items-center justify-center rounded-full bg-primary"
            style={{ alignSelf: 'flex-end', marginBottom: 2 }}
          >
            {isSending ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Feather name="send" size={18} color="#FFFFFF" />
            )}
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            activeOpacity={0.6}
            className="h-10 w-10 items-center justify-center"
            style={{ alignSelf: 'flex-end', marginBottom: 2 }}
          >
            <Feather name="thumbs-up" size={24} color="#01B5E5" />
          </TouchableOpacity>
        )}
      </View>

      <EmojiPicker
        visible={showEmoji}
        onSelect={handleEmojiSelect}
        onClose={() => setShowEmoji(false)}
      />
    </View>
  );
});
