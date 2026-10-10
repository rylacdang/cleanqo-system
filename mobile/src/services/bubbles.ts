import { t } from '@/localization';
import { bubblesApi } from '@/api/bubbles';
import {
  BubblesChatPayload,
  BubblesChatResponse,
  BubblesVoiceResponse,
  BubblesStreamOptions,
} from '@/types/bubbles';
import { ApiError } from '@/types/auth';
import { useLanguageStore } from '@/store/use-language-store';

export const bubblesService = {
  /**
   * Send user message to Bubbles and return response with translated friendly errors.
   */
  async sendMessage(
    payload: BubblesChatPayload,
    options?: BubblesStreamOptions,
  ): Promise<BubblesChatResponse> {
    try {
      return await bubblesApi.sendMessage(
        {
          ...payload,
          language: useLanguageStore.getState().language,
        },
        options,
      );
    } catch (error) {
      const apiErr = error as ApiError;

      if (apiErr?.status === 429) {
        throw new Error(
          t('Bubbles is catching its breath! Please wait a few seconds before asking again.'),
        );
      }

      throw new Error(apiErr?.message || t('Bubbles could not be reached right now.'));
    }
  },

  /**
   * Send voice recording to Bubbles and return transcription & response.
   */
  async sendVoiceMessage(
    formData: FormData,
    options?: BubblesStreamOptions,
  ): Promise<BubblesVoiceResponse> {
    formData.append('language', useLanguageStore.getState().language);

    try {
      return await bubblesApi.sendVoiceMessage(formData, options);
    } catch (error) {
      const apiErr = error as ApiError;

      if (apiErr?.status === 429) {
        throw new Error(
          t('Bubbles is catching its breath! Please wait a few seconds before asking again.'),
        );
      }

      throw new Error(
        apiErr?.message || t('Bubbles could not process your voice command right now.'),
      );
    }
  },
};
