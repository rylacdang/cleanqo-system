import { useState } from 'react';
import { ActivityIndicator, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import Feather from '@expo/vector-icons/Feather';
import { BaseModal } from '@/components/ui/modal';
import { getServerBaseUrl } from '@/config/env';
import { useAuthStore } from '@/store/use-auth-store';
import { useTranslation } from '@/localization';

interface Photo {
  id: string;
  uri: string;
  local?: boolean;
}

function PhotoImage({ photo, full = false }: { photo: Photo; full?: boolean }) {
  const { t } = useTranslation();
  const token = useAuthStore((state) => state.token);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);
  const uri = photo.local
    ? photo.uri
    : `${getServerBaseUrl()}${new URL(photo.uri, getServerBaseUrl()).pathname}`;

  return (
    <View className="h-full w-full items-center justify-center overflow-hidden rounded-xl bg-slate-100 dark:bg-slate-800">
      {!failed && (photo.local || token) && (
        <Image
          key={attempt}
          source={{ uri, headers: photo.local ? undefined : { Authorization: `Bearer ${token}` } }}
          style={{ width: '100%', height: '100%' }}
          contentFit={full ? 'contain' : 'cover'}
          cachePolicy="none"
          onLoad={() => setLoading(false)}
          onError={() => {
            setFailed(true);
            setLoading(false);
          }}
          accessibilityLabel={t('Review photo')}
        />
      )}
      {loading && !failed && <ActivityIndicator className="absolute" color="#01B5E5" />}
      {failed && (
        <View className="items-center gap-3 px-4">
          <Feather name="image" size={20} color="#94A3B8" />
          {full && (
            <>
              <Text className="text-sm text-slate-500 dark:text-slate-400">
                {t('Could not load photo')}
              </Text>
              <TouchableOpacity
                accessibilityRole="button"
                onPress={() => {
                  setFailed(false);
                  setLoading(true);
                  setAttempt((value) => value + 1);
                }}
                className="rounded-full bg-primary px-5 py-3"
              >
                <Text className="font-bold text-white">{t('Retry')}</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      )}
    </View>
  );
}

export function ReviewPhotos({
  photos,
  onRemove,
  disabled = false,
}: {
  photos: Photo[];
  onRemove?: (id: string) => void;
  disabled?: boolean;
}) {
  const { t } = useTranslation();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = photos.find((photo) => photo.id === selectedId);
  const index = photos.findIndex((photo) => photo.id === selectedId);
  if (photos.length === 0) return null;

  return (
    <>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        className="mt-3"
        contentContainerStyle={{ gap: 10, paddingVertical: 4 }}
      >
        {photos.map((photo, position) => (
          <View key={photo.id} className="relative">
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={t('View review photo {value1}', { value1: position + 1 })}
              onPress={() => setSelectedId(photo.id)}
              className="h-20 w-20 overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700"
            >
              <PhotoImage photo={photo} />
            </TouchableOpacity>
            {onRemove && (
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={t('Remove photo {value1}', { value1: position + 1 })}
                disabled={disabled}
                onPress={() => onRemove(photo.id)}
                className="absolute right-0 top-0 h-9 w-9 items-center justify-center rounded-bl-xl rounded-tr-xl bg-slate-900/80"
              >
                <Feather name="x" size={17} color="#FFFFFF" />
              </TouchableOpacity>
            )}
          </View>
        ))}
      </ScrollView>
      {selected && (
        <BaseModal
          variant="custom"
          visible
          animationType="fade"
          onClose={() => setSelectedId(null)}
        >
          <SafeAreaView className="flex-1 bg-slate-950">
            <View className="flex-row items-center justify-between px-5 py-3">
              <Text className="font-semibold text-white">
                {index + 1} / {photos.length}
              </Text>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={t('Close viewer')}
                onPress={() => setSelectedId(null)}
                className="h-11 w-11 items-center justify-center rounded-full bg-white/10"
              >
                <Feather name="x" size={22} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
            <View className="flex-1 px-3 pb-3">
              <PhotoImage key={selected.id} photo={selected} full />
            </View>
            {photos.length > 1 && (
              <View className="flex-row justify-between px-5 pb-4">
                <TouchableOpacity
                  disabled={index === 0}
                  accessibilityRole="button"
                  accessibilityLabel={t('Previous photo')}
                  onPress={() => setSelectedId(photos[index - 1].id)}
                  className={`h-12 w-12 items-center justify-center rounded-full bg-white/10 ${index === 0 ? 'opacity-30' : ''}`}
                >
                  <Feather name="chevron-left" size={24} color="#FFFFFF" />
                </TouchableOpacity>
                <TouchableOpacity
                  disabled={index === photos.length - 1}
                  accessibilityRole="button"
                  accessibilityLabel={t('Next photo')}
                  onPress={() => setSelectedId(photos[index + 1].id)}
                  className={`h-12 w-12 items-center justify-center rounded-full bg-white/10 ${index === photos.length - 1 ? 'opacity-30' : ''}`}
                >
                  <Feather name="chevron-right" size={24} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            )}
          </SafeAreaView>
        </BaseModal>
      )}
    </>
  );
}
