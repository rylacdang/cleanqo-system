import { themeKeyboardAppearance, themeColor, useTheme } from '@/theme';
import { useTranslation } from '@/localization';
import React, { useCallback, useEffect, useRef, useState } from 'react';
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
import * as DocumentPicker from 'expo-document-picker';
import Feather from '@expo/vector-icons/Feather';
import { toast } from '@/components/ui/sonner';
import type { ChatUploadAttachment } from '@/types/chat';
import { EmojiPicker } from './emoji-picker';
import { ChatVoiceRecorder } from './chat-voice-recorder';
import { ChatAudio } from './chat-audio';

interface ChatInputBarProps {
  onTypingChange?: (text: string) => void;
  onStopTyping?: () => void;
  onSendMessage: (body: string, attachment?: ChatUploadAttachment) => Promise<void>;
  isSending?: boolean;
}

export const ChatInputBar = React.memo(function ChatInputBar({
  onTypingChange,
  onStopTyping,
  onSendMessage,
  isSending = false,
}: ChatInputBarProps) {
  useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(() => Keyboard.isVisible());
  const inputRef = useRef<TextInput>(null);
  const [text, setText] = useState('');
  const [attachment, setAttachment] = useState<ChatUploadAttachment | null>(null);
  const [isPicking, setIsPicking] = useState(false);
  const pickingRef = useRef(false);
  const sendingRef = useRef(false);
  const [showEmoji, setShowEmoji] = useState(false);
  const [recordingVoice, setRecordingVoice] = useState(false);
  const cancelRecording = useCallback(() => setRecordingVoice(false), []);

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setIsKeyboardVisible(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setIsKeyboardVisible(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  const selectAttachment = (selected: ChatUploadAttachment) => {
    if (selected.size != null && selected.size > 10 * 1024 * 1024) {
      toast.error(t('Choose a file smaller than 10 MB.'));
      return;
    }

    setAttachment(selected);
  };

  const handlePickAttachment = async (source: 'file' | 'camera') => {
    if (isSending || sendingRef.current || pickingRef.current) return;

    pickingRef.current = true;
    setIsPicking(true);
    try {
      Keyboard.dismiss();
      setShowEmoji(false);
      onStopTyping?.();

      if (source === 'file') {
        const result = await DocumentPicker.getDocumentAsync({
          type: [
            'image/jpeg',
            'image/png',
            'image/webp',
            'image/gif',
            'application/pdf',
            'application/msword',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'application/vnd.ms-excel',
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'text/plain',
            'application/zip',
            'application/x-zip-compressed',
          ],
          copyToCacheDirectory: true,
          multiple: false,
        });

        if (!result.canceled && result.assets[0]) {
          const file = result.assets[0];
          selectAttachment({
            uri: file.uri,
            name: file.name,
            mimeType: file.mimeType ?? 'application/octet-stream',
            size: file.size,
          });
        }
        return;
      }

      if (source === 'camera') {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
          toast.error(t('Camera access is required to take a photo.'));
          return;
        }
      }

      const options: ImagePicker.ImagePickerOptions = {
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 0.8,
      };
      const result = await ImagePicker.launchCameraAsync(options);

      if (!result.canceled && result.assets?.[0]?.uri) {
        const image = result.assets[0];
        selectAttachment({
          uri: image.uri,
          name: image.fileName ?? image.uri.split('/').pop() ?? 'photo.jpg',
          mimeType: image.mimeType ?? 'image/jpeg',
          size: image.fileSize,
        });
      }
    } catch {
      toast.error(t('Could not open the attachment picker. Please try again.'));
    } finally {
      pickingRef.current = false;
      setIsPicking(false);
    }
  };

  const handleSend = async () => {
    const trimmed = text.trim();
    if (!trimmed && !attachment) return;
    if (isSending || isPicking || sendingRef.current) return;

    sendingRef.current = true;
    const currentText = trimmed;
    onStopTyping?.();
    const currentAttachment = attachment || undefined;

    setText('');
    setAttachment(null);

    try {
      await onSendMessage(currentText, currentAttachment);
    } catch {
      setText((draft) => (draft ? `${currentText}\n${draft}` : currentText));
      if (currentAttachment) setAttachment(currentAttachment);
    } finally {
      sendingRef.current = false;
    }
  };

  const handleLike = async () => {
    if (isSending || isPicking || sendingRef.current) return;

    sendingRef.current = true;
    onStopTyping?.();
    try {
      await onSendMessage('👍');
    } catch {
      toast.error(t('Failed to send message.'));
    } finally {
      sendingRef.current = false;
    }
  };

  const handleEmojiSelect = (emoji: string) => {
    if (isSending || sendingRef.current) return;

    onTypingChange?.(`${text}${emoji}`);
    setText((prev) => `${prev}${emoji}`);
  };

  const closeEmoji = () => {
    setShowEmoji(false);
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  const openEmoji = () => {
    if (showEmoji) {
      closeEmoji();
      return;
    }

    inputRef.current?.blur();
    Keyboard.dismiss();
    setShowEmoji(true);
  };

  const hasContent = Boolean(text.trim() || attachment);
  const isButtonDisabled = !hasContent || isSending || isPicking;
  const hasVoiceAttachment =
    attachment?.mimeType.startsWith('audio/') || attachment?.mimeType.startsWith('video/webm');

  return (
    <View
      className="border-t border-slate-200 bg-white px-4 dark:border-slate-700 dark:bg-slate-900"
      style={{
        paddingTop: isKeyboardVisible ? 12 : 8,
        paddingBottom: isKeyboardVisible
          ? 12
          : Math.max(insets.bottom, 12) + (Platform.OS === 'android' ? 6 : 2),
      }}
    >
      {recordingVoice ? (
        <ChatVoiceRecorder
          onCancel={cancelRecording}
          onRecorded={(audio) => {
            selectAttachment(audio);
            setRecordingVoice(false);
          }}
        />
      ) : (
        <>
          {attachment &&
            (hasVoiceAttachment ? (
              <View className="mb-2 flex-row items-center gap-2">
                <View className="flex-1">
                  <ChatAudio uri={attachment.uri} />
                </View>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={t('Remove attachment')}
                  disabled={isSending}
                  onPress={() => setAttachment(null)}
                  className="h-11 w-11 items-center justify-center rounded-full bg-slate-50 dark:bg-slate-950"
                >
                  <Feather name="trash-2" size={19} color={themeColor('#EF4444')} />
                </TouchableOpacity>
              </View>
            ) : (
              <View className="mb-2 flex-row items-center rounded-2xl border border-slate-200 bg-slate-50 p-2 dark:border-slate-700 dark:bg-slate-950">
                <View className="relative overflow-hidden rounded-xl">
                  {attachment.mimeType.startsWith('image/') ? (
                    <Image
                      source={{ uri: attachment.uri }}
                      style={{ width: 64, height: 64 }}
                      contentFit="cover"
                    />
                  ) : (
                    <View className="h-16 w-16 items-center justify-center bg-sky-50 dark:bg-sky-950">
                      <Feather name="file-text" size={28} color={themeColor('#01B5E5')} />
                    </View>
                  )}
                  <TouchableOpacity
                    onPress={() => setAttachment(null)}
                    disabled={isSending}
                    accessibilityRole="button"
                    accessibilityLabel={t('Remove attachment')}
                    activeOpacity={0.8}
                    className="absolute right-1 top-1 h-6 w-6 items-center justify-center rounded-full bg-black/60"
                  >
                    <Feather name="x" size={13} color={themeColor('#FFFFFF')} />
                  </TouchableOpacity>
                </View>
                <Text className="ml-2.5 flex-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                  {attachment.name}
                </Text>
              </View>
            ))}

          <View className="flex-row items-end gap-1">
            {!hasContent ? (
              <>
                <TouchableOpacity
                  onPress={() => handlePickAttachment('file')}
                  disabled={isSending || isPicking}
                  accessibilityRole="button"
                  accessibilityLabel={t('Choose a file')}
                  activeOpacity={0.6}
                  className="h-10 w-10 items-center justify-center"
                  style={{ alignSelf: 'flex-end', marginBottom: 2 }}
                >
                  <Feather name="plus-circle" size={24} color={themeColor('#01B5E5')} />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => handlePickAttachment('camera')}
                  disabled={isSending || isPicking}
                  accessibilityRole="button"
                  accessibilityLabel={t('Take a photo')}
                  activeOpacity={0.6}
                  className="h-10 w-10 items-center justify-center"
                  style={{ alignSelf: 'flex-end', marginBottom: 2 }}
                >
                  <Feather name="camera" size={22} color={themeColor('#01B5E5')} />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => {
                    if (sendingRef.current || pickingRef.current) return;
                    Keyboard.dismiss();
                    setShowEmoji(false);
                    onStopTyping?.();
                    setRecordingVoice(true);
                  }}
                  disabled={isSending || isPicking}
                  accessibilityRole="button"
                  accessibilityLabel={t('Record voice message')}
                  activeOpacity={0.6}
                  className="h-10 w-10 items-center justify-center"
                  style={{ alignSelf: 'flex-end', marginBottom: 2 }}
                >
                  <Feather name="mic" size={22} color={themeColor('#01B5E5')} />
                </TouchableOpacity>
              </>
            ) : null}

            <View
              className="min-h-[40px] flex-1 flex-row border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-950"
              style={{
                borderRadius: 20,
                paddingHorizontal: 6,
                paddingVertical: 2,
                alignItems: 'flex-end',
              }}
            >
              <TextInput
                keyboardAppearance={themeKeyboardAppearance()}
                ref={inputRef}
                multiline
                scrollEnabled
                value={text}
                onChangeText={(value) => {
                  setText(value);
                  onTypingChange?.(value);
                }}
                onBlur={onStopTyping}
                onFocus={() => setShowEmoji(false)}
                placeholder="Aa"
                placeholderTextColor={themeColor('#94A3B8')}
                className="max-h-24 flex-1 text-[15px] text-slate-900 dark:text-slate-100"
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
                accessibilityRole="button"
                accessibilityLabel={t('Choose an emoji')}
                accessibilityState={{ expanded: showEmoji }}
                activeOpacity={0.6}
                className="h-9 w-9 items-center justify-center rounded-full"
                style={{ alignSelf: 'flex-end', marginBottom: 2 }}
              >
                <Feather name="smile" size={22} color={themeColor('#01B5E5')} />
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
                  <ActivityIndicator size="small" color={themeColor('#FFFFFF')} />
                ) : (
                  <Feather name="send" size={18} color={themeColor('#FFFFFF')} />
                )}
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                onPress={handleLike}
                disabled={isSending || isPicking}
                accessibilityRole="button"
                accessibilityLabel={t('Send a like')}
                activeOpacity={0.6}
                className="h-10 w-10 items-center justify-center"
                style={{ alignSelf: 'flex-end', marginBottom: 2 }}
              >
                <Feather name="thumbs-up" size={24} color={themeColor('#01B5E5')} />
              </TouchableOpacity>
            )}
          </View>

          <EmojiPicker visible={showEmoji} onSelect={handleEmojiSelect} onClose={closeEmoji} />
        </>
      )}
    </View>
  );
});
