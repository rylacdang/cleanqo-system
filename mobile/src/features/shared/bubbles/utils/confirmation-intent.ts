import type { BubblesMessage } from '@/types/bubbles';

export interface BubblesConfirmation {
  kind: 'status' | 'operation';
  expiresAt: number;
}

const CONFIRMATION_WINDOW_MS = 5 * 60 * 1000;

/** Identify confirmation prompts for presentation only; the server authorizes every reply. */
export function detectBubblesConfirmation(
  messages: BubblesMessage[],
  role: 'customer' | 'staff',
  now = Date.now(),
): BubblesConfirmation | null {
  const latest = messages[messages.length - 1];

  if (latest?.sender !== 'bubbles' || latest.status !== 'sent') return null;

  const expiresAt = Date.parse(latest.createdAt) + CONFIRMATION_WINDOW_MS;

  if (!Number.isFinite(expiresAt) || expiresAt <= now) return null;

  const text = latest.text.replace(/[*_`]/g, '').trim();
  const isStatusConfirmation =
    /(?:Confirm\? Say 'Yes, confirm' or 'No'\.|Itutuloy\? Sabihin ang 'Oo, ituloy' o 'Hindi'\.)$/i.test(
      text,
    );

  if (isStatusConfirmation) return { kind: 'status', expiresAt };

  if (role !== 'staff') return null;

  const previousRequest = messages.slice(0, -1).findLast((message) => message.sender === 'user');
  const context = `${previousRequest?.text ?? ''} ${text}`;
  const mentionsOperation = /\b(?:operations?|operasyon)\b/i.test(context);
  const mentionsAction =
    /\b(?:pause|paused|pausing|reopen|reopening|resume|resuming|i-pause|ipause|buksan|itigil|ihinto|isara)\b/i.test(
      context,
    );
  const asksConfirmation =
    /(?:\b(?:confirm|proceed)\b[^?]*\?|\b(?:(?:shall|should|can) i|(?:would|do) you like)\b[^?]*\b(?:pause|reopen|resume)\b[^?]*\?|\b(?:itutuloy|ituloy|kumpirmahin|kumpirma|sigurado)\b[^?]*\?|\bgusto mo bang\b[^?]*\b(?:i-pause|ipause|buksan|itigil|ihinto|isara)\b[^?]*\?|\b(?:pakikumpirma|please confirm)\b)/i.test(
      text,
    );

  if (!mentionsOperation || !mentionsAction || !asksConfirmation) return null;

  return { kind: 'operation', expiresAt };
}
