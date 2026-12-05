// All money in this app is stored as integer cents (e.g. 350 means $3.50).
// This file is the ONLY place that converts between cents and text.

// Change this to switch the currency symbol everywhere in the app.
export const CURRENCY_SYMBOL = '$';

// 350 -> "3.50" (no symbol; used to pre-fill a price input box)
export function centsToPlain(cents) {
  return (cents / 100).toFixed(2);
}

// 350 -> "$3.50"
export function formatCents(cents) {
  return `${CURRENCY_SYMBOL}${centsToPlain(cents)}`;
}

// "3.50" -> 350, "4" -> 400, "0.5" -> 50
// Returns null if the text is not a valid amount (e.g. "abc", "-1", "1.234").
// Splitting the string avoids floating-point surprises like 1.15 * 100 = 114.99999.
export function parseToCents(text) {
  const trimmed = String(text).trim();
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) return null;

  const [whole, fraction = ''] = trimmed.split('.');
  return Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
}
