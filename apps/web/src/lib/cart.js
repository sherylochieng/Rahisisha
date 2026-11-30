// ═══════════════════════════════════════════════════════════
// FILE: apps/web/src/lib/cart.js
// ═══════════════════════════════════════════════════════════
//
// WHY THIS FILE EXISTS
//   Holds ALL the rules of the customer's basket in one place: add a product,
//   change a quantity, remove a line, count items, add up the total, and
//   remember the basket (and the customer's name and phone) on their phone.
//   The screens (shop page, basket bar, checkout page) only call these small
//   functions. They never touch the browser's storage themselves.
//
// WHY IMPORTANT
//   The basket is what the customer is about to PAY for. If its rules are
//   scattered over five screens, one screen will add wrongly and the customer
//   will see a total that differs from the real one. One file, one truth.
//
// DANGER
//   1. The prices stored here are only for SHOWING the customer. The server
//      NEVER trusts them: checkout reads the real price from the database
//      (checkout.controller.js, test 1). Do not "improve" this by sending
//      these prices as the truth.
//   2. Browser storage can be full, blocked (private mode) or empty. Every
//      read and write is wrapped in try/catch so the shop never crashes.
//   3. Never store anything secret here. A name and a phone number only.
//
// WHAT IT SOLVES
//   - The basket survives a page refresh and a closed tab (the customer's
//     data bundle ran out and they come back later).
//   - Each shop has its OWN basket (a customer shopping at two shops does not
//     mix them).
//   - Next time, the name and phone are already filled in (impatient customer).
//
// SYSTEM DESIGN PRINCIPLE
//   Separation of concerns + pure functions. The basket functions take a list
//   and return a NEW list (they never change the old one). That makes them
//   easy to test and impossible to corrupt by accident. Only loadCart/saveCart
//   touch the browser's storage.
//
// RULES
//   1. Quantity per line is 1..MAX_QUANTITY (50), lines are at most MAX_LINES
//      (30). These are the SAME limits the server enforces on checkout.
//   2. A product appears once in the basket. Adding it again raises the
//      quantity.
//   3. Storage keys carry the shop's address word, so shops never mix.
//   4. Only call loadCart/saveCart/loadCustomer/saveCustomer from the browser
//      (inside useEffect or an event). They are safe on the server too: they
//      just return empty.
//
// PRACTICAL EXAMPLE
//   let basket = [];
//   basket = addItem(basket, { id: 'p1', name: 'Soda', price_cents: 8000, image_url: null });
//   basket = addItem(basket, { id: 'p1', name: 'Soda', price_cents: 8000, image_url: null });
//   cartCount(basket)       -> 2
//   cartTotalCents(basket)  -> 16000   (KES 160)
//
// DECISIONS
//   - localStorage (not cookies): the basket never needs to travel to the
//     server until checkout, and cookies would be sent with every request.
//   - We store only what is needed to SHOW the basket (name, price, photo
//     link, quantity), so the basket works even before the next page loads.
//   - The customer's phone is stored as typed. It is checked again by the
//     server at checkout.
//
// WHERE USED
//   Shop page "Add" buttons, the basket bar, the checkout page, the success
//   page (which clears the basket after payment).
//
// TRADEOFFS
//   + Works offline-ish, no account, no server cost.
//   - The basket lives on ONE phone only. A customer who starts on a phone and
//     continues on a laptop starts again. Acceptable for a Kenyan shop link
//     opened from WhatsApp.
//   - A price changed by the owner after the customer added the product is
//     fixed at checkout (the server's price wins and the receipt shows it).
//
// HOW TO USE
//   import { loadCart, saveCart, addItem, cartCount } from '../lib/cart';
//
// ADDED IN FEATURE 3b (the product page): SIZE-AWARE LINES
//   A basket line is now one product IN ONE SIZE. "Ankara dress, M" and
//   "Ankara dress, L" are two lines, each with its own quantity. The line's
//   identity is lineKey(productId, variantId): the product id alone when the
//   product has no size (so every old basket keeps working), or
//   "productId:variantId" when a size was chosen.
//   - The size functions take an OPTIONAL last argument (variantId, default
//     null), so every existing call keeps its old meaning.
//   - The line remembers variantId and variantLabel ("M") only to SHOW them
//     and, later, to send them. Until the safe-stock feature, checkout still
//     sends only productId + quantity (toCheckoutItems adds the sizes of one
//     product together into one line, because the checkout address takes one
//     line per product).
//     (Batch 2, Week 30 Day 3) That "until" has arrived: checkout now sends the
//     size of every line (variantId), so the server can hold, price and sell
//     each size on its own. See toCheckoutItems below.
//   - Real life: the assistant writes "dress, M" and "dress, L" on two lines
//     of the order slip, not one line "2 dresses".
//
// ═══════════════════════════════════════════════════════════
// PIECE BY PIECE — real life: the customer's basket at the market
// ═══════════════════════════════════════════════════════════
//   MAX_QUANTITY / MAX_LINES = the basket can only hold so much. Real life:
//                              the vendor says "50 sodas is the most I'll
//                              pack in one go".
//   cartKey(slug)            = the label on the basket: "Mama Njeri's basket".
//                              Each kiosk has its own label.
//   loadCart / saveCart      = taking the basket out of your bag / putting it
//                              back in. Wrapped in try/catch: if the bag has a
//                              hole (storage blocked) you just start with an
//                              empty basket.
//   addItem                  = putting a product in. Already there? Add one
//                              more to it, like stacking another soda.
//   setQuantity              = "make that 3 sodas". 0 or less takes it out.
//   removeItem               = taking it out of the basket.
//   cartCount                = how many things in total (the little number on
//                              the basket bar).
//   cartTotalCents           = adding up the prices, like the vendor with her
//                              calculator. In CENTS: 8000 = KES 80.
//   clearCart                = emptying the basket after you have paid.
//   loadCustomer/saveCustomer= the vendor remembering "Amina, 07..." so you do
//                              not repeat yourself next time.

// The same limits the server enforces (checkout.controller.js: quantity 1..50, lines 1..30).
export const MAX_QUANTITY = 50;
export const MAX_LINES = 30;

// The label under which ONE shop's basket is kept on this phone.
// "rahisisha-cart:mama-mboga" and "rahisisha-cart:skirt-shirt" never mix.
const cartKey = (slug) => `rahisisha-cart:${slug}`;

// The label for the remembered name and phone (one for all shops: it is the same person).
const CUSTOMER_KEY = 'rahisisha-customer';

// Is browser storage available? On the server (while Next.js builds the page)
// there is no "window", so we say no and everything returns empty.
function storage() {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    // Some browsers throw just for LOOKING at storage (blocked cookies).
    return null;
  }
}

// ── SAVING AND LOADING ───────────────────────────────────────────────────────

// (Week 30 Day 3, baskets) The browser only tells OTHER tabs when storage changes (the "storage" event). The header
// bag in THIS tab needs telling too, so saveCart and clearCart send our own small signal.
// Real life: you tap Add on a dress; the orange number on the bag in the header goes up at once.
export const BASKETS_CHANGED_EVENT = 'rahisisha:baskets-changed';

export function announceBasketsChanged() {
  try {
    if (typeof window !== 'undefined') window.dispatchEvent(new Event(BASKETS_CHANGED_EVENT));
  } catch {
    // An old browser without Event: the bag simply updates on the next page load.
  }
}

// Take this shop's basket out of the phone's memory. Always returns a list,
// even when nothing is saved or the saved text is damaged.
export function loadCart(slug) {
  const s = storage();
  if (!s) return [];
  try {
    return parseCart(s.getItem(cartKey(slug)));
  } catch {
    return [];
  }
}

// (Week 30 Day 3, baskets) parseCart(raw) -> the clean lines of ONE saved basket.
// What: the "keep only well-formed lines" rule that used to live inside loadCart, moved out so the all-baskets
//   screen (lib/baskets.js) reads every shop's basket with the SAME rule (DRY). loadCart behaves exactly as before.
// raw = the text saved on the phone, or null. Returns [] for nothing or for anything broken. Never throws.
export function parseCart(raw) {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    // Keep only well-formed lines; throw away anything odd (an old format,
    // or someone playing with the storage). Never trust what we read back.
    return Array.isArray(parsed)
      ? parsed
          .filter((l) => l && typeof l.productId === 'string' && Number.isInteger(l.quantity))
          .map((l) => ({
            productId: l.productId,
            name: String(l.name || ''),
            priceCents: Number.isInteger(l.priceCents) ? l.priceCents : 0,
            imageUrl: typeof l.imageUrl === 'string' ? l.imageUrl : null,
            // (Feature 3b) The chosen size, if any. An old saved line has none: null / ''.
            variantId: typeof l.variantId === 'string' ? l.variantId : null,
            variantLabel: typeof l.variantLabel === 'string' ? l.variantLabel.slice(0, 60) : '',
            quantity: Math.min(MAX_QUANTITY, Math.max(1, l.quantity)),
          }))
          .slice(0, MAX_LINES)
      : [];
  } catch {
    return [];
  }
}

// Put this shop's basket back into the phone's memory.
export function saveCart(slug, items) {
  const s = storage();
  if (!s) return;
  try {
    s.setItem(cartKey(slug), JSON.stringify(items));
    // (Week 30 Day 3, baskets) tell the header bag and the baskets page in THIS tab that a basket changed.
    announceBasketsChanged();
  } catch {
    // Storage full or blocked: the basket still works on this screen, it just
    // will not survive a refresh. Not worth crashing the shop for.
  }
}

// Empty this shop's basket (after a successful payment).
export function clearCart(slug) {
  const s = storage();
  if (!s) return;
  try {
    s.removeItem(cartKey(slug));
    announceBasketsChanged(); // (Week 30 Day 3, baskets) same reason as in saveCart
  } catch {
    // Nothing to do: if we cannot clear it, the next load starts from what it was.
  }
}

// ── THE BASKET RULES (pure: they return a NEW list, never change the old) ────

// (Feature 3b) The identity of a basket line: the product, plus the size when there is one.
// No size  -> just the product id (so every basket saved before sizes still matches).
// A size   -> "productId:variantId". Real life: the label on a line of the order slip,
// "dress" for an unsized item or "dress, M" for the medium.
export function lineKey(productId, variantId = null) {
  return variantId ? `${productId}:${variantId}` : productId;
}

// The key of an existing basket line (it stores productId and variantId separately).
const keyOfLine = (l) => lineKey(l.productId, l.variantId ?? null);

// (Feature 3b) Is this exact product-in-this-size already in the basket?
export function hasLine(items, productId, variantId = null) {
  const key = lineKey(productId, variantId);
  return items.some((l) => keyOfLine(l) === key);
}

// Put one product in. `product` is a product as the shop page has it
// ({ id, name, price_cents, image_url }), plus, when the shopper chose a size,
// { variantId, variantLabel } (Feature 3b).
export function addItem(items, product) {
  const key = lineKey(product.id, product.variantId ?? null);
  // Is it already in the basket (in this size)?
  const existing = items.find((l) => keyOfLine(l) === key);
  if (existing) {
    // Yes: one more (but never past the limit).
    return items.map((l) =>
      keyOfLine(l) === key
        ? { ...l, quantity: Math.min(MAX_QUANTITY, l.quantity + 1) }
        : l,
    );
  }
  // The basket is full of different things: do not add a 31st line.
  if (items.length >= MAX_LINES) return items;
  // New product: a new line of 1.
  return [
    ...items,
    {
      productId: product.id,
      name: product.name,
      priceCents: product.price_cents,
      imageUrl: product.image_url || null,
      variantId: product.variantId ?? null,
      variantLabel: product.variantLabel ?? '',
      quantity: 1,
    },
  ];
}

// "Make that N". N of 0 or less takes the line out. N above the limit stops at the limit.
// (Feature 3b) The optional last argument names the size; leave it out for an unsized product.
export function setQuantity(items, productId, quantity, variantId = null) {
  if (!Number.isFinite(quantity) || quantity <= 0) return removeItem(items, productId, variantId);
  const q = Math.min(MAX_QUANTITY, Math.floor(quantity));
  const key = lineKey(productId, variantId);
  return items.map((l) => (keyOfLine(l) === key ? { ...l, quantity: q } : l));
}

// Take one product out of the basket completely.
// (Feature 3b) Optional size, as above: removing "dress, M" leaves "dress, L" in the basket.
export function removeItem(items, productId, variantId = null) {
  const key = lineKey(productId, variantId);
  return items.filter((l) => keyOfLine(l) !== key);
}

// How many things in total (2 sodas + 1 dress = 3). The number on the basket bar.
export function cartCount(items) {
  return items.reduce((sum, l) => sum + l.quantity, 0);
}

// The total in cents (8000 = KES 80). For SHOWING only: the server recalculates.
export function cartTotalCents(items) {
  return items.reduce((sum, l) => sum + l.priceCents * l.quantity, 0);
}

// How many of this product are in the basket right now (0 if none).
// The shop page uses it to show "1 in basket" on the card.
// (Feature 3b) Optional size: quantityOf(items, id, 'm-id') counts only the medium.
export function quantityOf(items, productId, variantId = null) {
  const key = lineKey(productId, variantId);
  const line = items.find((l) => keyOfLine(l) === key);
  return line ? line.quantity : 0;
}

// The shape the checkout API wants: only the product id and the quantity.
// Notice: NO price. The server reads prices from the database.
// (Feature 3b) The checkout address used to take ONE line per product, so the sizes of one
// product were added together here ("dress M x1" + "dress L x2" -> "dress x3").
//
// (Batch 2, Week 30 Day 3: SAFE STOCK) CHANGED ON PURPOSE. The server now knows about sizes
// (each size has its own stock and price, and the order records which size to pack), so every
// basket LINE is sent as it is: one entry per size, with its variantId. A line with no size
// (a product with no named sizes) simply has no variantId, exactly as before. Real life: the
// order slip says "dress M x1" and "dress L x2" on two lines, not "3 dresses".
// The quantity of one line is still capped at MAX_QUANTITY (50), the server's own limit.
// The server also adds repeats of the same size together, so this stays simple.
export function toCheckoutItems(items) {
  return items.map((l) => {
    const item = { productId: l.productId, quantity: Math.min(MAX_QUANTITY, l.quantity) };
    // Only a chosen size travels. No size = no key at all (the server then decides:
    // a product with named sizes asks the shopper to choose; any other needs none).
    if (l.variantId) item.variantId = l.variantId;
    return item;
  });
}

// ── REMEMBERING THE CUSTOMER ─────────────────────────────────────────────────

// Take the remembered name and phone out of the phone's memory.
export function loadCustomer() {
  const s = storage();
  if (!s) return { name: '', phone: '' };
  try {
    const parsed = JSON.parse(s.getItem(CUSTOMER_KEY) || '{}');
    return {
      name: typeof parsed.name === 'string' ? parsed.name.slice(0, 80) : '',
      phone: typeof parsed.phone === 'string' ? parsed.phone.slice(0, 20) : '',
    };
  } catch {
    return { name: '', phone: '' };
  }
}

// Remember the name and phone for next time.
export function saveCustomer(name, phone) {
  const s = storage();
  if (!s) return;
  try {
    s.setItem(CUSTOMER_KEY, JSON.stringify({ name, phone }));
  } catch {
    // Same as the basket: not worth crashing the shop for.
  }
}