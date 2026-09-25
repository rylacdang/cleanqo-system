import { apiClient } from '@/api/client';
import { ApiResponse } from '@/types/auth';
import { BubblesChatPayload, BubblesChatResponse } from '@/types/bubbles';

export const bubblesApi = {
  /**
   * Send a chat message to Bubbles AI assistant.
   */
  async sendMessage(payload: BubblesChatPayload): Promise<BubblesChatResponse> {
    const response = await apiClient.post<ApiResponse<BubblesChatResponse>>('bubbles', payload);
    return response.data.data;
  },
};
