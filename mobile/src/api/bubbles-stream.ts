import { fetch } from 'expo/fetch';
import { ENV } from '@/config/env';
import { localizeSystemText, t } from '@/localization';
import { storage } from '@/utils/storage';
import type { BubblesActivity, BubblesStreamOptions, BubblesVoiceResponse } from '@/types/bubbles';

type StreamEvent =
  | ({ type: 'activity' } & BubblesActivity)
  | { type: 'start' }
  | { type: 'delta'; delta: string }
  | { type: 'transcription'; transcription: string }
  | { type: 'complete'; response: string; conversation_id: string | null }
  | { type: 'error'; message: string };

/** Consume SSE frames across arbitrary network/UTF-8 chunk boundaries. Never retry a tool run. */
export async function streamBubbles(
  path: string,
  body: string | FormData,
  options: BubblesStreamOptions = {},
): Promise<BubblesVoiceResponse> {
  const controller = new AbortController();
  const abort = () => controller.abort();

  options.signal?.addEventListener('abort', abort);

  if (options.signal?.aborted) controller.abort();

  let timeout: ReturnType<typeof setTimeout>;

  const resetTimeout = () => {
    clearTimeout(timeout);

    timeout = setTimeout(abort, 90_000);
  };

  resetTimeout();

  let reader: ReadableStreamDefaultReader<Uint8Array> | undefined;

  try {
    const token = await storage.getToken();

    const response = await fetch(`${ENV.API_URL}${path}`, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        Accept: 'text/event-stream',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(typeof body === 'string' ? { 'Content-Type': 'application/json' } : {}),
      },
      body,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => null);

      throw {
        status: response.status,
        message: localizeSystemText(error?.message || t('Bubbles could not be reached right now.')),
      };
    }

    if (!response.body || !response.headers.get('content-type')?.includes('text/event-stream')) {
      throw new Error(t('Bubbles could not be reached right now.'));
    }

    reader = response.body.getReader();

    const decoder = new TextDecoder();
    let buffer = '';
    let text = '';
    let pendingText = false;
    let lastPublishedAt = Number.NEGATIVE_INFINITY;
    let transcription = '';
    let result: BubblesVoiceResponse | null = null;

    const publishText = (force = false) => {
      if (!pendingText) return;
      const publishedAt = Date.now();
      if (!force && publishedAt - lastPublishedAt < 100) return;
      lastPublishedAt = publishedAt;
      pendingText = false;
      options.onText?.(text);
      if (controller.signal.aborted) throw new Error(t('Bubbles could not be reached right now.'));
    };

    const consume = () => {
      let boundary: number;

      while ((boundary = buffer.search(/\r?\n\r?\n/)) >= 0) {
        const frame = buffer.slice(0, boundary);
        buffer = buffer.slice(boundary + (buffer[boundary] === '\r' ? 4 : 2));

        const data = frame
          .split(/\r?\n/)
          .filter((line) => line.startsWith('data:'))
          .map((line) => line.slice(5).trimStart())
          .join('\n');

        if (!data) continue;

        const event = JSON.parse(data) as StreamEvent;

        if (controller.signal.aborted)
          throw new Error(t('Bubbles could not be reached right now.'));

        if (event.type === 'error') {
          publishText(true);
          throw new Error(event.message);
        }

        if (event.type === 'delta') {
          text += event.delta;
          pendingText = true;
        } else if (event.type === 'activity') {
          options.onActivity?.({ id: event.id, task: event.task, status: event.status });
        } else if (event.type === 'transcription') {
          transcription = event.transcription;
          options.onTranscription?.(transcription);
        } else if (event.type === 'complete') {
          text = event.response;
          pendingText = true;
          publishText(true);
          result = {
            response: event.response,
            conversation_id: event.conversation_id,
            transcription,
          };
        }
      }
    };

    while (true) {
      const { done, value } = await reader.read();

      if (controller.signal.aborted) throw new Error(t('Bubbles could not be reached right now.'));

      if (done) break;

      resetTimeout();
      buffer += decoder.decode(value, { stream: true });
      consume();
      publishText();
    }

    buffer += decoder.decode();
    consume();
    publishText(true);

    if (!result) throw new Error(t('Bubbles could not be reached right now.'));

    return result;
  } finally {
    clearTimeout(timeout!);
    options.signal?.removeEventListener('abort', abort);

    await reader?.cancel().catch(() => {});
    reader?.releaseLock();
  }
}
