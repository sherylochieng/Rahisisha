// =============================================================================
// FILE: apps/web/src/lib/shopContacts.js   (Week 30 Day 3, shop profile)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/lib/shopContacts.md               its guide
//   apps/web/src/components/shop/ShopContactCard.js     draws the "Contact the shop" card
//   apps/web/src/lib/paidOrders.js                      keeps the contacts with a paid order (cleanContacts)
//   apps/web/src/lib/myOrders.js                        passes them to the order card
//   apps/api/src/services/shopProfile.service.js        readContacts: where the data comes from (paid orders only)
//   apps/web/tests/shopContacts.test.mjs                tests this file
//
// WHY THIS FILE EXISTS: cleans and formats the shop's contacts for a customer who has paid: a WhatsApp link, a call link and the delivery note.
// WHY IMPORTANT: the numbers come from the network and from the browser's memory; this makes them safe to show and to link.
// DANGER: a link built from unchecked text could open the wrong app or a different website.
// WHAT IT SOLVES: Real life: the card the shopkeeper hands you after you pay: "WhatsApp or call us, we deliver in 1-2 days".
// SYSTEM DESIGN: lib layer, pure. API answer -> cleanContacts -> ShopContactCard. Only digits go into links.
// SYSTEM DESIGN PRINCIPLE: never trust input (validate at the edge), functional core.
// RULES: numbers must be 254 followed by 9 digits; text is trimmed and cut; empty boxes disappear.
// HOW TO USE: const c = cleanContacts(answer.shopContacts); whatsappHref(c.whatsappNumber, 'Hello')
// REUSE IN FUTURE PROJECTS: a salon app's "call the salon" card after booking; a farm app's "contact the farmer" after purchase.
// WHEN SOMETHING GOES WRONG: button missing -> the number is not in 254 form; link opens the wrong chat -> check the digits.
// =============================================================================

// A Kenyan number as the API stores it: 254 then 9 digits.
const MSISDN = /^254\d{9}$/;

// cut(value, max): trimmed text of at most `max` letters, or ''.
function cut(value, max) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

// cleanContacts(raw) -> { whatsappNumber, callNumber, deliveryNote, hours, area } or null.
// Only boxes with something in them are kept; no box at all gives null (so nothing is drawn).
// Example: { whatsappNumber: '254711000001', callNumber: 'abc' } -> { whatsappNumber: '254711000001' }.
export function cleanContacts(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const out = {};
  if (typeof raw.whatsappNumber === 'string' && MSISDN.test(raw.whatsappNumber)) out.whatsappNumber = raw.whatsappNumber;
  if (typeof raw.callNumber === 'string' && MSISDN.test(raw.callNumber)) out.callNumber = raw.callNumber;
  const note = cut(raw.deliveryNote, 300);
  if (note) out.deliveryNote = note;
  const hours = cut(raw.hours, 120);
  if (hours) out.hours = hours;
  const area = cut(raw.area, 300);
  if (area) out.area = area;
  return Object.keys(out).length > 0 ? out : null;
}

// prettyNumber('254711000001') -> '0711 000 001', for reading on the screen.
export function prettyNumber(msisdn) {
  if (!MSISDN.test(msisdn || '')) return '';
  const local = `0${msisdn.slice(3)}`;
  return `${local.slice(0, 4)} ${local.slice(4, 7)} ${local.slice(7)}`;
}

// whatsappHref('254711000001', 'Hello') -> 'https://wa.me/254711000001?text=Hello'. Empty for a bad number.
export function whatsappHref(msisdn, message = '') {
  if (!MSISDN.test(msisdn || '')) return '';
  const text = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${msisdn}${text}`;
}

// telHref('254722000002') -> 'tel:+254722000002'. Empty for a bad number.
export function telHref(msisdn) {
  return MSISDN.test(msisdn || '') ? `tel:+${msisdn}` : '';
}

// (About and Contact page) contactActions(contacts, shopName) -> what the two buttons do.
//   { whatsapp: { href } | null, call: { href, number } | null }
// WhatsApp opens a chat with a hello line; "Show contact" reveals the call number as a tap-to-call link.
// Real life: the two buttons on the shop's counter card. A missing number means that button is simply not there.
export function contactActions(contacts, shopName = 'your shop') {
  const wa = contacts ? whatsappHref(contacts.whatsappNumber, `Hello ${shopName}, I found your shop on Rahisisha Biashara.`) : '';
  // (at least one number) "Show contact" uses the call number; when the shop only has a WhatsApp number it shows that one.
  const callNumber = contacts ? (telHref(contacts.callNumber) ? contacts.callNumber : contacts.whatsappNumber) : '';
  const tel = telHref(callNumber);
  return {
    whatsapp: wa ? { href: wa, number: prettyNumber(contacts.whatsappNumber) } : null,
    call: tel ? { href: tel, number: prettyNumber(callNumber) } : null,
  };
}

// (at least one number) tapMessage(kind, contacts) -> the short line shown when a button has nothing to open.
//   kind = 'call' (Show contact) or 'whatsapp'. contacts = shop.contacts (null when the owner keeps numbers for paying customers).
// Real life: the shop's counter card has a note: "No WhatsApp here" or "Ask at the till after you pay".
export function tapMessage(kind, contacts) {
  if (!contacts) return 'This shop shares its numbers on your receipt after you pay.';
  return kind === 'whatsapp'
    ? 'This shop has not added a WhatsApp number yet.'
    : 'This shop has not added a phone number yet.';
}
