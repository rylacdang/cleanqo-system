import React, { useState } from 'react';
import { ActivityIndicator, Platform, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import Feather from '@expo/vector-icons/Feather';

interface ChatInputBarProps {
  onSendMessage: (body: string, attachmentUri?: string) => Promise<void>;
  isSending?: boolean;
}

export const ChatInputBar = React.memo(function ChatInputBar({
  onSendMessage,
  isSending = false,
}: ChatInputBarProps) {
  const insets = useSafeAreaInsets();
  const [text, setText] = useState('');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  const handlePickImage = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        alert('Permission to access photo gallery is required to send images.');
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
    const currentImg = selectedImage || undefined;

    setText('');
    setSelectedImage(null);

    try {
      await onSendMessage(currentText, currentImg);
    } catch {
      // Restore on failure
      setText(currentText);
      if (currentImg) setSelectedImage(currentImg);
    }
  };

  const isButtonDisabled = (!text.trim() && !selectedImage) || isSending;

  return (
    <View
      className="border-t border-slate-100 bg-white px-4 pt-2"
      style={{
        paddingBottom: Math.max(insets.bottom, 12) + (Platform.OS === 'android' ? 8 : 4),
      }}
    >
      {/* Attached image preview */}
      {selectedImage && (
        <View className="mb-2 flex-row items-center">
          <View className="relative rounded-xl overflow-hidden border border-slate-200">
            <Image
              source={{ uri: selectedImage }}
              style={{ width: 56, height: 56 }}
              contentFit="cover"
            />
            <TouchableOpacity
              onPress={() => setSelectedImage(null)}
              activeOpacity={0.8}
              className="absolute top-1 right-1 h-5 w-5 items-center justify-center rounded-full bg-slate-900/70"
            >
              <Feather name="x" size={12} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
          <Text className="ml-2.5 text-xs text-slate-500 font-medium">Image attached</Text>
        </View>
      )}

      {/* Input row */}
      <View className="flex-row items-end gap-2">
        {/* Attachment Button */}
        <TouchableOpacity
          onPress={handlePickImage}
          disabled={isSending}
          activeOpacity={0.7}
          className="h-11 w-11 items-center justify-center rounded-2xl bg-slate-50 border border-slate-200"
        >
          <Feather name="image" size={18} color="#64748B" />
        </TouchableOpacity>

        {/* Text Input */}
        <View className="flex-1 rounded-2xl border border-slate-200 bg-slate-50/80 px-3.5 py-2 focus:border-primary">
          <TextInput
            multiline
            value={text}
            onChangeText={setText}
            placeholder="Type your message..."
            placeholderTextColor="#94A3B8"
            className="max-h-24 text-sm text-slate-900 leading-5"
            style={{ padding: 0 }}
          />
        </View>

        {/* Send Button */}
        <TouchableOpacity
          onPress={handleSend}
          disabled={isButtonDisabled}
          activeOpacity={0.8}
          className={`h-11 w-11 items-center justify-center rounded-2xl ${
            isButtonDisabled ? 'bg-slate-100' : 'bg-primary shadow-xs'
          }`}
        >
          {isSending ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Feather name="send" size={16} color={isButtonDisabled ? '#94A3B8' : '#FFFFFF'} />
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
});
