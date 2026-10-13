import { themeStyle, themeColor, themeBarStyle, useTheme } from '@/theme';
import { BaseModal } from '@/components/ui/modal';
import { useTranslation } from '@/localization';
import { getLocale } from '@/store/use-language-store';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StatusBar,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { File, Paths } from 'expo-file-system';
import * as Linking from 'expo-linking';
import * as Sharing from 'expo-sharing';
import Feather from '@expo/vector-icons/Feather';
import { toast } from '@/components/ui/sonner';
import { resolveAttachmentUrl } from '@/config/env';
import { ChatMessage } from '@/types/chat';
import { ChatAudio } from './chat-audio';

interface ChatBubbleProps {
  message: ChatMessage;
  isMine: boolean;
  isLastInGroup?: boolean;
  showAvatar?: boolean;
  showTime?: boolean;
}

export const ChatBubble = React.memo(function ChatBubble({
  message,
  isMine,
  isLastInGroup = true,
  showAvatar = true,
}: ChatBubbleProps) {
  useTheme();
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [imageDimensions, setImageDimensions] = useState<{ width: number; height: number }>({
    width: 250,
    height: 200,
  });

  const formatTime = (dateString?: string | null) => {
    if (!dateString) return '';
    try {
      const d = new Date(dateString);
      return d.toLocaleTimeString(getLocale(), { hour: 'numeric', minute: '2-digit' });
    } catch {
      return '';
    }
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes || bytes <= 0) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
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
  const hasFile = Boolean(message.attachment && message.attachment.type === 'file');
  const bookingReference = message.body?.match(/^Booking: (BKG-[A-Z0-9-]+)(?:\r?\n\r?\n|$)/);
  const messageBody = bookingReference
    ? message.body!.slice(bookingReference[0].length)
    : message.body;
  const hasBody = Boolean(messageBody);

  const handleDownload = async () => {
    if (!message.attachment?.url || isDownloading) return;
    setIsDownloading(true);

    try {
      const rawUrl = message.attachment.url;
      const targetUrl = resolveAttachmentUrl(rawUrl);
      if (!targetUrl) return;

      const filename =
        message.attachment.name ||
        targetUrl.split('/').pop() ||
        (hasImage ? 'photo.jpg' : 'document');

      const targetFile = new File(Paths.cache, filename);
      const downloaded = await File.downloadFileAsync(targetUrl, targetFile, {
        idempotent: true,
      });

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(downloaded.uri, {
          dialogTitle: t('Save or share {value1}', { value1: filename }),
          mimeType: hasImage ? 'image/jpeg' : undefined,
        });
        toast.success(t('Ready to save or share'));
      } else {
        await Linking.openURL(targetUrl);
      }
    } catch (err) {
      console.warn('Download error:', err);
      const targetUrl = resolveAttachmentUrl(message.attachment.url);
      if (targetUrl) {
        await Linking.openURL(targetUrl).catch(() => undefined);
      }
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <View className="px-4" style={{ marginTop: 2, marginBottom: isLastInGroup ? 14 : 2 }}>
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
            maxWidth: isMine ? '82%' : '78%',
            alignItems: isMine ? 'flex-end' : 'flex-start',
            flexShrink: 1,
          }}
        >
          {/* Messenger-style full-size image (not cut off) */}
          {hasImage && (
            <TouchableOpacity
              activeOpacity={0.9}
              onPress={() => setViewerOpen(true)}
              style={themeStyle({
                borderRadius: 18,
                overflow: 'hidden',
                borderWidth: 1,
                borderColor: '#E2E8F0',
                backgroundColor: '#F1F5F9',
              })}
            >
              <Image
                source={{ uri: resolveAttachmentUrl(message.attachment!.url) }}
                style={{
                  width: imageDimensions.width,
                  height: imageDimensions.height,
                }}
                contentFit="cover"
                transition={200}
                onLoad={(e) => {
                  if (e.source.width && e.source.height) {
                    const origW = e.source.width;
                    const origH = e.source.height;
                    const maxW = 260;
                    const maxH = 360;
                    const scale = Math.min(maxW / origW, maxH / origH, 1);
                    const scaledW = Math.round(origW * scale);
                    const scaledH = Math.round(origH * scale);
                    setImageDimensions({
                      width: Math.max(160, scaledW),
                      height: Math.max(120, scaledH),
                    });
                  }
                }}
              />
            </TouchableOpacity>
          )}

          {/* Messenger-style document card: wider, 1 row for Tap to download */}
          {message.attachment?.type === 'audio' && (
            <ChatAudio uri={resolveAttachmentUrl(message.attachment.url)} isMine={isMine} />
          )}
          {hasFile && (
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={handleDownload}
              style={themeStyle({
                flexDirection: 'row',
                alignItems: 'center',
                paddingHorizontal: 12,
                paddingVertical: 10,
                borderRadius: 16,
                backgroundColor: '#FFFFFF',
                borderWidth: 1,
                borderColor: '#E2E8F0',
                width: 270,
                maxWidth: '100%',
              })}
            >
              <View
                style={themeStyle({
                  width: 38,
                  height: 38,
                  borderRadius: 10,
                  backgroundColor: '#E0F7FC',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 10,
                })}
              >
                <Feather name="file-text" size={18} color={themeColor('#01B5E5')} />
              </View>
              <View style={{ flex: 1, marginRight: 8, justifyContent: 'center' }}>
                <Text
                  numberOfLines={1}
                  ellipsizeMode="middle"
                  style={themeStyle({ fontSize: 13, fontWeight: '700', color: '#0F172A' })}
                >
                  {message.attachment?.name || t('Document')}
                </Text>
                <Text
                  numberOfLines={1}
                  ellipsizeMode="tail"
                  style={themeStyle({ fontSize: 11, color: '#64748B', marginTop: 1 })}
                >
                  {formatFileSize(message.attachment?.size)
                    ? `${formatFileSize(message.attachment?.size)} · `
                    : ''}
                  {t('Tap to download')}
                </Text>
              </View>
              <View
                style={themeStyle({
                  width: 30,
                  height: 30,
                  borderRadius: 15,
                  backgroundColor: '#F8FAFC',
                  alignItems: 'center',
                  justifyContent: 'center',
                })}
              >
                {isDownloading ? (
                  <ActivityIndicator size="small" color={themeColor('#64748B')} />
                ) : (
                  <Feather name="download" size={15} color={themeColor('#64748B')} />
                )}
              </View>
            </TouchableOpacity>
          )}

          {/* Text Message Bubble */}
          {hasBody && (
            <Pressable
              onPress={() => setExpanded((v) => !v)}
              style={themeStyle({
                marginTop: hasImage || hasFile ? 4 : 0,
                paddingHorizontal: 12,
                paddingVertical: 8,
                borderRadius: 18,
                borderBottomRightRadius: isMine ? 4 : 18,
                borderBottomLeftRadius: isMine ? 18 : 4,
                backgroundColor: isMine ? '#01B5E5' : '#FFFFFF',
                borderWidth: isMine ? 0 : 1,
                borderColor: '#E2E8F0',
              })}
            >
              {messageBody ? (
                <Text
                  style={themeStyle({
                    fontSize: 15,
                    lineHeight: 20,
                    color: isMine ? '#FFFFFF' : '#0F172A',
                  })}
                >
                  {messageBody}
                </Text>
              ) : null}
            </Pressable>
          )}
        </View>

        {isMine && <View style={{ width: 8 }} />}
      </View>

      {/* Expanded seen/timestamp indicator */}
      {expanded ? (
        <Text
          style={themeStyle({
            marginTop: 2,
            fontSize: 10,
            color: '#94A3B8',
            textAlign: isMine ? 'right' : 'left',
            marginLeft: isMine ? 0 : 44,
            marginRight: isMine ? 8 : 0,
            alignSelf: isMine ? 'flex-end' : 'flex-start',
          })}
        >
          {formatTime(message.created_at)}
          {isMine && message.is_read ? t(' · Seen') : ''}
        </Text>
      ) : null}

      {/* Messenger-style Fullscreen Image Viewer Modal */}
      {hasImage && (
        <BaseModal
          variant="custom"
          statusBarTranslucent={false}
          visible={viewerOpen}
          animationType="fade"
          onClose={() => setViewerOpen(false)}
        >
          <StatusBar barStyle={themeBarStyle('light-content')} backgroundColor="#000000" />
          <SafeAreaView
            style={themeStyle({
              flex: 1,
              backgroundColor: '#000000',
              justifyContent: 'space-between',
            })}
          >
            {/* Top Toolbar */}
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: 16,
                paddingVertical: 12,
                zIndex: 10,
              }}
            >
              <TouchableOpacity
                onPress={() => setViewerOpen(false)}
                activeOpacity={0.7}
                style={themeStyle({
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: 'rgba(255,255,255,0.2)',
                  alignItems: 'center',
                  justifyContent: 'center',
                })}
                accessibilityLabel={t('Close viewer')}
              >
                <Feather name="x" size={20} color={themeColor('#FFFFFF')} />
              </TouchableOpacity>

              <View style={{ alignItems: 'center', flex: 1, marginHorizontal: 12 }}>
                <Text
                  numberOfLines={1}
                  style={themeStyle({ fontSize: 15, fontWeight: '700', color: '#FFFFFF' })}
                >
                  {message.attachment?.name || t('Photo')}
                </Text>
                <Text style={themeStyle({ fontSize: 11, color: '#94A3B8', marginTop: 1 })}>
                  {message.sender.name}
                  {message.created_at ? ` · ${formatTime(message.created_at)}` : ''}
                </Text>
              </View>

              <TouchableOpacity
                onPress={handleDownload}
                disabled={isDownloading}
                activeOpacity={0.7}
                style={themeStyle({
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: 'rgba(255,255,255,0.2)',
                  alignItems: 'center',
                  justifyContent: 'center',
                })}
                accessibilityLabel={t('Download image')}
              >
                {isDownloading ? (
                  <ActivityIndicator size="small" color={themeColor('#FFFFFF')} />
                ) : (
                  <Feather name="download" size={18} color={themeColor('#FFFFFF')} />
                )}
              </TouchableOpacity>
            </View>

            {/* Full High-Resolution Image */}
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
              <Image
                source={{ uri: resolveAttachmentUrl(message.attachment?.url) }}
                style={{ width: '100%', height: '100%' }}
                contentFit="contain"
                transition={200}
              />
            </View>

            {/* Bottom Info Bar */}
            <View
              style={{
                paddingHorizontal: 20,
                paddingVertical: 12,
                alignItems: 'center',
              }}
            >
              <Text style={themeStyle({ fontSize: 12, color: '#64748B' })}>
                {formatFileSize(message.attachment?.size)}
              </Text>
            </View>
          </SafeAreaView>
        </BaseModal>
      )}
    </View>
  );
});
