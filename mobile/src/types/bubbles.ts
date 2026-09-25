export interface BubblesMessage {
  id: string;
  sender: 'user' | 'bubbles';
  text: string;
  createdAt: string;
  status?: 'sending' | 'sent' | 'error';
}

export interface BubblesChatPayload {
  message: string;
  conversation_id?: string | null;
}

export interface BubblesChatResponse {
  response: string;
  conversation_id: string | null;
}

export interface BubblesSuggestion {
  id: string;
  label: string;
  prompt: string;
  iconName?: string;
}
