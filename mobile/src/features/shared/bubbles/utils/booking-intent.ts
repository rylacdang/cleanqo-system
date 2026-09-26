/**
 * Utility for classifying booking intent.
 * Determines if a message is a bare booking command (lacking specifics) which should
 * trigger the interactive multi-step question card, or a detailed booking instruction
 * that should be sent directly to the AI agent for execution.
 */

// Informational question patterns (e.g. "how do I book?", "how to make a booking?")
const INFORMATIONAL_INQUIRY_REGEX =
  /^(?:how\s+(?:to|do|can|does|much)|what\s+(?:is|are)|where\s+(?:can|do|is)|why\b|can\s+you\s+(?:explain|tell)|is\s+it\s+possible\s+to)\b/i;

// Booking intent keywords or phrases
const BOOKING_INTENT_REGEX = /\b(?:book(?:ing)?|mag[- ]?book|magpa[- ]?laba|pabuking|intake)\b/i;

export function isBareBookingIntent(
  text: string,
  role: 'customer' | 'staff' = 'customer',
): boolean {
  if (!text) return false;

  // Clean trailing punctuation and normalize whitespace
  const normalized = text
    .trim()
    .toLowerCase()
    .replace(/[.,!?;:]+$/g, '')
    .trim();
  if (!normalized) return false;

  // 1. If it's an informational question (e.g. "how do I book?", "what is booking?"), let AI answer directly
  if (INFORMATIONAL_INQUIRY_REGEX.test(normalized)) {
    return false;
  }

  // 2. Check if the message contains any booking intent
  if (!BOOKING_INTENT_REGEX.test(normalized)) {
    return false;
  }

  // 3. Check for specific details that indicate the user already provided parameters:

  // (a) Phone number (e.g. 09091098824 or +639171234567)
  const hasPhone = /(?:09|\+?639)\d{9}/.test(normalized.replace(/[-\s()]/g, ''));

  // (b) Explicit weight or load counts (e.g. 8kg, 12 kg, 2 loads, 1 load)
  const hasWeightOrLoad = /\b\d+(?:\.\d+)?\s*(?:kg|kilo|kilos|load|loads)\b/i.test(normalized);

  // (c) Explicit laundry service tier or service mode mentions
  const hasServiceType =
    /\b(?:wash\s*(?:and|&)\s*dry|wash[,\s]+dry[,\s]+(?:and\s*)?fold|wash\s*only|dry\s*only|self[- ]?service|drop[- ]?off)\b/i.test(
      normalized,
    );

  // (d) Explicit third-party customer name (e.g. "for Andrea B.", "customer: John", "named Maria")
  // Exclude common personal pronouns or stop words like "me", "myself", "us", "them", "now", "today", "laundry"
  const hasNamedPerson =
    /\b(?:customer|guest|named)\s+[a-z]{2,}/i.test(normalized) ||
    /\bfor\s+(?!(?:me|myself|us|them|him|her|now|later|today|tomorrow|tonight|laundry|a\s+book|a\s+booking)\b)[a-z]{2,}/i.test(
      normalized,
    );

  // (e) Explicit payment method
  const hasPaymentMethod =
    /\b(?:paying\s+(?:with\s+)?(?:cash|gcash)|cash\s+on\s+delivery|cod|via\s+gcash)\b/i.test(
      normalized,
    );

  // (f) Explicit machine assignment
  const hasMachine = /\b(?:machine|washer|dryer|bay)\s*#?\s*\d+\b/i.test(normalized);

  // If the user already provided substantive booking details, send directly to the AI agent
  if (
    hasPhone ||
    hasWeightOrLoad ||
    hasServiceType ||
    hasNamedPerson ||
    hasPaymentMethod ||
    hasMachine
  ) {
    return false;
  }

  // Otherwise, it is a bare booking intent (e.g., "Create a booking", "Create a book for me", "Book laundry", "Magpalaba", "Help me book")
  return true;
}
