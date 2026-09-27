import * as Speech from 'expo-speech';

export interface BubblesVoiceOptions {
  voice?: string;
  pitch?: number;
  rate?: number;
  onStart?: () => void;
  onDone?: () => void;
  onStopped?: () => void;
  onError?: (error: Error) => void;
}

export interface MascotVoiceConfig {
  identifier?: string;
  voiceName: string;
  pitch: number;
  rate: number;
  language: string;
}

// DEFAULT BUBBLES MASCOT VOICE TUNING:
// Pitched and paced to emulate the cheerful, bouncy 3D animated character
// buddy mascot (Pixar/Disney cartoon style), avoiding human female registers.
export const BUBBLES_VOICE_CONFIG = {
  pitch: 1.22,
  rate: 1.08,
  language: 'en-US',
};

// Female voice identifiers and name patterns to strictly avoid for Bubbles cartoon mascot
const FEMALE_VOICE_PATTERNS =
  /\b(female|woman|girl|samantha|karen|victoria|moira|tessa|zira|eva|fiona|hazel|susan|linda|catherine|allison|ava|kate|sfg|tpc|iog|wxg|siri_female)\b/i;

// Cartoon / novelty voice indicators (e.g. Apple's built-in "Junior" or "Fred")
const CARTOON_VOICE_PATTERNS = /\b(junior|fred|novelty|cartoon|comic)\b/i;

// Youthful, upbeat male voices that resonate as lively 3D animated characters when pitched up
const MALE_VOICE_PATTERNS =
  /\b(alex|aaron|daniel|arthur|oliver|evan|nathan|tom|george|male|-tpd|-iol|-iom|-rop|-rjs|-gda|-afh)\b/i;

class BubblesVoiceService {
  private activeSpeakingText: string | null = null;
  private resolvedVoicePromise: Promise<MascotVoiceConfig> | null = null;

  /**
   * Pre-cleans raw dialogue, comprehensively stripping all Unicode emojis,
   * symbols, dingbats, URLs, markdown syntax, and phonetically tuning brand
   * names and laundry units for natural cartoon mascot voice delivery.
   */
  public prepareSpeechText(rawText: string): string {
    if (!rawText) return '';

    return (
      rawText
        // 1. Remove code blocks and inline code
        .replace(/```[\s\S]*?```/g, '')
        .replace(/`([^`]+)`/g, '$1')
        // 2. Remove all Unicode Extended_Pictographic emojis (e.g. 🫧, 🧺, 🧼, 🤖, 🚀, 😊, etc.)
        .replace(/\p{Extended_Pictographic}/gu, '')
        // 3. Remove emoji variation selectors, skin tone modifiers, zero-width joiners, and keycaps
        .replace(/[\u{FE00}-\u{FE0F}\u{1F3FB}-\u{1F3FF}\u{200D}\u{20E3}]/gu, '')
        // 4. Remove symbols, arrows, geometric shapes, dingbats that TTS engines read aloud (⚡, ⏱️, ⏳, ✨, etc.)
        .replace(
          /[\u2190-\u21FF\u2300-\u23FF\u2460-\u24FF\u25A0-\u25FF\u2600-\u26FF\u2700-\u27BF\u2B00-\u2BFF]/gu,
          '',
        )
        // 5. Remove bullet characters that TTS speaks aloud as "bullet" or "black circle"
        .replace(/[•●▪‣⁃◆◇○◎★☆]/g, '')
        // 6. Remove URLs and markdown links
        .replace(/https?:\/\/\S+/gi, '')
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        // 7. Phonetic branding: ensure CleanQo is pronounced "Clean-Ko" rather than "Clean-Q-O"
        .replace(/\bCleanQo\b/gi, 'Clean-Ko')
        // 8. Expand currency symbols
        .replace(/₱\s?(\d+(?:\.\d+)?)/g, '$1 pesos')
        .replace(/\bPHP\s?(\d+(?:\.\d+)?)/gi, '$1 pesos')
        .replace(/P(\d+(?:\.\d+)?)/g, '$1 pesos')
        // 9. Expand common laundry and system units
        .replace(/(\d+)\s*kg\b/gi, '$1 kilos')
        .replace(/(\d+)\s*mins?\b/gi, '$1 minutes')
        .replace(/(\d+)\s*hrs?\b/gi, '$1 hours')
        .replace(/(\d+)\s*secs?\b/gi, '$1 seconds')
        // 10. Expand common conversational abbreviations
        .replace(/\bw\/(?=\s|$)/gi, 'with')
        .replace(/\bw\/o(?=\s|$)/gi, 'without')
        .replace(/\bapprox\.?\b/gi, 'approximately')
        .replace(/\bvs\.?\b/gi, 'versus')
        // 11. Strip markdown headings, lists, tables, and horizontal rules
        .replace(/#{1,6}\s+/g, '')
        .replace(/\*\*\*([^*]+)\*\*\*/g, '$1')
        .replace(/\*\*([^*]+)\*\*/g, '$1')
        .replace(/\*([^*]+)\*/g, '$1')
        .replace(/___([^_]+)___/g, '$1')
        .replace(/__([^_]+)__/g, '$1')
        .replace(/_([^_]+)_/g, '$1')
        .replace(/~~([^~]+)~~/g, '$1')
        .replace(/^[\s]*[-*+]\s+/gm, '')
        .replace(/^[\s]*\d+\.\s+/gm, '')
        .replace(/\|/g, ', ')
        .replace(/[-_]{3,}/g, '')
        // 12. Strip leftover formatting characters (raw asterisks, tildes, backticks, hashes, angle brackets)
        .replace(/[*~`#<>|]/g, '')
        // 13. Clean up multiple punctuation marks and spaces
        .replace(/\r?\n+/g, ' ')
        .replace(/\s{2,}/g, ' ')
        .replace(/[!]{2,}/g, '!')
        .replace(/[?]{2,}/g, '?')
        .replace(/\.{2,}/g, '.')
        .replace(/([.!?])\s*/g, '$1 ')
        .trim()
    );
  }

  /**
   * Resolves the best available device voice for Bubbles' 3D cartoon mascot persona.
   * Prioritizes cartoon novelty and boyish/youthful male voices while filtering out
   * adult female voice profiles to avoid sounding like a human woman or schoolgirl.
   */
  public async resolveMascotVoice(): Promise<MascotVoiceConfig> {
    if (!this.resolvedVoicePromise) {
      this.resolvedVoicePromise = (async () => {
        try {
          const voices = await Speech.getAvailableVoicesAsync();
          if (!voices || voices.length === 0) {
            return {
              identifier: undefined,
              voiceName: 'Default System',
              pitch: BUBBLES_VOICE_CONFIG.pitch,
              rate: BUBBLES_VOICE_CONFIG.rate,
              language: BUBBLES_VOICE_CONFIG.language,
            };
          }

          let bestVoice: Speech.Voice | null = null;
          let highestScore = -Infinity;

          for (const voice of voices) {
            const combined = `${voice.name} ${voice.identifier}`.toLowerCase();
            const isEnglish = voice.language.toLowerCase().startsWith('en');

            // Mascot speaks English dialogue
            if (!isEnglish) continue;

            // Reject adult female voice models
            if (FEMALE_VOICE_PATTERNS.test(combined)) continue;

            let score = 0;

            // 1. Apple Junior or Fred (classic novelty cartoon/character voice)
            if (CARTOON_VOICE_PATTERNS.test(combined)) {
              score += 150;
              if (combined.includes('junior')) score += 50;
            }
            // 2. High-quality youthful male voices (Alex, Aaron, Google TTS Male -tpd, -iol)
            else if (MALE_VOICE_PATTERNS.test(combined)) {
              score += 100;
              if (combined.includes('alex') || combined.includes('aaron')) score += 20;
            } else {
              score += 10;
            }

            if (voice.quality === Speech.VoiceQuality.Enhanced) score += 15;
            if (voice.language.toLowerCase().includes('en-us')) score += 5;

            if (score > highestScore) {
              highestScore = score;
              bestVoice = voice;
            }
          }

          if (bestVoice) {
            const combined = `${bestVoice.name} ${bestVoice.identifier}`.toLowerCase();
            const isJunior = combined.includes('junior');

            return {
              identifier: bestVoice.identifier,
              voiceName: bestVoice.name,
              // Apple Junior is already tuned to a cartoon register (1.08 pitch).
              // Male voices (Alex, Aaron, Google Male) shift into animated mascot buddy register at 1.22.
              pitch: isJunior ? 1.08 : 1.22,
              rate: 1.08,
              language: bestVoice.language || 'en-US',
            };
          }

          // Fallback: If only female or unrecognized voices exist on the device,
          // shift pitch down to 0.92 so it sounds like an androgynous animated robot
          // rather than a squeaky high-pitched girl.
          return {
            identifier: undefined,
            voiceName: 'Default Neutral Fallback',
            pitch: 0.92,
            rate: 1.08,
            language: 'en-US',
          };
        } catch {
          return {
            identifier: undefined,
            voiceName: 'Default System',
            pitch: BUBBLES_VOICE_CONFIG.pitch,
            rate: BUBBLES_VOICE_CONFIG.rate,
            language: BUBBLES_VOICE_CONFIG.language,
          };
        }
      })();
    }

    return this.resolvedVoicePromise;
  }

  /**
   * Speaks the provided text using Bubbles' customized 3D cartoon mascot voice.
   */
  public async speak(text: string, options?: BubblesVoiceOptions): Promise<void> {
    const spokenText = this.prepareSpeechText(text);
    if (!spokenText) return;

    try {
      // Stop any current playback first
      await this.stop();

      this.activeSpeakingText = text;
      const mascot = await this.resolveMascotVoice();

      Speech.speak(spokenText, {
        voice: options?.voice ?? mascot.identifier,
        pitch: options?.pitch ?? mascot.pitch,
        rate: options?.rate ?? mascot.rate,
        language: mascot.language,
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
