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
  activity?: BubblesActivity[];
}

export interface BubblesActivity {
  id: string;
  task:
    | 'machines'
    | 'bookings'
    | 'services'
    | 'supplies'
    | 'create_booking'
    | 'booking_status'
    | 'machine_status'
    | 'operations'
    | 'request';
  status: 'running' | 'completed' | 'failed' | 'awaiting_confirmation' | 'interrupted';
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
  onActivity?: (activity: BubblesActivity) => void;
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
