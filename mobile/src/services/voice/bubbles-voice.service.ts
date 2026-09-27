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

// BUBBLES MASCOT VOICE TUNING (CUTE CHUBBY FEMALE KID):
// Pitched to 1.34 to shift vocal formants into an adorable, bubbly little girl
// cartoon character (Pixar/Disney cartoon style).
// Paced to 0.94 for that rounded, chubby, friendly animated cadence.
export const BUBBLES_VOICE_CONFIG = {
  pitch: 1.34,
  rate: 0.94,
  language: 'en-US',
};

// Strict male voice tokens and identifiers across iOS, Android, and Samsung
const STRICT_MALE_PATTERNS =
  /\b(male|man|boy|alex|aaron|daniel|arthur|oliver|evan|nathan|tom|george|fred|junior|lee|rishi|gordon|ralph|albert|bruce|david|james|john|robert|michael|william|richard|joseph|thomas|charles|christopher|matthew|anthony|donald|mark|paul|steven|andrew|kenneth|joshua|kevin|brian|edward|ronald|timothy|jason|jeffrey|ryan|jacob|gary|nicholas|eric|jonathan|stephen|larry|justin|scott|brandon|benjamin|samuel|gregory|frank|alexander|raymond|patrick|jack|dennis|jerry|tyler|jose|adam|henry|douglas|zachary|peter|kyle|walter|ethan|jeremy|harold|keith|christian|roger|noah|gerald|carl|terry|sean|austin|lawrence|jesse|dylan|bryan|joe|jordan|billy|willie|gabriel|logan|alan|juan|wayne|roy|randy|eugene|vincent|russell|louis|philip|bobby|johnny|bradley|-iom|-iol|-iob|-iod|-iof|-rop|-rjs|-gda|-afh|_m\d\d)\b/i;

// Strictly exclude network / cloud voices that require remote RPC streaming (causing 2.5-4s delays)
const STRICT_NETWORK_PATTERNS =
  /\b(network|cloud|online|remote|streaming|stream)\b|-network\b|_network\b/i;

// Confirmed female voice names and tokens across iOS (Samantha, Ava, Nicky, etc.) and Android (sfg, tpd, tpc, etc.)
const CONFIRMED_FEMALE_PATTERNS =
  /\b(female|woman|girl|lady|samantha|ava|nicky|zoe|allison|susan|victoria|karen|moira|tessa|zira|eva|fiona|hazel|linda|catherine|kate|serena|stephanie|kavya|siri_female|-sfg|-tpd|-tpc|-wxg|-iog|_f\d\d)\b/i;

// Dedicated cute / child voice patterns
const CUTE_KID_PATTERNS = /\b(nicky|child|kid|young|baby|girl)\b/i;

// On-device / local / compact voices that synthesize immediately (<50ms) on local DSP
const LOCAL_VOICE_PATTERNS =
  /\b(local|compact|offline|embedded|on-device|ondevice)\b|-local\b|_local\b/i;

class BubblesVoiceService {
  private activeSpeakingText: string | null = null;
  private cachedVoiceConfig: MascotVoiceConfig | null = null;
  private currentSpeakId = 0;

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
   * Splits dialogue into natural, punchy sentences so sentence 1 synthesizes in
   * under 50ms and begins playing immediately, eliminating long buffer delays.
   */
  public splitIntoSentences(text: string): string[] {
    if (!text) return [];

    const rawChunks = text
      .split(/(?<=[.!?])\s+|\r?\n+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    if (rawChunks.length <= 1) {
      return rawChunks;
    }

    // Merge overly short fragments (< 25 characters) with next sentence for natural cadence
    const merged: string[] = [];
    let current = '';

    for (const chunk of rawChunks) {
      if (current.length === 0) {
        current = chunk;
      } else if (current.length < 25) {
        current += ' ' + chunk;
      } else {
        merged.push(current);
        current = chunk;
      }
    }

    if (current.length > 0) {
      merged.push(current);
    }

    return merged;
  }

  /**
   * Resolves the best available device voice for Bubbles' female kid mascot persona.
   * Strictly filters out any male voice models and explicitly targets verified
   * female/kid voices (Samantha, Ava, Nicky, Google Female sfg/tpd).
   */
  public async resolveMascotVoice(): Promise<MascotVoiceConfig> {
    if (this.cachedVoiceConfig) {
      return this.cachedVoiceConfig;
    }

    try {
      const voices = await Speech.getAvailableVoicesAsync();
      if (!voices || voices.length === 0) {
        this.cachedVoiceConfig = {
          identifier: undefined,
          voiceName: 'Default Kid Voice',
          pitch: BUBBLES_VOICE_CONFIG.pitch,
          rate: BUBBLES_VOICE_CONFIG.rate,
          language: BUBBLES_VOICE_CONFIG.language,
        };
        return this.cachedVoiceConfig;
      }

      let bestVoice: Speech.Voice | null = null;
      let highestScore = -Infinity;

      for (const voice of voices) {
        const combined = `${voice.name} ${voice.identifier}`.toLowerCase();
        const isEnglish = (voice.language || '').toLowerCase().startsWith('en');

        // Must be English
        if (!isEnglish) continue;

        // 1. STRICTLY REJECT ALL MALE VOICES
        if (STRICT_MALE_PATTERNS.test(combined)) {
          continue;
        }

        // 2. STRICTLY REJECT NETWORK / CLOUD VOICES (causes 2.5-4s latency!)
        if (STRICT_NETWORK_PATTERNS.test(combined)) {
          continue;
        }

        // 3. MUST BE A CONFIRMED FEMALE OR KID VOICE
        const isFemale = CONFIRMED_FEMALE_PATTERNS.test(combined);
        const isKid = CUTE_KID_PATTERNS.test(combined);

        // Discard any ambiguous voice that could be the device's default male voice
        if (!isFemale && !isKid) {
          continue;
        }

        let score = 0;

        // Massive bonus for confirmed local/on-device voice (instant 0-50ms synthesis)
        if (LOCAL_VOICE_PATTERNS.test(combined)) {
          score += 500;
        }

        if (isKid) {
          score += 300;
        }
        if (combined.includes('nicky')) {
          score += 200;
        }
        if (combined.includes('samantha') || combined.includes('ava') || combined.includes('zoe')) {
          score += 180;
        }
        if (
          combined.includes('-sfg') ||
          combined.includes('-tpd') ||
          combined.includes('-tpc') ||
          combined.includes('-iog')
        ) {
          score += 150;
        }

        if ((voice.language || '').toLowerCase().includes('en-us')) {
          score += 20;
        }

        if (score > highestScore) {
          highestScore = score;
          bestVoice = voice;
        }
      }

      if (bestVoice) {
        const combined = `${bestVoice.name} ${bestVoice.identifier}`.toLowerCase();
        const isNaturalKid =
          combined.includes('nicky') || combined.includes('child') || combined.includes('kid');

        this.cachedVoiceConfig = {
          identifier: bestVoice.identifier,
          voiceName: bestVoice.name,
          // Naturally pitched kid voices (Nicky) use 1.15; adult female voices pitch up to 1.34 for chubby cute kid resonance
          pitch: isNaturalKid ? 1.15 : BUBBLES_VOICE_CONFIG.pitch,
          rate: BUBBLES_VOICE_CONFIG.rate,
          language: bestVoice.language || 'en-US',
        };
        return this.cachedVoiceConfig;
      }

      // Fallback: Pick the first English voice in `voices` that is confirmed NOT male and NOT network
      const nonMaleLocalEnglish = voices.find((v) => {
        const isEn = (v.language || '').toLowerCase().startsWith('en');
        const comb = `${v.name} ${v.identifier}`.toLowerCase();
        return isEn && !STRICT_MALE_PATTERNS.test(comb) && !STRICT_NETWORK_PATTERNS.test(comb);
      });

      this.cachedVoiceConfig = {
        identifier: nonMaleLocalEnglish ? nonMaleLocalEnglish.identifier : undefined,
        voiceName: nonMaleLocalEnglish ? nonMaleLocalEnglish.name : 'Default Kid Voice',
        pitch: BUBBLES_VOICE_CONFIG.pitch,
        rate: BUBBLES_VOICE_CONFIG.rate,
        language: 'en-US',
      };
      return this.cachedVoiceConfig;
    } catch {
      this.cachedVoiceConfig = {
        identifier: undefined,
        voiceName: 'Default Kid Voice',
        pitch: BUBBLES_VOICE_CONFIG.pitch,
        rate: BUBBLES_VOICE_CONFIG.rate,
        language: BUBBLES_VOICE_CONFIG.language,
      };
      return this.cachedVoiceConfig;
    }
  }

  /**
   * Pre-warms the voice synthesizer and caches local voice selection so speech
   * starts instantly in 0ms on the first word.
   */
  public async warmup(): Promise<void> {
    try {
      await this.resolveMascotVoice();
    } catch {
      // Ignore warmup errors
    }
  }

  /**
   * Speaks dialogue using Bubbles' cute chubby female kid voice.
   * Uses local on-device synthesis for instantaneous (<50ms) speech start time.
   */
  public async speak(text: string, options?: BubblesVoiceOptions): Promise<void> {
    const spokenText = this.prepareSpeechText(text);
    if (!spokenText) return;

    this.currentSpeakId = Date.now();
    const speakId = this.currentSpeakId;

    try {
      // 1. Resolve mascot voice (instant 0ms lookup once pre-warmed)
      const mascot = await this.resolveMascotVoice();

      // Check if stop() was called during async voice resolution
      if (this.currentSpeakId !== speakId) {
        return;
      }

      this.activeSpeakingText = text;

      Speech.speak(spokenText, {
        voice: options?.voice ?? mascot.identifier,
        pitch: options?.pitch ?? mascot.pitch,
        rate: options?.rate ?? mascot.rate,
        language: mascot.language,
        onStart: () => {
          if (this.currentSpeakId === speakId) {
            options?.onStart?.();
          }
        },
        onDone: () => {
          if (this.currentSpeakId === speakId) {
            this.activeSpeakingText = null;
            options?.onDone?.();
          }
        },
        onStopped: () => {
          if (this.currentSpeakId === speakId) {
            this.activeSpeakingText = null;
            options?.onStopped?.();
          }
        },
        onError: (err) => {
          if (this.currentSpeakId === speakId) {
            this.activeSpeakingText = null;
            options?.onError?.(new Error(String(err)));
          }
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
    this.activeSpeakingText = null;
    this.currentSpeakId = Date.now();
    try {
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

// Pre-warm voice resolution immediately in background so it is instantly available in 0ms
setTimeout(() => {
  bubblesVoiceService.warmup().catch(() => {});
}, 50);
