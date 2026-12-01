// =============================================================================
// FILE: apps/api/src/utils/deliveryRules.js   (Week 30 Day 3, order delivery steps)
// =============================================================================
//
// RELATED FILES
//   apps/api/docs/src/utils/deliveryRules.md   its guide
//   apps/api/tests/deliveryRules.test.js   tests every rule below
//   apps/api/src/controllers/orderDelivery.controller.js   owner: uses parseDeliveryFee and OPEN_FOR_DELIVERY
//   apps/api/src/controllers/orderTracking.controller.js   shopper: uses cleanDeliveryPhone, OPEN_FOR_DELIVERY and parseOrderIds
//   apps/api/src/services/daraja.service.js   normalizePhone, the one Kenyan-number check this file reuses
//
// WHY THIS FILE EXISTS: the rules for a delivery fee, a delivery number and a list of order ids are used by two controllers (owner and shopper). They live here once so the two sides can never disagree.
// WHY IMPORTANT: if the owner side accepted a fee the shopper side rejected (or the reverse), orders would be stuck in a state nobody can read. One file, one answer.
// DANGER: a wrong rule here changes money and phone numbers on every shop. Never loosen MAX_DELIVERY_FEE_CENTS or the 20 id limit without a reason; the database CHECK in migration 040 is the last line of defence and must match.
// WHAT IT SOLVES: Real life: the shop's rule book on the wall: "delivery fee is a whole number of shillings, never negative", and "give a Kenyan mobile number".
// SYSTEM DESIGN: util layer, pure functions, no database and no Express. Controller -> deliveryRules -> plain answer. Depends on nothing except normalizePhone. Many controllers and tests depend on it, so a changed return shape ripples to them.
// SYSTEM DESIGN PRINCIPLE: single source of truth (DRY) and functional core: decisions are pure and easy to test; controllers only do the input and output.
// RULES: 1. A fee is a whole number of cents, 0 to 5,000,000, or null to clear it. 2. A delivery number must be a Kenyan mobile (07 or 01 style) and is stored as 2547XXXXXXXX; an empty value clears it. 3. A lookup takes at most 20 order ids and ignores anything that is not a UUID. 4. Fees and numbers can be changed only while an order is paid, packed or sent.
// HOW TO USE: const fee = parseDeliveryFee(req.body.deliveryFeeCents); if (!fee.ok) return 400; save fee.value. const ph = cleanDeliveryPhone(req.body.phone); if (!ph.ok) return 400; save ph.value (text or null).
// REUSE IN FUTURE PROJECTS: a salon booking app (a tip or a travel fee on a booking), a farm produce marketplace (a transport fee on a delivery). Copy the file, rename the constants, keep the shape { ok, value } / { ok:false, message }, and run the unit test first.
// WHEN SOMETHING GOES WRONG: a valid-looking number is refused -> normalizePhone only accepts Kenyan mobiles, check the digits. A fee of 200 saved as KES 2 -> the caller sent shillings, this file expects CENTS (200 shillings = 20000).
// =============================================================================

// normalizePhone: the project's one Kenyan-number check (daraja.service.js). It throws when the number is not valid.
import { normalizePhone } from '../services/daraja.service.js';

// The biggest delivery fee we accept: KES 50,000 written in cents. Matches the CHECK in migration 040.
export const MAX_DELIVERY_FEE_CENTS = 5_000_000;

// The statuses where a fee or a delivery number still makes sense. 'created' is unpaid, 'delivered' and 'cancelled' are finished.
// Real life: you do not quote a delivery fee on an order that was never paid or that already arrived.
export const OPEN_FOR_DELIVERY = ['paid', 'packed', 'sent'];

// How many order ids one lookup may carry. Real life: a shopper's phone remembers about 30 orders; 20 per call is plenty and keeps one request cheap.
export const MAX_LOOKUP_IDS = 20;

// A UUID looks like 8-4-4-4-12 letters and digits. The order id is one, so anything else is not an order.
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// isUuid(value) -> true when the value is a text that looks like a UUID.
export const isUuid = (value) => typeof value === 'string' && UUID_RE.test(value);

// parseDeliveryFee(value) -> { ok:true, value:number|null } or { ok:false, message }.
// null means "remove the fee". Anything that is not a whole number of cents in range is refused.
// Example: parseDeliveryFee(20000) -> { ok:true, value:20000 }; parseDeliveryFee(-5) -> { ok:false, message }.
export function parseDeliveryFee(value) {
  // null is allowed on purpose: the owner can clear a fee they entered by mistake.
  if (value === null) return { ok: true, value: null };
  // Number.isInteger rejects text like "200", decimals like 20.5 and NaN.
  if (!Number.isInteger(value)) {
    return { ok: false, message: 'Enter the delivery fee as a whole number' };
  }
  // A negative or a silly big fee is almost always a typing mistake.
  if (value < 0 || value > MAX_DELIVERY_FEE_CENTS) {
    return { ok: false, message: 'Enter a delivery fee between 0 and 50,000 shillings' };
  }
  return { ok: true, value };
}

// cleanDeliveryPhone(input) -> { ok:true, value:'2547XXXXXXXX'|null } or { ok:false, message }.
// Empty text or null means "remove my number". The wrong input is never copied into the message (it is someone's number).
// Example: cleanDeliveryPhone('0712 345 678') -> { ok:true, value:'254712345678' }.
export function cleanDeliveryPhone(input) {
  // Not text at all (a number, an object) is not a phone number.
  if (input !== null && input !== undefined && typeof input !== 'string') {
    return { ok: false, message: 'Enter a Kenyan mobile number, like 0712 345 678' };
  }
  // Empty means clear.
  if (input === null || input === undefined || input.trim() === '') return { ok: true, value: null };
  try {
    // normalizePhone turns 0712..., 712... and +254712... into 254712...
    return { ok: true, value: normalizePhone(input) };
  } catch {
    // It throws for anything that is not a Kenyan mobile. We turn that into one friendly message.
    return { ok: false, message: 'Enter a Kenyan mobile number, like 0712 345 678' };
  }
}

// parseOrderIds(input) -> { ok:true, ids:[...] } or { ok:false, message }.
// Keeps only real UUIDs, removes duplicates, and refuses a list longer than MAX_LOOKUP_IDS.
// Example: parseOrderIds(['<uuid>', 'hello', '<uuid>']) -> { ok:true, ids:['<uuid>'] }.
export function parseOrderIds(input) {
  if (!Array.isArray(input)) return { ok: false, message: 'Send a list of order ids' };
  // Too many ids in one call: refuse before touching the database.
  if (input.length > MAX_LOOKUP_IDS) {
    return { ok: false, message: `Send at most ${MAX_LOOKUP_IDS} order ids at a time` };
  }
  // Set removes duplicates; the filter drops anything that is not a UUID so the database never sees junk.
  const ids = [...new Set(input.filter(isUuid).map((id) => id.toLowerCase()))];
  return { ok: true, ids };
}
