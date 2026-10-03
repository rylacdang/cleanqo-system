import { chatApi, SendMessagePayload } from '@/api/chat';
import {
  ChatMessage,
  Conversation,
  PaginatedChatMessages,
  PaginatedConversations,
} from '@/types/chat';

export type { SendMessagePayload };

export const chatService = {
  markConversationRead: chatApi.markConversationRead,
  /**
   * Load paginated conversations for staff.
   */
  async getStaffConversations(perPage = 15, page = 1): Promise<PaginatedConversations> {
    return chatApi.listStaffConversations(perPage, page);
  },

  /**
   * Start or retrieve an existing conversation with a customer for staff.
   */
  async startStaffConversation(customerId: number): Promise<Conversation> {
    return chatApi.startStaffConversation(customerId);
  },

  /**
   * Load messages for a staff conversation.
   */
  async getStaffConversation(conversationId: number): Promise<PaginatedChatMessages> {
    return chatApi.getStaffConversation(conversationId);
  },

  /**
   * Send a message in a staff conversation.
   */
  async sendStaffMessage(
    conversationId: number,
    payload: SendMessagePayload,
  ): Promise<ChatMessage> {
    return chatApi.sendStaffMessage(conversationId, payload);
  },

  /**
   * Delete a message as staff.
   */
  async deleteStaffMessage(messageId: number): Promise<void> {
    return chatApi.deleteStaffMessage(messageId);
  },

  /**
   * Get unread message count for staff.
   */
  async getStaffUnreadCount(): Promise<number> {
    return chatApi.getStaffUnreadCount();
  },

  /**
   * Load store administrators available for direct staff communication.
   */
  async getStoreAdmins(): Promise<{ id: number; name: string; email: string; role: string }[]> {
    return chatApi.getStaffAdmins();
  },

  /**
   * Load paginated conversations for customer.
   */
  async getCustomerConversations(perPage = 15, page = 1): Promise<PaginatedConversations> {
    return chatApi.listCustomerConversations(perPage, page);
  },

  /**
   * Start or retrieve an existing conversation with an assigned staff member for customer.
   */
  async startCustomerConversation(staffId: number): Promise<Conversation> {
    return chatApi.startCustomerConversation(staffId);
  },

  /**
   * Load messages for a customer conversation.
   */
  async getCustomerConversation(conversationId: number): Promise<PaginatedChatMessages> {
    return chatApi.getCustomerConversation(conversationId);
  },

  /**
   * Send a message in a customer conversation.
   */
  async sendCustomerMessage(
    conversationId: number,
    payload: SendMessagePayload,
  ): Promise<ChatMessage> {
    return chatApi.sendCustomerMessage(conversationId, payload);
  },

  /**
   * Delete a message as customer.
   */
  async deleteCustomerMessage(messageId: number): Promise<void> {
    return chatApi.deleteCustomerMessage(messageId);
  },

  /**
   * Get unread message count for customer.
   */
  async getCustomerUnreadCount(): Promise<number> {
    return chatApi.getCustomerUnreadCount();
  },
};
