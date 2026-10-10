import * as Speech from 'expo-speech';
import { Platform } from 'react-native';
import { useLanguageStore } from '@/store/use-language-store';
import type { Language } from '@/localization/preferences';

export interface BubblesVoiceOptions {
  voice?: string;
  language?: Language;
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

// Keep the English mascot voice; use gentler tuning for Tagalog pronunciation.
export const BUBBLES_VOICE_CONFIG = {
  pitch: 1.34,
  rate: 0.94,
  language: 'en-US',
};

// Strict male voice tokens and identifiers across iOS, Android, and Samsung
const STRICT_MALE_PATTERNS =
  /\b(male|man|boy|alex|aaron|daniel|arthur|oliver|evan|nathan|tom|george|fred|junior|lee|rishi|gordon|ralph|albert|bruce|david|james|john|robert|michael|william|richard|joseph|thomas|charles|christopher|matthew|anthony|donald|mark|paul|steven|andrew|kenneth|joshua|kevin|brian|edward|ronald|timothy|jason|jeffrey|ryan|jacob|gary|nicholas|eric|jonathan|stephen|larry|justin|scott|brandon|benjamin|samuel|gregory|frank|alexander|raymond|patrick|jack|dennis|jerry|tyler|jose|adam|henry|douglas|zachary|peter|kyle|walter|ethan|jeremy|harold|keith|christian|roger|noah|gerald|carl|terry|sean|austin|lawrence|jesse|dylan|bryan|joe|jordan|billy|willie|gabriel|logan|alan|juan|wayne|roy|randy|eugene|vincent|russell|louis|philip|bobby|johnny|bradley|-iom|-iol|-iob|-iod|-iof|-rop|-rjs|-gda|-afh|_m\d\d)\b/i;

// Prefer voices that do not advertise a network requirement.
const STRICT_NETWORK_PATTERNS =
  /\b(network|cloud|online|remote|streaming|stream)\b|-network\b|_network\b/i;

// Voice-name hints; device identifiers alone do not reliably establish gender.
const CONFIRMED_FEMALE_PATTERNS =
  /\b(female|woman|girl|lady|samantha|ava|nicky|zoe|allison|susan|victoria|karen|moira|tessa|zira|eva|fiona|hazel|linda|catherine|kate|serena|stephanie|kavya|siri_female|-sfg|-tpc|-wxg|-iog|_f\d\d)\b/i;

// Dedicated cute / child voice patterns
const CUTE_KID_PATTERNS = /\b(nicky|child|kid|young|baby|girl)\b/i;

// Device voice names may indicate an offline or local variant.
const LOCAL_VOICE_PATTERNS =
  /\b(local|compact|offline|embedded|on-device|ondevice)\b|-local\b|_local\b/i;

// Prefer the US English voice with faster startup in device playback comparisons.
const PREFERRED_ENGLISH_VOICE = 'en-us-x-iog-local';

// Spoken Tagalog wording only; keep chat text and backend identifiers unchanged.
const TAGALOG_SPEECH_TERMS: readonly [RegExp, string][] = [
  [/\bbookings?\b/gi, 'buking'],
  [/\bbook\b/gi, 'buk'],
  [/\bcash\b/gi, 'kash'],
  [/\bGCash\b/gi, 'G Cash'],
  [/\bqueue\b/gi, 'pila'],
  [/\bwashers?\b/gi, 'makinang panlaba'],
  [/\bdryers?\b/gi, 'makinang pampatuyo'],
  [/\bself[- ]service\b/gi, 'sariling paglalaba'],
  [/\bdrop[- ]off\b/gi, 'pag-iwan ng labada sa staff'],
  [/\bready for pick[- ]?up\b/gi, 'handa nang kunin'],
  [/\bpick[- ]?up\b/gi, 'pagkuha'],
  [/\bwash\s*(?:&|and)\s*dry\s*(?:,\s*|&\s*|and\s*)fold\b/gi, 'laba, patuyo at tupi'],
  [/\bwash\s*,\s*dry\s*(?:,\s*|&\s*|and\s*)fold\b/gi, 'laba, patuyo at tupi'],
  [/\bwash\s*(?:&|and)\s*dry\b/gi, 'laba at patuyo'],
  [/\bwash only\b/gi, 'laba lang'],
  [/\bdry only\b/gi, 'patuyo lang'],
];

class BubblesVoiceService {
  private activeSpeakingText: string | null = null;
  private cachedVoiceConfigs = new Map<Language, MascotVoiceConfig>();
  private voiceDiscovery: Promise<Speech.Voice[]> | null = null;
  private activeOnStopped: (() => void) | null = null;
  private primingVoice: { language: Language; identifier?: string } | null = null;
  private primedVoice: string | null = null;
  private currentSpeakId = 0;

  /**
   * Pre-cleans raw dialogue, comprehensively stripping all Unicode emojis,
   * symbols, dingbats, URLs, markdown syntax, and phonetically tuning brand
   * names and laundry units for natural cartoon mascot voice delivery.
   */
  public prepareSpeechText(
    rawText: string,
    language: Language = useLanguageStore.getState().language,
  ): string {
    const tagalog = language === 'tl';

    if (!rawText) return '';

    const spokenText = rawText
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
      .replace(/(\d+)\s*mins?\b/gi, tagalog ? '$1 minuto' : '$1 minutes')
      .replace(/(\d+)\s*hrs?\b/gi, tagalog ? '$1 oras' : '$1 hours')
      .replace(/(\d+)\s*secs?\b/gi, tagalog ? '$1 segundo' : '$1 seconds')
      // 10. Expand common conversational abbreviations
      .replace(/\bw\/(?=\s|$)/gi, tagalog ? 'may' : 'with')
      .replace(/\bw\/o(?=\s|$)/gi, tagalog ? 'walang' : 'without')
      .replace(/\bapprox\.?\b/gi, tagalog ? 'humigit-kumulang' : 'approximately')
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
      .replace(/([!?]|\.(?!\d))\s*/g, '$1 ')
      .trim();

    return tagalog
      ? TAGALOG_SPEECH_TERMS.reduce(
          (spoken, [pattern, replacement]) => spoken.replace(pattern, replacement),
          spokenText,
        )
      : spokenText;
  }

  /**
   * Keep utterances short without splitting decimal measurements or dropping words.
   */
  public splitIntoSentences(text: string): string[] {
    const limit = Math.min(180, Speech.maxSpeechInputLength);
    const sentences = text
      .split(/(?<=[.!?])\s+|\r?\n+/)
      .map((part) => part.trim())
      .filter(Boolean);
    const chunks: string[] = [];

    for (const sentence of sentences) {
      let remaining = sentence;

      while (remaining.length > limit) {
        const space = remaining.lastIndexOf(' ', limit);
        const boundary = space > 0 ? space : limit;

        chunks.push(remaining.slice(0, boundary));
        remaining = remaining.slice(boundary).trimStart();
      }

      if (remaining) chunks.push(remaining);
    }

    return chunks;
  }

  /**
   * Select a matching device voice and share discovery between concurrent callers.
   */
  public async resolveMascotVoice(
    language: Language = useLanguageStore.getState().language,
  ): Promise<MascotVoiceConfig> {
    const cached = this.cachedVoiceConfigs.get(language);

    if (cached) return cached;

    const tagalog = language === 'tl';
    const androidEnglish = !tagalog && Platform.OS === 'android';
    const fallback: MascotVoiceConfig = {
      voiceName: tagalog ? 'Default Filipino Voice' : 'Default English Voice',
      // Use normal tuning for Android English and Tagalog.
      pitch: tagalog || androidEnglish ? 1 : BUBBLES_VOICE_CONFIG.pitch,
      rate: tagalog || androidEnglish ? 1 : BUBBLES_VOICE_CONFIG.rate,
      language: tagalog ? 'fil-PH' : androidEnglish ? 'en' : 'en-US',
    };

    try {
      if (!this.voiceDiscovery) {
        this.voiceDiscovery = Speech.getAvailableVoicesAsync().catch((error) => {
          this.voiceDiscovery = null;

          throw error;
        });
      }

      const voices = await this.voiceDiscovery;
      const matchingVoices = voices.filter((voice) => {
        const locale = voice.language.toLowerCase().replace(/_/g, '-');
        const matches = tagalog ? /^(fil|tl)(-|$)/.test(locale) : /^en(-|$)/.test(locale);
        const name = `${voice.name} ${voice.identifier}`.toLowerCase();

        return (
          matches &&
          !STRICT_NETWORK_PATTERNS.test(name) &&
          (tagalog || !STRICT_MALE_PATTERNS.test(name))
        );
      });
      let bestVoice: Speech.Voice | undefined;
      let highestScore = -Infinity;

      for (const voice of matchingVoices) {
        const locale = voice.language.toLowerCase().replace(/_/g, '-');
        const name = `${voice.name} ${voice.identifier}`.toLowerCase();
        let score = LOCAL_VOICE_PATTERNS.test(name) ? 500 : 0;

        if (CONFIRMED_FEMALE_PATTERNS.test(name)) score += tagalog ? 600 : 150;

        if (tagalog && STRICT_MALE_PATTERNS.test(name)) score -= 600;

        if (!tagalog && CUTE_KID_PATTERNS.test(name)) score += 300;

        if (tagalog ? locale.endsWith('-ph') : locale === 'en-us') score += 20;

        if (!tagalog && voice.identifier.toLowerCase() === PREFERRED_ENGLISH_VOICE) score += 1000;

        if (score > highestScore) {
          highestScore = score;
          bestVoice = voice;
        }
      }

      const result = bestVoice
        ? {
            ...fallback,
            identifier: bestVoice.identifier,
            voiceName: bestVoice.name,
            // Android's installed speech module uses Locale(language), not forLanguageTag.
            language: androidEnglish ? bestVoice.language.split(/[-_]/)[0] : bestVoice.language,
            pitch:
              !tagalog &&
              !androidEnglish &&
              CUTE_KID_PATTERNS.test(`${bestVoice.name} ${bestVoice.identifier}`)
                ? 1.15
                : fallback.pitch,
          }
        : fallback;

      // Retry discovery on a later warmup if the engine had not initialized yet.
      if (voices.length > 0) this.cachedVoiceConfigs.set(language, result);
      else this.voiceDiscovery = null;

      return result;
    } catch {
      return fallback;
    }
  }

  /**
   * Cache voice selection and optionally load its synthesis model using silent speech.
   */
  public async warmup(
    language: Language = useLanguageStore.getState().language,
    prime = false,
  ): Promise<void> {
    const requestId = this.currentSpeakId;
    const voice = await this.resolveMascotVoice(language);

    // Preload the measured English voice; avoid priming slower, untested fallback voices.
    if (
      prime &&
      Platform.OS === 'android' &&
      language === 'en' &&
      voice.identifier !== PREFERRED_ENGLISH_VOICE
    )
      return;

    if (!prime || requestId !== this.currentSpeakId || this.activeSpeakingText || this.primingVoice)
      return;

    const voiceKey = voice.identifier ?? voice.language;

    if (this.primedVoice === voiceKey) return;

    const priming = { language, identifier: voice.identifier };

    this.primedVoice = null;
    this.primingVoice = priming;

    const clear = () => {
      if (this.primingVoice === priming) this.primingVoice = null;
    };

    try {
      Speech.speak(language === 'tl' ? 'Kumusta.' : 'Hi.', {
        voice: voice.identifier,
        language: voice.language,
        pitch: voice.pitch,
        rate: voice.rate,
        volume: 0,
        onDone: () => {
          if (this.primingVoice !== priming) return;

          this.primedVoice = voiceKey;
          clear();
        },
        onStopped: clear,
        onError: clear,
      });
    } catch {
      clear();
    }
  }

  /**
   * Buffer unfinished sentences and append spoken chunks without restarting earlier speech.
   */
  public createStream(options: BubblesVoiceOptions = {}) {
    const language = options.language ?? useLanguageStore.getState().language;
    const stopPreviousSpeech =
      this.activeSpeakingText !== null ||
      this.activeOnStopped !== null ||
      (this.primingVoice !== null &&
        (this.primingVoice.language !== language ||
          (options.voice !== undefined && options.voice !== this.primingVoice.identifier)));
    const speakId = ++this.currentSpeakId;

    if (stopPreviousSpeech) this.primingVoice = null;

    this.activeOnStopped?.();
    this.activeSpeakingText = null;

    let closed = false;
    let ended = false;
    let playing = false;
    let consumed = 0;
    let text = '';
    let firstChunkQueued = false;
    const queue: string[] = [];

    const close = (callback?: () => void) => {
      if (closed || this.currentSpeakId !== speakId) return;

      closed = true;
      queue.length = 0;
      this.activeSpeakingText = null;
      this.activeOnStopped = null;
      callback?.();
    };

    this.activeOnStopped = () => {
      if (closed) return;

      closed = true;
      queue.length = 0;
      options.onStopped?.();
    };

    const ready = Promise.all([
      this.resolveMascotVoice(language),
      stopPreviousSpeech ? Speech.stop() : Promise.resolve(),
    ]);

    void ready
      .then(() => {
        if (!closed && this.currentSpeakId === speakId && !options.voice)
          void this.warmup(language, true);
      })
      .catch(() => {});

    const pump = async () => {
      try {
        const [voice] = await ready;

        if (closed || playing || this.currentSpeakId !== speakId) return;

        const chunk = queue.shift();

        if (!chunk) {
          if (ended) close(options.onDone);

          return;
        }

        playing = true;
        // Queue behind silent warmup so a still-loading model is not interrupted.
        this.activeSpeakingText = text;
        Speech.speak(chunk, {
          voice: options.voice ?? voice.identifier,
          language: voice.language,
          pitch: options.pitch ?? voice.pitch,
          rate: options.rate ?? voice.rate,
          onStart: () => {
            if (!closed && this.currentSpeakId === speakId) {
              this.primedVoice = options.voice ?? voice.identifier ?? voice.language;
              options.onStart?.();
            }
          },
          onDone: () => {
            playing = false;
            void pump();
          },
          onStopped: () => close(options.onStopped),
          onError: (error) => close(() => options.onError?.(new Error(String(error)))),
        });
      } catch (error) {
        close(() => options.onError?.(error instanceof Error ? error : new Error(String(error))));
      }
    };

    const flush = (all = false) => {
      let remaining = text.slice(consumed);

      while (remaining) {
        const boundary = remaining.search(/[.!?]["”')\]]*(?=\s)|\r?\n/);
        let end = boundary >= 0 ? boundary + 1 : 0;

        // Release the opening clause sooner without splitting words or numeric values.
        if (!end && !firstChunkQueued) {
          const clause = remaining.search(/[,;:](?=\s)/);

          if (clause >= 40) end = clause + 1;

          if (!end && remaining.length > 120) end = remaining.lastIndexOf(' ', 100);
        }

        // Bound speech latency for long sentences while retaining whole words and numbers.
        if (!end && remaining.length > 240) end = remaining.lastIndexOf(' ', 200);

        if (!end && all) end = remaining.length;

        if (end <= 0) break;

        const raw = remaining.slice(0, end);

        consumed += end;

        const chunks = this.splitIntoSentences(this.prepareSpeechText(raw, language));

        queue.push(...chunks);

        if (!firstChunkQueued && chunks.length > 0) {
          firstChunkQueued = true;
        }

        remaining = text.slice(consumed);
      }

      void pump();
    };
    // Handle preparation failures even when no text ever arrives.

    void ready.catch((error) => close(() => options.onError?.(new Error(String(error)))));

    return {
      update: (value: string) => {
        if (closed || ended || this.currentSpeakId !== speakId) return;

        text = value;
        flush();
      },
      finish: (value: string) => {
        if (closed || this.currentSpeakId !== speakId) return;

        text = value;
        ended = true;
        flush(true);
      },
      stop: () => {
        if (this.currentSpeakId === speakId && !closed) {
          close(options.onStopped);
          this.primingVoice = null;
          void Speech.stop().catch(() => {});
        }
      },
    };
  }

  /**
   * Clear old speech and enqueue short utterances using the selected language.
   */
  public async speak(text: string, options?: BubblesVoiceOptions): Promise<void> {
    const language = options?.language ?? useLanguageStore.getState().language;
    const chunks = this.splitIntoSentences(this.prepareSpeechText(text, language));

    if (chunks.length === 0) {
      options?.onDone?.();

      return;
    }

    const speakId = ++this.currentSpeakId;

    this.primingVoice = null;
    this.activeOnStopped?.();
    this.activeOnStopped = options?.onStopped ?? null;
    this.activeSpeakingText = text;

    let finished = false;
    let started = false;

    const finish = (callback?: () => void) => {
      if (finished || this.currentSpeakId !== speakId) return;

      finished = true;
      this.activeSpeakingText = null;
      this.activeOnStopped = null;
      callback?.();
    };

    try {
      const [mascot] = await Promise.all([this.resolveMascotVoice(language), Speech.stop()]);

      if (this.currentSpeakId !== speakId) return;

      for (const [index, chunk] of chunks.entries()) {
        Speech.speak(chunk, {
          voice: options?.voice ?? mascot.identifier,
          pitch: options?.pitch ?? mascot.pitch,
          rate: options?.rate ?? mascot.rate,
          language: mascot.language,
          onStart: () => {
            if (finished || started || this.currentSpeakId !== speakId) return;

            this.primedVoice = options?.voice ?? mascot.identifier ?? mascot.language;
            started = true;
            options?.onStart?.();
          },
          onDone: () => {
            if (index === chunks.length - 1) finish(options?.onDone);
          },
          onStopped: () => finish(options?.onStopped),
          onError: (error) => {
            if (finished || this.currentSpeakId !== speakId) return;

            void Speech.stop().catch(() => {});
            finish(() => options?.onError?.(new Error(String(error))));
          },
        });
      }
    } catch (error) {
      finish(() => options?.onError?.(error instanceof Error ? error : new Error(String(error))));
    }
  }

  /**
   * Cancel pending preparation and clear the native speech queue.
   */
  public async stop(preserveWarmup = false): Promise<void> {
    if (preserveWarmup && this.primingVoice && !this.activeSpeakingText && !this.activeOnStopped)
      return;

    ++this.currentSpeakId;
    this.primingVoice = null;
    this.activeSpeakingText = null;

    const onStopped = this.activeOnStopped;

    this.activeOnStopped = null;
    onStopped?.();

    try {
      await Speech.stop();
    } catch {
      // Ignore stop errors on idle state.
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
