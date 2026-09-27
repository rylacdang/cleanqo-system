import { bubblesApi } from '@/api/bubbles';
import {
  BubblesChatPayload,
  BubblesChatResponse,
  BubblesVoiceResponse,
} from '@/types/bubbles';
import { ApiError } from '@/types/auth';

export const bubblesService = {
  /**
   * Send user message to Bubbles and return response with translated friendly errors.
   */
  async sendMessage(payload: BubblesChatPayload): Promise<BubblesChatResponse> {
    try {
      return await bubblesApi.sendMessage(payload);
    } catch (error) {
      const apiErr = error as ApiError;
      if (apiErr?.status === 429) {
        throw new Error(
          'Bubbles is catching its breath! Please wait a few seconds before asking again.',
        );
      }
      throw new Error(apiErr?.message || 'Bubbles could not be reached right now.');
    }
  },

  /**
   * Send voice recording to Bubbles and return transcription & response.
   */
  async sendVoiceMessage(formData: FormData): Promise<BubblesVoiceResponse> {
    try {
      return await bubblesApi.sendVoiceMessage(formData);
    } catch (error) {
      const apiErr = error as ApiError;
      if (apiErr?.status === 429) {
        throw new Error(
          'Bubbles is catching its breath! Please wait a few seconds before asking again.',
        );
      }
      throw new Error(
        apiErr?.message || 'Bubbles could not process your voice command right now.',
      );
    }
  },
};
