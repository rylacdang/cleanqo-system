import { Platform } from 'react-native';
import {
  getRecordingPermissionsAsync,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
} from 'expo-audio';

export interface RecordedAudioResult {
  uri: string;
  durationMs: number;
}

export const audioRecorderService = {
  /**
   * Checks or requests microphone recording permissions.
   */
  async ensurePermissions(): Promise<boolean> {
    try {
      const current = await getRecordingPermissionsAsync();

      if (current.granted) return true;

      const requested = await requestRecordingPermissionsAsync();

      return requested.granted;
    } catch (err) {
      console.warn('Microphone permission check failed:', err);

      return false;
    }
  },

  /**
   * Prepares the audio subsystem for recording.
   */
  async prepareAudioMode(): Promise<void> {
    try {
      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
      });
    } catch (err) {
      console.warn('setAudioModeAsync error:', err);
    }
  },

  /**
   * Resets audio mode back to standard playback after recording.
   */
  async resetAudioMode(): Promise<void> {
    try {
      await setAudioModeAsync({
        allowsRecording: false,
        playsInSilentMode: true,
      });
    } catch {
      // Ignore reset mode errors
    }
  },

  /**
   * Formats a recording file URI into a FormData payload ready for multipart upload.
   */
  createAudioFormData(audioUri: string, conversationId?: string | null): FormData {
    const formData = new FormData();

    const filename = audioUri.split('/').pop() || 'voice_command.m4a';
    const isIOS = Platform.OS === 'ios';
    const mimeType = isIOS ? 'audio/m4a' : 'audio/mp4';

    formData.append('audio', {
      uri: audioUri,
      name: filename.endsWith('.m4a') || filename.endsWith('.mp4') ? filename : `${filename}.m4a`,
      type: mimeType,
    } as unknown as Blob);

    if (conversationId) {
      formData.append('conversation_id', conversationId);
    }

    return formData;
  },
};
