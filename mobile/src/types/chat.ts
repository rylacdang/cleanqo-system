export interface ChatUploadAttachment {
  uri: string;
  name: string;
  mimeType: string;
  size?: number;
  file?: Blob;
}

export interface ChatUser {
  id: number;
  name: string;
  email?: string;
  phone?: string | null;
  role?: 'admin' | 'staff' | 'customer' | string;
  role_label?: string;
  avatar_url?: string | null;
}

export interface ChatAttachment {
  url: string;
  name: string;
  type: 'image' | 'audio' | 'file';
  size: number;
}

export interface ChatMessage {
  id: number;
  conversation_id: number;
  sender: {
    id: number;
    name: string;
    role?: string;
  };
  body: string | null;
  attachment: ChatAttachment | null;
  is_read: boolean;
  read_at: string | null;
  created_at: string | null;
}

export interface Conversation {
  id: number;
  other_user: ChatUser | null;
  latest_message: ChatMessage | null;
  unread_count: number;
  last_message_at: string | null;
  created_at: string | null;
}

export interface PaginatedConversations {
  data: Conversation[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

export interface PaginatedChatMessages {
  booking_reference_body?: string | null;
  conversation: Conversation;
  messages: ChatMessage[];
  current_page?: number;
  last_page?: number;
  total?: number;
}
