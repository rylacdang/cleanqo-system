import { BubblesMessage, BubblesQuestionStep } from '@/types/bubbles';
import { CUSTOMER_BOOKING_STEPS, STAFF_BOOKING_STEPS } from '../components/bubbles-question-card';

/**
 * Utility for classifying booking intent.
 * Determines if a message is a bare booking command (lacking specifics) which should
 * trigger the interactive multi-step question card, or a detailed booking instruction
 * that should be sent directly to the AI agent for execution.
 */

// Informational questions (e.g. "how do I book?")
const INFORMATIONAL_INQUIRY_REGEX =
  /^(?:how\s+(?:to|do|can|does|much)|what\s+(?:is|are)|where\s+(?:can|do|is)|why\b|can\s+you\s+(?:explain|tell)|is\s+it\s+possible\s+to)\b/i;

const BOOKING_INTENT_REGEX = /\b(?:book(?:ing)?|mag[- ]?book|magpa[- ]?laba|pabuking|intake)\b/i;

/**
 * True when AI asks staff for walk-in name/phone — those stay as plain chat.
 */
export function isAskingForCustomerIdentity(aiText: string): boolean {
  if (!aiText) return false;

  const text = aiText.toLowerCase();

  const mentionsName = /\b(name|guest\s*name|customer\s*name|full\s*name)\b/.test(text);
  const mentionsPhone =
    /\b(phone|mobile|cellphone|contact|phone\s*number|mobile\s*number|contact\s*number)\b/.test(
      text,
    );

  if (!mentionsName && !mentionsPhone) return false;

  // Skip confirmations like "Customer Name: John, Phone: 0917..."
  const isRequest =
    /\b(need|needs|require|required|provide|please|kindly|share|tell|give|enter|type|send|what|who|which|may\s+i\s+have|missing|still|ask|let\s+me\s+know)\b/.test(
      text,
    ) || text.includes('?');

  return isRequest;
}

export function isBareBookingIntent(
  text: string,
  role: 'customer' | 'staff' = 'customer',
): boolean {
  if (!text) return false;

  // Normalize
  const normalized = text
    .trim()
    .toLowerCase()
    .replace(/[.,!?;:]+$/g, '')
    .trim();

  if (!normalized) return false;

  // Skip info questions
  if (INFORMATIONAL_INQUIRY_REGEX.test(normalized)) {
    return false;
  }

  // Skip non-booking messages
  if (!BOOKING_INTENT_REGEX.test(normalized)) {
    return false;
  }

  const hasPhone = /(?:09|\+?639)\d{9}/.test(normalized.replace(/[-\s()]/g, ''));

  const hasWeightOrLoad = /\b\d+(?:\.\d+)?\s*(?:kg|kilo|kilos|load|loads)\b/i.test(normalized);

  // Covers "Wash, Dry & Fold (P275/load)", "Wash & Dry", "Drop-off", etc.
  const hasServiceType =
    /\b(?:wash|dry|fold)\b/i.test(normalized) ||
    /p\d+\s*\/\s*load/i.test(normalized) ||
    /\b(?:drop[- ]?off|self[- ]?service|diy)\b/i.test(normalized);

  // (e.g. "for Andrea", "customer John") — excludes pronouns like "for me"
  const hasNamedPerson =
    /\b(?:customer|guest|named)\s+[a-z]{2,}/i.test(normalized) ||
    /\bfor\s+(?!(?:me|myself|us|them|him|her|now|later|today|tomorrow|tonight|laundry|a\s+book|a\s+booking)\b)[a-z]{2,}/i.test(
      normalized,
    );

  // Covers "Paid in Cash", "Paid via GCash", "Unpaid"
  const hasPaymentMethod =
    /\b(?:paying\s+(?:with\s+)?(?:cash|gcash)|cash\s+on\s+delivery|cod|via\s+gcash|\bcash\b|\bgcash\b|\bpaid\b|\bunpaid\b|payment\s*status|pay\s*on\s*pickup|collect\s*on\s*pickup)\b/i.test(
      normalized,
    );

  const hasMachine = /\b(?:machine|washer|dryer|bay)\s*#?\s*\d+\b/i.test(normalized);

  // Has details → send straight to AI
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

  return true;
}

/**
 * Returns only the booking steps still missing, or null.
 */
export function detectMissingBookingSteps(
  messages: BubblesMessage[],
  role: 'customer' | 'staff' = 'customer',
): BubblesQuestionStep[] | null {
  if (!messages || messages.length === 0) return null;

  // Skip if booking already created
  const hasCompletedBooking = messages.some((m) => {
    if (m.sender !== 'bubbles') return false;

    return (
      /\bBKG-\d{8}-[A-Z0-9]+\b/i.test(m.text) ||
      /booking (?:code|reference|has been created|is confirmed)/i.test(m.text) ||
      /successfully (?:created|booked)/i.test(m.text)
    );
  });

  if (hasCompletedBooking) return null;

  // Skip if no booking intent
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

  // Only after AI replied
  const lastMessage = messages[messages.length - 1];

  if (!lastMessage || lastMessage.sender !== 'bubbles') return null;

  const hasServiceType =
    /\b(?:wash|dry|fold)\b/i.test(fullUserText) || /p\d+\s*\/\s*load/i.test(fullUserText);
  const hasServiceMode = /\b(?:drop[- ]?off|self[- ]?service|diy)\b/i.test(fullUserText);
  const hasWeightOrLoad = /\b\d+(?:\.\d+)?\s*(?:kg|kilo|kilos|load|loads)\b/i.test(fullUserText);
  const hasPaymentMethod =
    /\b(?:paying\s+(?:with\s+)?(?:cash|gcash)|cash\s+on\s+delivery|cod|via\s+gcash|\bcash\b|\bgcash\b|\bpaid\b|\bunpaid\b|payment\s*status|pay\s*on\s*pickup|collect\s*on\s*pickup)\b/i.test(
      fullUserText,
    );

  // Staff name/phone stays as chat, but only when service/mode/weight/payment
  // are already complete. Otherwise still show the form for what's missing.
  if (
    role === 'staff' &&
    hasServiceType &&
    hasServiceMode &&
    hasWeightOrLoad &&
    hasPaymentMethod &&
    isAskingForCustomerIdentity(lastMessage.text)
  ) {
    return null;
  }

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

export function isAskingForBookingAddons(text: string): boolean {
  if (!text || /\bBKG-\d{8}-[A-Z0-9]+\b/i.test(text)) return false;

  const normalized = text
    .replace(/[\u2010-\u2015]/g, '-')
    .replace(/[\u00a0\u202f]/g, ' ')
    .replace(/[*_`]/g, '')
    .replace(/\b(add[- ]?ons?)\s*:\s*/gi, '$1: ');
  // Keep the selection request and its subject together. A stock answer can
  // mention detergent and end with an unrelated "Would you like anything else?".
  const choiceBeforeAddon =
    /\b(?:would (?:you|they|the customer|the guest) (?:like|prefer)|do you (?:want|need)|does (?:the customer|the guest) (?:want|need)|want any|any optional|choose|select|pick|gusto|nais|dagdag|pumili|piliin|kailangan)\b[^.!?\n]{0,120}\b(?:add[- ]?ons?|add\s+(?:any\s+)?(?:optional\s+)?supplies|detergents?|softeners?|panlaba|fabcon)\b/i;
  const specificAddonChoice =
    /\b(?:which|what)\b[^.!?\n]{0,60}\b(?:add[- ]?ons?|detergents?|softeners?|panlaba|fabcon)\b[^.!?\n]{0,60}\b(?:prefer|like|want|choose|select|pick)\b/i;
  const addonBeforeChoice =
    /\b(?:add[- ]?ons?|detergents?|softeners?|panlaba|fabcon)\b[^.!?\n]{0,80}\b(?:would (?:you|they|the customer|the guest) (?:like|prefer)|do you (?:want|need)|prefer none|choose|select|pick|pumili|piliin)\b/i;
  const shortAddonQuestion =
    /^(?:any|how about(?: any)?)\s+(?:optional\s+)?add[- ]?ons?\b[^.!?\n]{0,80}\?\s*$/i;
  const inventoryInquiry =
    /\b(?:stock|inventory|running low|low on|restock|reorder|remaining|available quantity|supplies left)\b/i;

  return (normalized.match(/[^.!?\n]+[.!?]?/g) ?? []).some((part) => {
    const sentence = part.trim();
    if (inventoryInquiry.test(sentence)) return false;

    return (
      choiceBeforeAddon.test(sentence) ||
      specificAddonChoice.test(sentence) ||
      addonBeforeChoice.test(sentence) ||
      shortAddonQuestion.test(sentence)
    );
  });
}
