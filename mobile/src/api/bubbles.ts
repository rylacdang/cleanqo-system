import { apiClient } from '@/api/client';
import { ApiResponse } from '@/types/auth';
import {
  BubblesChatPayload,
  BubblesChatResponse,
  BubblesVoiceResponse,
} from '@/types/bubbles';

export const bubblesApi = {
  /**
   * Send a chat message to Bubbles AI assistant.
   */
  async sendMessage(payload: BubblesChatPayload): Promise<BubblesChatResponse> {
    const response = await apiClient.post<ApiResponse<BubblesChatResponse>>('bubbles', payload);
    return response.data.data;
  },

  /**
   * Send a voice recording to Bubbles AI assistant for transcription & chat.
   */
  async sendVoiceMessage(formData: FormData): Promise<BubblesVoiceResponse> {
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
