import * as Speech from 'expo-speech';
import { stripMarkdown } from '@/features/shared/bubbles/components/bubbles-markdown';

export interface BubblesVoiceOptions {
  pitch?: number;
  rate?: number;
  onStart?: () => void;
  onDone?: () => void;
  onStopped?: () => void;
  onError?: (error: Error) => void;
}

// BUBBLES MASCOT VOICE TUNING:
// Pitched slightly higher (1.25) with an energetic, articulate rate (1.05)
// to emulate the cheerful, cute, friendly animated blue washing machine mascot.
export const BUBBLES_VOICE_CONFIG = {
  pitch: 1.25,
  rate: 1.05,
  language: 'en-US',
};

class BubblesVoiceService {
  private activeSpeakingText: string | null = null;
  private currentListenerCleanup?: () => void;

  /**
   * Pre-cleans raw markdown text into natural spoken dialogue for TTS.
   */
  public prepareSpeechText(rawText: string): string {
    const cleaned = stripMarkdown(rawText)
      // Replace peso currency symbol with "pesos"
      .replace(/₱\s?(\d+(?:\.\d+)?)/g, '$1 pesos')
      .replace(/P(\d+(?:\.\d+)?)/g, '$1 pesos')
      // Remove URLs or file links
      .replace(/https?:\/\/\S+/gi, '')
      // Smooth out punctuation pauses
      .replace(/([.!?])\s*/g, '$1 ')
      .trim();

    return cleaned;
  }

  /**
   * Speaks the provided text using Bubbles' customized mascot voice.
   */
  public async speak(text: string, options?: BubblesVoiceOptions): Promise<void> {
    const spokenText = this.prepareSpeechText(text);
    if (!spokenText) return;

    try {
      // Stop any current playback first
      await this.stop();

      this.activeSpeakingText = text;

      Speech.speak(spokenText, {
        pitch: options?.pitch ?? BUBBLES_VOICE_CONFIG.pitch,
        rate: options?.rate ?? BUBBLES_VOICE_CONFIG.rate,
        language: BUBBLES_VOICE_CONFIG.language,
        onStart: () => {
          options?.onStart?.();
        },
        onDone: () => {
          this.activeSpeakingText = null;
          options?.onDone?.();
        },
        onStopped: () => {
          this.activeSpeakingText = null;
          options?.onStopped?.();
        },
        onError: (err) => {
          this.activeSpeakingText = null;
          options?.onError?.(new Error(String(err)));
        },
      });
    } catch (error) {
      this.activeSpeakingText = null;
      options?.onError?.(error instanceof Error ? error : new Error(String(error)));
    }
  }

  /**
   * Immediately stops any active speech.
   */
  public async stop(): Promise<void> {
    try {
      this.activeSpeakingText = null;
      await Speech.stop();
    } catch {
      // Ignore stop errors on idle state
    }
  }

  /**
   * Returns whether Speech is currently active.
   */
  public async isSpeaking(): Promise<boolean> {
    try {
      return await Speech.isSpeakingAsync();
    } catch {
      return false;
    }
  }

  /**
   * Gets the text currently being spoken, if any.
   */
  public getActiveText(): string | null {
    return this.activeSpeakingText;
  }
}

export const bubblesVoiceService = new BubblesVoiceService();
