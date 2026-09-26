import { BubblesMessage, BubblesQuestionStep } from '@/types/bubbles';
import { CUSTOMER_BOOKING_STEPS, STAFF_BOOKING_STEPS } from '../components/bubbles-question-card';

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

/**
 * Analyzes conversation history to detect if a booking is in progress but missing
 * required details, returning only the question steps that still need to be answered.
 */
export function detectMissingBookingSteps(
  messages: BubblesMessage[],
  role: 'customer' | 'staff' = 'customer',
): BubblesQuestionStep[] | null {
  if (!messages || messages.length === 0) return null;

  // 1. If a booking has already been created/confirmed in this chat, do not show question card
  const hasCompletedBooking = messages.some((m) => {
    if (m.sender !== 'bubbles') return false;
    return (
      /\bBKG-\d{8}-[A-Z0-9]+\b/i.test(m.text) ||
      /booking (?:code|reference|has been created|is confirmed)/i.test(m.text) ||
      /successfully (?:created|booked)/i.test(m.text)
    );
  });
  if (hasCompletedBooking) return null;

  // 2. Must have user messages with booking intent
  const userMessages = messages.filter((m) => m.sender === 'user');
  if (userMessages.length === 0) return null;

  const fullUserText = userMessages
    .map((m) => m.text)
    .join(' ')
    .toLowerCase();
  const hasBookingIntent = /\b(?:book(?:ing)?|mag[- ]?book|magpa[- ]?laba|pabuking|intake)\b/i.test(
    fullUserText,
  );
  if (!hasBookingIntent) return null;

  // 3. Must be after the AI has responded (latest message is from bubbles)
  const lastMessage = messages[messages.length - 1];
  if (!lastMessage || lastMessage.sender !== 'bubbles') return null;

  // 4. Check which fields were already provided across user messages
  const hasServiceType =
    /\b(?:wash\s*(?:and|&)\s*dry|wash[,\s]+dry[,\s]+(?:and\s*)?fold|wash\s*only|dry\s*only)\b/i.test(
      fullUserText,
    );
  const hasServiceMode = /\b(?:drop[- ]?off|self[- ]?service|diy)\b/i.test(fullUserText);
  const hasWeightOrLoad = /\b\d+(?:\.\d+)?\s*(?:kg|kilo|kilos|load|loads)\b/i.test(fullUserText);
  const hasPaymentMethod =
    /\b(?:paying\s+(?:with\s+)?(?:cash|gcash)|cash\s+on\s+delivery|cod|via\s+gcash|\bcash\b|\bgcash\b)\b/i.test(
      fullUserText,
    );

  const baseSteps = role === 'staff' ? STAFF_BOOKING_STEPS : CUSTOMER_BOOKING_STEPS;

  const missingSteps = baseSteps.filter((step) => {
    if (step.id === 'service_type' && hasServiceType) return false;
    if (step.id === 'service_mode' && hasServiceMode) return false;
    if (step.id === 'weight_loads' && hasWeightOrLoad) return false;
    if ((step.id === 'payment_method' || step.id === 'payment_status') && hasPaymentMethod) {
      return false;
    }
    return true;
  });

  return missingSteps.length > 0 ? missingSteps : null;
}
