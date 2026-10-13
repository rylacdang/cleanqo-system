import { useRef, useState } from 'react';
import { Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { File } from 'expo-file-system';
import { toast } from '@/components/ui/sonner';
import { useTranslation } from '@/localization';
import type { BookingReviewImage, ReviewPhotoUpload } from '@/types/review';

const MIME_BY_EXTENSION: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

export function useReviewPhotos(images: BookingReviewImage[]) {
  const { t } = useTranslation();
  const [uploads, setUploads] = useState<ReviewPhotoUpload[]>([]);
  const [removedIds, setRemovedIds] = useState<string[]>([]);
  const [picking, setPicking] = useState(false);
  const pickingRef = useRef(false);
  const retained = images.filter((image) => !removedIds.includes(image.id));
  const count = retained.length + uploads.length;

  const pick = async () => {
    if (pickingRef.current || count >= 5) return;
    pickingRef.current = true;
    setPicking(true);
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        selectionLimit: 5 - count,
        quality: 1,
      });
      if (result.canceled) return;
      const assets = result.assets.filter(
        (asset) => !uploads.some((photo) => photo.uri === asset.uri),
      );
      if (assets.length + count > 5) {
        toast.error(t('You can attach up to 5 photos.'));
        return;
      }
      const selected: ReviewPhotoUpload[] = [];
      for (const asset of assets) {
        const name = asset.fileName ?? asset.uri.split('/').pop() ?? 'photo.jpg';
        const extension = asset.uri.split('?')[0].split('.').pop()?.toLowerCase();
        const mimeType =
          asset.mimeType || asset.file?.type || (MIME_BY_EXTENSION[extension ?? ''] ?? '');
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(mimeType)) {
          toast.error(t('Choose JPG, PNG, or WebP photos.'));
          return;
        }
        const size =
          asset.fileSize ??
          asset.file?.size ??
          (Platform.OS === 'web' ? 0 : new File(asset.uri).size);
        if (!size || size > 5 * 1024 * 1024) {
          toast.error(t('Each photo must be 5 MB or smaller.'));
          return;
        }
        selected.push({ uri: asset.uri, name, mimeType, size, file: asset.file });
      }
      setUploads((current) => [...current, ...selected]);
    } catch {
      toast.error(t('Could not open the attachment picker. Please try again.'));
    } finally {
      pickingRef.current = false;
      setPicking(false);
    }
  };

  const remove = (id: string) => {
    if (uploads.some((photo) => photo.uri === id)) {
      setUploads((current) => current.filter((photo) => photo.uri !== id));
    } else {
      setRemovedIds((current) => [...current, id]);
    }
  };

  const reset = () => {
    setUploads([]);
    setRemovedIds([]);
  };

  return { uploads, removedIds, retained, count, picking, pick, remove, reset };
}
