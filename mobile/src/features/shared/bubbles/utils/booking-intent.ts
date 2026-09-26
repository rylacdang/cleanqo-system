/**
 * Utility for classifying booking intent.
 * Determines if a message is a bare booking command (lacking specifics) which should
 * trigger the interactive multi-step question card, or a detailed booking instruction
 * that should be sent directly to the AI agent for execution.
 */

const BARE_BOOKING_PHRASES = [
  'create a booking',
  'create booking',
  'book a laundry',
  'book laundry',
  'book now',
  'book',
  'i want to book',
  'make a booking',
  'magpa-laba',
  'magpalaba',
  'magpa laba',
  'pabuking',
  'walk-in intake',
  'walk in booking',
  'intake walk-in',
  'intake guest',
  'help me book',
  'new booking',
  'booking',
  'mag-book',
  'mag book',
  'start booking',
];

export function isBareBookingIntent(
  text: string,
  role: 'customer' | 'staff' = 'customer',
): boolean {
  const normalized = text.trim().toLowerCase();
  if (!normalized) return false;

  // Check for specific customer phone number (e.g. 09091098824 or +639171234567)
  const hasPhone = /(?:09|\+?639)\d{9}/.test(normalized.replace(/[-\s()]/g, ''));

  // Check for explicit weight or load counts (e.g. 8kg, 12 kg, 2 loads, 1 load)
  const hasWeightOrLoad = /\b\d+(\.\d+)?\s*(?:kg|kilo|kilos|load|loads)\b/.test(normalized);

  // Check for explicit laundry service tier mentions
  const hasServiceType =
    /\b(wash\s*(?:and|&)\s*dry|wash[,\s]+dry[,\s]+(?:and\s*)?fold|wash\s*only|dry\s*only|self[- ]?service|drop[- ]?off)\b/.test(
      normalized,
    );

  // Check for explicit customer name syntax (e.g. "for Andrea B.", "customer: John", etc.)
  const hasNamedPerson = /\b(?:for|customer|guest|named)\s+[a-z]{2,}/i.test(normalized);

  // If the user already supplied specific parameters, it is NOT a bare intent!
  // For example: "Create a booking for Andrea B. (09091098824), drop off, wash and dry, no adds-on"
  if (hasPhone || hasWeightOrLoad || hasServiceType || hasNamedPerson) {
    return false;
  }

  // Check if text strictly matches or starts with one of the bare booking triggers
  const matchesBarePhrase = BARE_BOOKING_PHRASES.some((phrase) => {
    if (normalized === phrase) return true;
    if (normalized.startsWith(phrase) && normalized.length <= phrase.length + 15) return true;
    return false;
  });

  return matchesBarePhrase;
}
