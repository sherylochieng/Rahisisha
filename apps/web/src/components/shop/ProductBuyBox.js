// ═══════════════════════════════════════════════════════════
// FILE: apps/web/src/components/shop/ProductBuyBox.js
// ═══════════════════════════════════════════════════════════
'use client';
//
// WHY THIS FILE EXISTS
//   The "decide and buy" part of the product page: the size chips, the stock
//   note, and the two buttons, Buy now and Add to basket.
//
// WHY IMPORTANT
//   This is the moment the shopper turns into a buyer. It must be impossible
//   to buy the wrong thing (no size chosen, a sold-out size) and quick for an
//   impatient shopper: one tap to Buy now goes straight to checkout.
//
// DANGER
//   1. Buy now must SAVE the basket before leaving the page. If it only asked
//      React to update, the next page could open before the basket was
//      written and show an empty basket. We write it to storage ourselves.
//   2. Pressing Buy now twice must not add two of the item. If the exact
//      product-in-this-size is already in the basket, we just go to checkout.
//   3. The stock words are for SHOWING. The real stock check happens at
//      payment time on the server.
//
// WHAT IT SOLVES
//   Props: slug (the shop), product (the public product from the API).
//   - Sizes (if the product has any): chips, sold-out ones struck through and
//     disabled. No size is pre-selected.
//   - Add to basket: adds the chosen size, stays on the page, shows
//     "Added to basket ✓  In your basket: N. View basket".
//   - View basket: opens the basket panel (change quantities, remove, Checkout).
//   - Buy now: adds (once) and opens the checkout page straight away.
//   - On a phone the two buttons sit in a bar bolted to the bottom of the screen.
//   - A plain sentence when the shopper tries without choosing a size.
//
// SYSTEM DESIGN PRINCIPLE
//   Functional core, imperative shell. WHAT is allowed (buyState, stockNote,
//   basketProduct) lives in lib/productPage.js and is tested without a
//   browser. This file only holds the shopper's CHOICE and the clicks.
//   DRY: it reuses the basket rules (lib/cart.js) and the stock wording
//   (lib/stockText.js) instead of copying them.
//
// RULES
//   1. Always ask buyState before adding. Never add on a refused state.
//   2. Chips are real buttons in a radio-style group (role="radiogroup",
//      role="radio", aria-checked): a screen reader says "M, 2 of 3, checked".
//   3. A sold-out chip is disabled and carries the words "(Sold out)" for
//      screen readers (a line through text is invisible to them).
//   4. The message under the buttons is aria-live, so it is spoken when it
//      appears.
//   5. Must be inside <CartProvider slug="...">.
//
// PRACTICAL EXAMPLE
//   <CartProvider slug={slug}><ProductBuyBox slug={slug} product={product} /></CartProvider>
//
// DECISIONS
//   - The Add to basket button stays ENABLED when no size is chosen, and tells
//     the shopper why. A greyed-out button makes people wonder what is wrong.
//   - Buy now is the orange main button (impatient shopper); Add to basket is
//     the quieter outlined one.
//   - The buttons live in a bar fixed to the bottom on a phone (md and up it is
//     part of the page): the shopper never scrolls back up to buy. The page
//     therefore has NO BasketBar of its own (two bars would overlap); the basket
//     is reached through "View basket".
//   - Size-specific prices are NOT shown yet: checkout charges the product's
//     price, so the page must not promise a different one. They arrive with
//     the safe-stock feature.
//     (Batch 2, Week 30 Day 3) They have arrived: checkout now charges the size's
//     own price, so this page shows it: the big price follows the chosen size
//     ("From ..." before one is chosen when sizes differ), and the basket line
//     carries it (basketProduct).
//
// WHERE USED
//   app/shop/[slug]/p/[id]/page.js.
//
// TRADEOFFS
//   + One clear place for the buying decision. - Buy now writes to storage
//     directly (a small duplication of what the provider does) because
//     reliability matters more than elegance at this moment.
//
// HOW TO USE
//   Import in the product page, inside CartProvider.
//
// ═══════════════════════════════════════════════════════════
// PIECE BY PIECE (real life: the assistant at the counter)
// ═══════════════════════════════════════════════════════════
//   chosenId (state)  = which size tag the shopper has touched.
//   notice (state)    = the assistant's sentence ("Which size?").
//   choices           = the rail of size tags (from lib/productPage.js).
//   state = buyState  = the assistant checking: size chosen? any left?
//   addToBasket       = putting the item in the basket (one more if it is
//                       already there).
//   buyNow            = putting it in the basket AND walking to the till.
//   router.push       = walking to the till (the checkout page).
//   justAdded (state) = the assistant saying "added!" right after you put it in.
//   panelOpen (state) = whether the basket is lifted onto the counter to review.
// ═══════════════════════════════════════════════════════════
//
// UPDATE (Week 31 Day 4, Interest and visits)
//   Now uses useTrackEvent (apps/web/src/hooks/useTrackEvent.js) and kindForButton (apps/web/src/lib/trackEvent.js) to count a tap on Ask on WhatsApp or Call shop for this product. Guide: apps/web/docs/src/hooks/useTrackEvent.md. Nothing was removed.

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useCart } from './CartProvider';
import BasketPanel from './BasketPanel';
import StockBadge from '../shared/StockBadge';
import { formatKes } from '../../lib/format';
import ContactButtons from './ContactButtons';
import { useTrackEvent } from '../../hooks/useTrackEvent';   // (Week 31 Day 4, Interest and visits) counts taps on Ask on WhatsApp and Call shop
import { kindForButton } from '../../lib/trackEvent';
import { DEFAULT_BUYING, canOrder, contactButtons } from '../../lib/shopperBuying';
import { addItem, hasLine, quantityOf, saveCart } from '../../lib/cart';
import { minusAction, plusDisabled, productCountNote } from '../../lib/basketPanel';
import {
  basketProduct,
  buyState,
  findChoice,
  displayPrice,
  heading,
  priceFor,
  reasonText,
  sizeChoices,
  stockNote,
} from '../../lib/productPage';

// (Week 31 Day 3, How customers buy) buying = the shop's switches (see lib/shopperBuying.js). Default keeps older callers working: Order now only.
export default function ProductBuyBox({ slug, product, buying = DEFAULT_BUYING, shopName = '' }) {
  const router = useRouter();
  const { items, add, setQty, remove } = useCart();
  // (Week 31 Day 4) track('whatsapp_tap', product.id) when the shopper taps Ask on WhatsApp; kindForButton ignores any other button.
  const { track } = useTrackEvent(slug);

  // The shopper's choices: which size, and what to tell them.
  const [chosenId, setChosenId] = useState(null);
  const [notice, setNotice] = useState('');
  // (Feature 3b) "Added to basket" shows right after adding, until the shopper changes size.
  const [justAdded, setJustAdded] = useState(false);
  // (Feature 3b) The basket panel, opened by "View basket".
  const [panelOpen, setPanelOpen] = useState(false);

  // (Week 31 Day 3, How customers buy) which doors are open, and the page link typed into the WhatsApp message.
  // The link is read in the browser after the page loads, so the server and the browser draw the same first screen.
  const ordering = canOrder(buying);
  const [pageUrl, setPageUrl] = useState('');
  useEffect(() => { setPageUrl(window.location.href); }, []);
  const contacts = contactButtons(buying, { shopName, productName: product.name, url: pageUrl });

  // The rails and the verdicts, all decided by the pure rules.
  const choices = sizeChoices(product.options);
  const chosen = findChoice(choices, chosenId);
  const state = buyState(product, choices, chosenId);
  const note = stockNote(product, chosen);
  // (Batch 2) The price follows the chosen size. Before a size is chosen it says "From <cheapest>"
  // when the sizes cost different amounts.
  const shownPrice = displayPrice(product, chosen);
  const soldOut = product.stock_label === 'sold_out';

  // How many of THIS item (in this size) are already in the basket.
  const inBasket = quantityOf(items, product.id, chosen ? chosen.id : null);
  // (Batch 1) The basket line for the chosen size: the stepper edits this one.
  const thisVariantId = chosen ? chosen.id : null;
  const thisLine = items.find((l) => l.productId === product.id && (l.variantId ?? null) === thisVariantId);

  // Touching a size: remember it and clear any old sentence.
  function choose(id) {
    setChosenId(id);
    setNotice('');
    setJustAdded(false);
  }

  // Add to basket: only when the rules say ok; otherwise say why.
  function addToBasket() {
    if (!state.ok) {
      setNotice(reasonText(state.reason));
      return;
    }
    add(basketProduct(product, chosen));
    setNotice('');
    setJustAdded(true);
  }

  // Buy now: put it in (once) and go to the till.
  function buyNow() {
    if (!state.ok) {
      setNotice(reasonText(state.reason));
      return;
    }
    const line = basketProduct(product, chosen);
    // Already in the basket in this size? Do not add a second one.
    // Write the basket to the phone's memory OURSELVES before leaving, so the
    // checkout page is certain to find it.
    const next = hasLine(items, line.id, line.variantId) ? items : addItem(items, line);
    saveCart(slug, next);
    router.push(`/shop/${slug}/checkout`);
  }

  return (
    <div>
      {/* THE PRICE (moved here from the page in Batch 2, because it changes with the chosen
          size and only this client component remembers the size). */}
      <p className="mt-3 text-2xl font-bold text-brand-navy">
        {shownPrice.from && <span className="mr-1 text-base font-semibold text-gray-500">From</span>}
        {formatKes(shownPrice.cents)}
      </p>

      {/* THE SIZES. Only when the product comes in sizes. */}
      {choices.length > 0 && (
        <div className="mt-5">
          <p id="size-heading" className="text-sm font-semibold text-brand-navy">
            {heading(product.options) || 'Choose an option'}
          </p>
          <div role="radiogroup" aria-labelledby="size-heading" className="mt-2 flex flex-wrap gap-2">
            {choices.map((c) => {
              const selected = c.id === chosenId;
              return (
                <button
                  key={c.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  disabled={c.soldOut}
                  onClick={() => choose(c.id)}
                  className={`min-w-[3rem] rounded-lg border px-3 py-2 text-sm font-semibold transition ${
                    c.soldOut
                      ? 'cursor-not-allowed border-gray-200 bg-gray-50 text-gray-400 line-through'
                      : selected
                        ? 'border-brand-navy bg-brand-navy text-white'
                        : 'border-gray-300 bg-white text-brand-navy hover:border-brand-navy'
                  }`}
                >
                  {c.label}
                  {/* A line through text cannot be seen by a screen reader, so it gets the words. */}
                  {c.soldOut && <span className="sr-only"> (Sold out)</span>}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* THE STOCK NOTE: "Only 2 left" for the chosen size. Draws nothing when there is plenty. */}
      {note && (
        <p className="mt-3 text-sm font-semibold text-brand-orange-dark" aria-live="polite">
          {note.text}
        </p>
      )}
      {/* A sold-out product shows the grey "Sold out" tag. */}
      {soldOut && <StockBadge label="sold_out" className="mt-3" />}

      {/* (Feature 3b) On a phone this room keeps the page from ending UNDER the fixed bar below. */}
      <div aria-hidden="true" className={`${ordering ? (contacts.length > 0 ? 'h-44' : 'h-28') : 'h-24'} md:hidden`} />

      {/* THE BUY BAR. On a phone it is bolted to the bottom of the screen, so the buttons are
          always in thumb reach however far the shopper scrolls; from a laptop width (md) it
          is part of the page again. It holds: the sentence about what just happened, then the
          price and the two buttons. */}
      <div
        className="fixed inset-x-0 bottom-0 z-40 border-t border-gray-200 bg-white px-4 pb-3 pt-2 md:static md:z-auto md:mt-5 md:border-0 md:bg-transparent md:p-0"
        style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
      >
        {/* WHAT HAPPENED. aria-live: spoken to screen-reader users when it changes. */}
        <div aria-live="polite" className="mb-2 min-h-[1.25rem] text-sm">
          {notice ? (
            <p className="font-semibold text-red-700">{notice}</p>
          ) : justAdded ? (
            <p className="font-semibold text-green-700">Added to basket ✓</p>
          ) : null}
        </div>

        {/* (Week 31 Day 3) the basket and Order now buttons show only when the shop takes web orders. */}
        {ordering && (
        <div className="flex items-center gap-2 sm:gap-3">
          {/* The price stays in view on a phone (hidden on very narrow screens and on a laptop,
              where it is already shown big above). */}
          <p className="hidden shrink-0 text-sm font-bold text-brand-navy min-[400px]:block md:hidden">
            {formatKes(priceFor(product, chosen))}
          </p>
          {/* (Batch 1) First tap: "Add to basket". After that it becomes a - n + stepper, so the
              shopper changes the amount here without opening the basket. */}
          {!soldOut && inBasket === 0 && (
            <button
              type="button"
              onClick={addToBasket}
              className="h-12 flex-1 rounded-lg border-2 border-brand-navy bg-white px-3 text-sm font-semibold text-brand-navy transition hover:bg-gray-50 active:scale-95 sm:text-base"
            >
              Add to basket
            </button>
          )}
          {!soldOut && inBasket > 0 && thisLine && (
            <div className="flex h-12 flex-1 items-center justify-between rounded-lg border-2 border-brand-navy bg-white">
              <button
                type="button"
                aria-label={minusAction(thisLine) === 'remove' ? 'Remove from basket' : 'Remove one'}
                onClick={() =>
                  minusAction(thisLine) === 'remove'
                    ? remove(product.id, thisVariantId)
                    : setQty(product.id, thisLine.quantity - 1, thisVariantId)
                }
                className="h-full w-12 rounded-l-md text-xl font-bold text-brand-navy hover:bg-gray-100 active:scale-95"
              >
                −
              </button>
              <span className="text-base font-bold text-brand-navy" aria-live="polite">{thisLine.quantity}</span>
              <button
                type="button"
                aria-label="Add one more"
                disabled={plusDisabled(thisLine)}
                onClick={() => setQty(product.id, thisLine.quantity + 1, thisVariantId)}
                className="h-full w-12 rounded-r-md text-xl font-bold text-brand-navy hover:bg-gray-100 active:scale-95 disabled:cursor-not-allowed disabled:text-gray-300"
              >
                +
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={buyNow}
            disabled={soldOut}
            className="h-12 flex-1 rounded-lg bg-brand-orange px-3 text-sm font-semibold text-white transition hover:bg-brand-orange-dark active:scale-95 disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-500 disabled:active:scale-100 sm:text-base"
          >
            {soldOut ? 'Sold out' : 'Order now'}
          </button>
        </div>
        )}

        {/* (Week 31 Day 3) Ask on WhatsApp and Call shop: outline buttons under Order now, side by side. */}
        <ContactButtons buttons={contacts} className={ordering ? 'mt-2' : ''} onTap={(id) => { const kind = kindForButton(id); if (kind) track(kind, product.id); }} />

        {/* (Batch 1) Bold "View basket" with this product's count under it; opens the pop-up. */}
        {ordering && inBasket > 0 && (
          <button
            type="button"
            onClick={() => setPanelOpen(true)}
            aria-haspopup="dialog"
            className="mt-2 w-full rounded-lg py-1 text-center transition hover:bg-gray-100 active:scale-95"
          >
            <span className="block text-sm font-bold text-brand-navy underline">View basket</span>
            <span className="block text-xs text-gray-600">{productCountNote(inBasket)}</span>
          </button>
        )}
      </div>

      {/* The basket panel, opened by "View basket". */}
      <BasketPanel slug={slug} open={panelOpen} onClose={() => setPanelOpen(false)} />
    </div>
  );
}
