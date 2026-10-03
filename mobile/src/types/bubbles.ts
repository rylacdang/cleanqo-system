export interface BubblesHistoryEntry {
  query: string;
  timestamp: string;
}

export interface BubblesMessage {
  id: string;
  sender: 'user' | 'bubbles';
  text: string;
  createdAt: string;
  status?: 'sending' | 'streaming' | 'sent' | 'error';
}

export interface BubblesChatPayload {
  message: string;
  conversation_id?: string | null;
  language?: 'en' | 'tl';
}

export interface BubblesChatResponse {
  response: string;
  conversation_id: string | null;
}

export interface BubblesVoiceResponse {
  transcription: string;
  response: string;
  conversation_id: string | null;
}

export interface BubblesStreamOptions {
  signal?: AbortSignal;
  onText?: (text: string) => void;
  onTranscription?: (text: string) => void;
}

export interface BubblesSuggestion {
  id: string;
  label: string;
  prompt: string;
  iconName?: string;
}

export interface BubblesQuestionOption {
  id: string;
  number: number;
  label: string;
  value: string;
  sublabel?: string;
}

export interface BubblesQuestionStep {
  id: string;
  question: string;
  options: BubblesQuestionOption[];
  allowCustom?: boolean;
}

export interface BubblesQuestionFlow {
  id: string;
  title: string;
  steps: BubblesQuestionStep[];
}
