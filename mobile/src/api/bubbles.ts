import { apiClient } from '@/api/client';
import { File } from 'expo-file-system';
import { ApiResponse } from '@/types/auth';
import {
  BubblesChatPayload,
  BubblesChatResponse,
  BubblesVoiceResponse,
  BubblesStreamOptions,
} from '@/types/bubbles';
import { streamBubbles } from './bubbles-stream';

export const bubblesApi = {
  /**
   * Send a chat message to Bubbles AI assistant.
   */
  async sendMessage(
    payload: BubblesChatPayload,
    options?: BubblesStreamOptions,
  ): Promise<BubblesChatResponse> {
    if (options) return streamBubbles('bubbles', JSON.stringify(payload), options);

    const response = await apiClient.post<ApiResponse<BubblesChatResponse>>('bubbles', payload);

    return response.data.data;
  },

  /**
   * Send a voice recording to Bubbles AI assistant for transcription & chat.
   */
  async sendVoiceMessage(
    formData: FormData,
    options?: BubblesStreamOptions,
  ): Promise<BubblesVoiceResponse> {
    if (options) {
      // Expo's streaming fetch needs file bytes rather than React Native URI parts.
      const upload = new FormData();

      for (const [name, value] of formData.entries()) {
        if (typeof value === 'object' && 'uri' in value) {
          const recording = new File(String(value.uri));

          // Expo's multipart encoder accepts byte readers; preserve the recorder's metadata.
          upload.append(name, {
            name: 'name' in value ? String(value.name) : recording.name,
            type: 'type' in value ? String(value.type) : recording.type,
            bytes: () => recording.bytes(),
          } as unknown as Blob);
        } else {
          upload.append(name, value);
        }
      }

      return streamBubbles('bubbles/voice', upload, options);
    }

    const response = await apiClient.post<ApiResponse<BubblesVoiceResponse>>(
      'bubbles/voice',
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      },
    );

    return response.data.data;
  },
};
