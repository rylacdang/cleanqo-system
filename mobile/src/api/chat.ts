import { apiClient } from './client';
import { Platform } from 'react-native';
import {
  Conversation,
  ChatMessage,
  PaginatedConversations,
  PaginatedChatMessages,
} from '@/types/chat';

export interface SendMessagePayload {
  body?: string;
  attachmentUri?: string;
  attachmentName?: string;
  attachmentMimeType?: string;
  attachmentFile?: Blob;
}

export const chatApi = {
  async markConversationRead(
    role: 'staff' | 'customer',
    conversationId: number,
    lastMessageId: number,
  ): Promise<{ read_at: string }> {
    const response = await apiClient.post<{ data: { read_at: string } }>(
      `${role}/chat/${conversationId}/read`,
      { last_message_id: lastMessageId },
    );

    return response.data.data;
  },

  // Staff Endpoints
  async listStaffConversations(perPage = 15, page = 1): Promise<PaginatedConversations> {
    const res = await apiClient.get<{ data: PaginatedConversations }>(
      `staff/chat?per_page=${perPage}&page=${page}`,
    );

    return res.data.data;
  },

  async startStaffConversation(userId: number): Promise<Conversation> {
    const res = await apiClient.post<{ data: Conversation }>('staff/chat', {
      user_id: userId,
    });

    return res.data.data;
  },

  async getStaffConversation(conversationId: number): Promise<PaginatedChatMessages> {
    const res = await apiClient.get<{ data: PaginatedChatMessages }>(
      `staff/chat/${conversationId}`,
    );

    return res.data.data;
  },

  async sendStaffMessage(
    conversationId: number,
    payload: SendMessagePayload,
  ): Promise<ChatMessage> {
    const formData = new FormData();

    if (payload.body) {
      formData.append('body', payload.body);
    }

    if (payload.attachmentUri) {
      const filename =
        payload.attachmentName || payload.attachmentUri.split('/').pop() || 'upload.jpg';
      const match = /\.(\w+)$/.exec(filename);
      const type = payload.attachmentMimeType || (match ? `image/${match[1]}` : 'image/jpeg');

      if (payload.attachmentFile) {
        formData.append('attachment', payload.attachmentFile, filename);
      } else {
        formData.append('attachment', {
          uri: payload.attachmentUri,
          name: filename,
          type,
        } as unknown as Blob);
      }
    }

    const res = await apiClient.post<{ data: ChatMessage }>(
      `staff/chat/${conversationId}/messages`,
      formData,
      {
        headers: {
          'Content-Type': Platform.OS === 'web' ? undefined : 'multipart/form-data',
        },
        ...(payload.attachmentUri ? { timeout: 60000 } : {}),
      },
    );

    return res.data.data;
  },

  async deleteStaffMessage(messageId: number): Promise<void> {
    await apiClient.delete(`staff/chat/messages/${messageId}`);
  },

  async getStaffUnreadCount(): Promise<number> {
    const res = await apiClient.get<{ data: { unread_count: number } }>('staff/chat/unread-count');

    return res.data.data.unread_count;
  },

  async getStaffAdmins(): Promise<{ id: number; name: string; email: string; role: string }[]> {
    const res = await apiClient.get<{
      data: { id: number; name: string; email: string; role: string }[];
    }>('staff/chat/admins');

    return res.data.data;
  },

  // Customer Endpoints
  async listCustomerConversations(perPage = 15, page = 1): Promise<PaginatedConversations> {
    const res = await apiClient.get<{ data: PaginatedConversations }>(
      `customer/chat?per_page=${perPage}&page=${page}`,
    );

    return res.data.data;
  },

  async startCustomerConversation(userId: number): Promise<Conversation> {
    const res = await apiClient.post<{ data: Conversation }>('customer/chat', {
      user_id: userId,
    });

    return res.data.data;
  },

  async getCustomerConversation(conversationId: number): Promise<PaginatedChatMessages> {
    const res = await apiClient.get<{ data: PaginatedChatMessages }>(
      `customer/chat/${conversationId}`,
    );

    return res.data.data;
  },

  async sendCustomerMessage(
    conversationId: number,
    payload: SendMessagePayload,
  ): Promise<ChatMessage> {
    const formData = new FormData();

    if (payload.body) {
      formData.append('body', payload.body);
    }

    if (payload.attachmentUri) {
      const filename =
        payload.attachmentName || payload.attachmentUri.split('/').pop() || 'upload.jpg';
      const match = /\.(\w+)$/.exec(filename);
      const type = payload.attachmentMimeType || (match ? `image/${match[1]}` : 'image/jpeg');

      if (payload.attachmentFile) {
        formData.append('attachment', payload.attachmentFile, filename);
      } else {
        formData.append('attachment', {
          uri: payload.attachmentUri,
          name: filename,
          type,
        } as unknown as Blob);
      }
    }

    const res = await apiClient.post<{ data: ChatMessage }>(
      `customer/chat/${conversationId}/messages`,
      formData,
      {
        headers: {
          'Content-Type': Platform.OS === 'web' ? undefined : 'multipart/form-data',
        },
        ...(payload.attachmentUri ? { timeout: 60000 } : {}),
      },
    );

    return res.data.data;
  },

  async deleteCustomerMessage(messageId: number): Promise<void> {
    await apiClient.delete(`customer/chat/messages/${messageId}`);
  },

  async getCustomerUnreadCount(): Promise<number> {
    const res = await apiClient.get<{ data: { unread_count: number } }>(
      'customer/chat/unread-count',
    );

    return res.data.data.unread_count;
  },
};
