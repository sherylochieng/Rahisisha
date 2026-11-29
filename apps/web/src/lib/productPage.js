// ═══════════════════════════════════════════════════════════
// FILE: apps/web/src/lib/productPage.js
// ═══════════════════════════════════════════════════════════
//
// WHY THIS FILE EXISTS
//   All the DECISIONS of the public product page in plain functions: which
//   photos to show, what the size choices are, whether the shopper may buy
//   yet, what the stock note says, and what to put in the basket. The page
//   and its two components (ProductGallery, ProductBuyBox) only draw and call
//   these.
//
// WHY IMPORTANT
//   The page is where the shopper decides to pay. A wrong "you can buy"
//   (a sold-out size, or no size picked) costs a sale or an angry customer.
//   Rules kept in pure functions can be tested in milliseconds, with no
//   browser.
//
// DANGER
//   1. The numbers here are for SHOWING. Stock words come from the server
//      (in_stock, low, sold_out); the real stock check happens at checkout.
//      Never treat "canBuy" as a promise that stock exists.
//   2. Never invent a price. The page shows the product's price only; the
//      server re-reads the real price at checkout. (A different price for one
//      size is part of the safe-stock feature, not this file.)
//      (Batch 2, Week 30 Day 3) That feature has arrived: the page now shows the
//      chosen size's own price (priceFor, displayPrice below). They must follow the
//      same rule as the server's priceForLine.
//   3. Never trust a photo index from outside: always clampIndex it.
//
// WHAT IT SOLVES
//   galleryUrls(product)         -> the photo addresses to show (max 3)
//   clampIndex(i, count)         -> a safe photo number, never out of range
//   sizeLabel(variant)           -> "M" or "M Floral"
//   sizeChoices(options)         -> the chips: [{ id, label, soldOut, left }]
//   findChoice(choices, id)      -> the chosen chip or null
//   buyState(product, choices, chosenId) -> { ok, reason }
//   stockNote(product, choice)   -> { text, tone } or null
//   basketProduct(product, choice) -> what addItem() wants
//   heading(options)             -> "Size" / "Size, Pattern" for the chips' title
//   cardAction(product)          -> 'add' | 'choose_size' | 'sold_out' (the button on a shop card)
//
// SYSTEM DESIGN PRINCIPLE
//   Functional core, imperative shell: this file is the pure core (no React,
//   no browser, no network); the components are the thin shell that holds the
//   clicks and the picture.
//
// RULES
//   1. Pure functions only: same input, same output, no side effects.
//   2. At most 3 photos are ever shown (the same limit as the owner screen).
//   3. A product with sizes cannot be bought until one available size is chosen.
//   4. A sold-out product, or a sold-out size, can never be bought.
//
// PRACTICAL EXAMPLE
//   const choices = sizeChoices(product.options);
//   buyState(product, choices, null)   -> { ok: false, reason: 'pick_size' }
//   buyState(product, choices, 'v-M')  -> { ok: true,  reason: null }
//
// DECISIONS
//   - No size is pre-selected. A shopper who must choose should choose; a
//     pre-selected "S" gets bought by mistake.
//   - Sold-out sizes stay in the list (struck through, not selectable) in the
//     owner's order, so the shopper sees the full range and S, M, L stay in
//     order. (The shop window moves them to the end; there the list is cut
//     short, so order matters less.)
//   - Imports end in .js so plain `node --test` can load this file.
//
// WHERE USED
//   components/shop/ProductGallery.js, components/shop/ProductBuyBox.js and
//   app/shop/[slug]/p/[id]/page.js. Tested in tests/productPage.test.mjs.
//
// TRADEOFFS
//   + Everything decided in one tested place.
//   - The component still has to remember WHICH size is chosen (that is state,
//     not a rule).
//
// HOW TO USE
//   import { sizeChoices, buyState } from '../../lib/productPage';
//
// ═══════════════════════════════════════════════════════════
// PIECE BY PIECE (real life: the assistant at the counter)
// ═══════════════════════════════════════════════════════════
//   galleryUrls   = laying out the photos on the counter, front photo first,
//                   never more than three.
//   clampIndex    = "photo 7 of 3? no: the last one". Keeps the picture flip
//                   inside the real photos.
//   sizeLabel     = the tag on the rail: "M" or "M Floral".
//   sizeChoices   = the rail of tags; a tag with a line through it is sold out.
//   cardAction    = the sign on the shelf: "take one" (add), "ask me about
//                   sizes" (choose size) or "sold out".
//   buyState      = the assistant saying "which size?" or "sorry, none left".
//   stockNote     = "only 2 left" said softly while you decide.
//   basketProduct = writing the order slip line: dress, M, KES 2,500.
// ═══════════════════════════════════════════════════════════

import { stockText } from './stockText.js';

// The most photos a product can have (matches the API and the owner screen).
export const MAX_GALLERY = 3;

// 1. THE PHOTOS ---------------------------------------------------------------

// The photo addresses to show, front first. The API already sends them in order
// and at most 3; we slice again so the page can never show a 4th.
export function galleryUrls(product) {
  const photos = Array.isArray(product?.photos) ? product.photos : [];
  return photos
    .map((p) => (p && typeof p.url === 'string' ? p.url : null))
    .filter(Boolean)
    .slice(0, MAX_GALLERY);
}

// A photo number that is always inside the list. NaN, negative or too big all
// become a real number (0 when there are no photos at all).
export function clampIndex(index, count) {
  if (!Number.isInteger(count) || count <= 0) return 0;
  if (!Number.isInteger(index)) return 0;
  return Math.min(Math.max(index, 0), count - 1);
}

// 2. THE SIZES ----------------------------------------------------------------

// What one size is called: its first value, plus the second when there is one.
export function sizeLabel(variant) {
  return [variant?.option1_value, variant?.option2_value].filter(Boolean).join(' ');
}

// The title above the chips: "Size", or "Size, Pattern" when there are two options.
export function heading(options) {
  return [options?.option1_name, options?.option2_name].filter(Boolean).join(', ');
}

// The chips. A size with no name is skipped (nothing to show the shopper).
export function sizeChoices(options) {
  const variants = Array.isArray(options?.variants) ? options.variants : [];
  return variants
    .map((v) => ({
      id: v.id,
      label: sizeLabel(v),
      soldOut: v.stock_label === 'sold_out',
      // The count is only sent for the "low" label; anything else is null.
      left: v.stock_label === 'low' && Number.isInteger(v.left) ? v.left : null,
      // (Batch 2, Week 30 Day 3) The size's OWN price in whole cents, or null when the owner
      // left it empty ("same as the product"). Same rule as the server (orderLines.priceForLine).
      priceCents: Number.isInteger(v.price_cents) ? v.price_cents : null,
    }))
    .filter((c) => c.label !== '');
}

// The chosen chip, or null when nothing (or something unknown) is chosen.
export function findChoice(choices, id) {
  return choices.find((c) => c.id === id) ?? null;
}

// 2a. WHAT PRICE DOES THE SHOPPER SEE? (Batch 2, Week 30 Day 3) ----------------

// The price of the chosen size: its own price if the owner set one, otherwise the
// product's. This is the SAME rule the server uses to charge (utils/orderLines.js
// priceForLine). If you change one, change the other, or the page and the M-Pesa
// prompt will ask for different amounts.
// REAL LIFE: dress KES 2,500, size L set to KES 2,800: choosing L shows 2,800.
export function priceFor(product, choice) {
  return choice && Number.isInteger(choice.priceCents) ? choice.priceCents : product.price_cents;
}

// What the big price should say before a size is chosen.
//   { cents, from: false }  every size costs the same (or there are no sizes)
//   { cents, from: true }   sizes cost different amounts: show "From <cheapest>"
// With a size chosen it is just that size's price.
// REAL LIFE: the shop card says "From KES 2,500" when L is dearer, so nobody is surprised.
export function displayPrice(product, choice) {
  if (choice) return { cents: priceFor(product, choice), from: false };
  const prices = sizeChoices(product?.options).map((c) => priceFor(product, c));
  if (prices.length === 0) return { cents: product.price_cents, from: false };
  const lowest = Math.min(...prices);
  return { cents: lowest, from: prices.some((p) => p !== lowest) };
}

// 2b. WHICH BUTTON DOES THE SHOP CARD GET? ------------------------------------

// The card button is decided by what the owner entered, nothing else:
//   - 'sold_out'     : nothing can be bought (the product word is sold_out)
//   - 'choose_size'  : the product has named sizes, so one step more is needed
//                      (a button on the card cannot ask "which size?")
//   - 'add'          : no sizes, so one tap puts it in the basket
// The owner does not set this: leaving the sizes empty IS the choice for a one-tap Add.
export function cardAction(product) {
  if (product?.stock_label === 'sold_out') return 'sold_out';
  return sizeChoices(product?.options).length > 0 ? 'choose_size' : 'add';
}

// 3. MAY THE SHOPPER BUY? -----------------------------------------------------

// reason is one of: null (go ahead), 'sold_out', 'pick_size'.
export function buyState(product, choices, chosenId) {
  // A product whose every size is gone (or that has no stock) cannot be bought.
  if (product.stock_label === 'sold_out') return { ok: false, reason: 'sold_out' };
  // A product that comes in sizes needs a size first.
  if (choices.length > 0) {
    const chosen = findChoice(choices, chosenId);
    if (!chosen) return { ok: false, reason: 'pick_size' };
    // Sold-out sizes cannot be chosen in the screen, but never trust the screen.
    if (chosen.soldOut) return { ok: false, reason: 'sold_out' };
  }
  return { ok: true, reason: null };
}

// The sentence shown under the button for a refused state.
export function reasonText(reason) {
  if (reason === 'pick_size') return 'Choose a size first.';
  if (reason === 'sold_out') return 'Sorry, this is sold out.';
  return '';
}

// 4. THE STOCK NOTE -----------------------------------------------------------

// "Only 2 left" for a low size, or for a low product with no sizes. null when
// there is nothing to say (plenty in stock) or the item is sold out (the button
// already says so).
export function stockNote(product, choice) {
  if (choice) {
    if (choice.soldOut) return null;
    return choice.left ? stockText('low', choice.left) : null;
  }
  // No size chosen yet: for an unsized product the product word is the truth.
  if (product.stock_label === 'low') return stockText('low', null);
  return null;
}

// 5. WHAT GOES IN THE BASKET --------------------------------------------------

// The product as addItem() wants it. The cover photo is the first photo, so the
// basket shows the same picture the card did.
export function basketProduct(product, choice) {
  const urls = galleryUrls(product);
  return {
    id: product.id,
    name: product.name,
    // (Batch 2) The chosen size's price, so the basket and checkout show what will be charged.
    price_cents: priceFor(product, choice),
    image_url: urls[0] ?? null,
    variantId: choice ? choice.id : null,
    variantLabel: choice ? choice.label : '',
  };
}
