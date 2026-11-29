// ═══════════════════════════════════════════════════════════
// FILE: apps/web/src/components/shop/CardAction.js
// ═══════════════════════════════════════════════════════════
//
// WHY THIS FILE EXISTS
//   Decides and draws the ONE button at the bottom of every shop card:
//   "Add", "Choose size" or "Sold out". All three are the same size and sit
//   in the same place, so the grid of cards looks even.
//
// WHY IMPORTANT
//   Fewer taps means more sales. A simple item (a soda) goes into the basket
//   with one tap. An item that needs a choice (a dress in sizes) takes the
//   shopper to its page, because a button on the card cannot ask "which
//   size?" and a wrong size means a return and an unhappy customer.
//
// DANGER
//   1. Never put an <a> or <button> inside the card's link: it is invalid
//      HTML and a tap on Add would also open the product page. This button
//      lives BELOW the link, outside it.
//   2. The three looks must keep the same height (h-10) and width (w-full),
//      or the cards stop lining up.
//
// WHAT IT SOLVES
//   Props: slug (the shop), product (a product from the shop list, with its
//   stock_label and options).
//   - sold_out     -> the grey disabled "Sold out" (drawn by AddToBasket)
//   - choose_size  -> an orange-outlined link "Choose size" to the product page
//   - add          -> AddToBasket: orange "Add", then a small - 1 + control
//
// SYSTEM DESIGN PRINCIPLE
//   Functional core, imperative shell: WHICH button is decided by cardAction()
//   in lib/productPage.js (tested without a browser). This file only draws.
//   DRY: the Add, the - 1 + control and the Sold out look already exist in
//   AddToBasket, so they are reused, not copied.
//
// RULES
//   1. The owner never chooses this: leaving the sizes empty IS the choice for
//      a one-tap Add.
//   2. "Choose size" is a link (it navigates), "Add" is a button (it acts).
//   3. Same height and width for all three.
//
// PRACTICAL EXAMPLE
//   <CardAction slug={slug} product={p} />
//
// DECISIONS
//   - "Choose size" is an orange OUTLINE and "Add" is solid orange: the same
//     size, but the shopper can tell at a glance that one more step is needed.
//   - Orange text on white is hard to read, so the outline button's TEXT uses
//     the darker orange (brand-orange-dark); only the border is bright orange.
//
// WHERE USED
//   app/shop/[slug]/page.js, under each card's link.
//
// TRADEOFFS
//   + One tiny decision point; the grid stays even. - A shopper who wants a
//     specific size needs one more tap (that is the point).
//
// HOW TO USE
//   Place it inside a card, below (not inside) the card's link.
//
// ═══════════════════════════════════════════════════════════
// PIECE BY PIECE (real life: the sign under each shelf item)
// ═══════════════════════════════════════════════════════════
//   cardAction(product) = the shop assistant glancing at the item: "just take
//                         one", "ask me about sizes" or "sold out".
//   Link "Choose size"  = the sign "ask me about sizes", taking you to her.
//   AddToBasket         = the "take one" button, which becomes a counter once
//                         you have taken one.
// ═══════════════════════════════════════════════════════════

import Link from 'next/link';

import AddToBasket from './AddToBasket';
import { cardAction } from '../../lib/productPage';
import { productHref } from '../../lib/productHref';

export default function CardAction({ slug, product }) {
  // Which of the three buttons? Decided by the pure rule.
  const action = cardAction(product);

  // Items with sizes: send the shopper to the product page to choose one.
  if (action === 'choose_size') {
    return (
      <Link
        href={productHref(slug, product.id)}
        className="mt-3 flex h-10 w-full items-center justify-center rounded-lg border border-brand-orange text-sm font-semibold text-brand-orange-dark transition hover:bg-brand-cream active:scale-95"
      >
        Choose size
      </Link>
    );
  }

  // Everything else is the existing Add button: orange "Add", the small - 1 + control
  // once added, or the grey "Sold out". Only the public product fields are handed to it.
  return (
    <AddToBasket
      soldOut={action === 'sold_out'}
      product={{
        id: product.id,
        name: product.name,
        price_cents: product.price_cents,
        image_url: product.image_url || null,
      }}
    />
  );
}
