# BasketPanel.js: the basket sheet where the shopper changes their mind

**FILE:** `apps/web/src/components/shop/BasketPanel.js`   **Added in:** Week 30 Day 3, Feature 3b
**Tests:** 21 component checks in the sandbox (P1 to P21) plus `apps/web/tests/basketPanel.test.mjs` for the number rules

## 1. WHY THIS FILE EXISTS
It is the sheet that slides up when the shopper taps the bar at the bottom, or "View basket". It is the one place where a shopper can make an item one more or one less, remove it, see the total, then Checkout or Keep shopping.

## 2. WHY IMPORTANT
Before this, a shopper could add things but not easily take them away. Someone who added the wrong thing and cannot fix it simply leaves. Correcting the basket in one tap is what lets an unsure shopper keep going to payment.

## 3. DANGER
1. The totals are for SHOWING. The server recalculates the real total at checkout.
2. A sheet that covers the page must be easy to leave: Escape, a tap on the dim backdrop, the Close button and Keep shopping all close it. It freezes the page behind it while open and gives the scroll back when it closes.
3. Keyboard users must not tab out into the page behind it. Tab is kept inside the panel, and focus goes back to what the shopper pressed when it closes.
4. The "last line removed, so close" rule waits for `ready`. Before the saved basket is read from the phone the list is briefly empty, and that must not count as "the shopper emptied the basket" (a test caught exactly this).

## 4. WHAT IT SOLVES
Props: `slug`, `open`, `onClose`. Each line: photo (or letter), name with size, `− qty +`, Remove, line total. Then the total, a solid orange **Checkout** link, and an orange-outline **Keep shopping** button of the same size.

## 5. SYSTEM DESIGN PRINCIPLE
A controlled component: whoever shows the panel (the bottom bar, or the product page) owns the open state; this file only draws and forwards taps. The number rules are in `lib/basketPanel.js` and tested without a browser. DRY: it reads and changes the basket through the same `useCart()` as everything else.

## 6. RULES
1. `−` at quantity 1 removes the line (same as the small `− 1 +` control on a shop card). `+` stops at 50 (the server limit).
2. Every control has a spoken label ("Remove one Ankara dress, M").
3. It is a dialog: `role="dialog"`, `aria-modal`, labelled by its title.
4. If the last line is removed, the panel closes by itself.
5. Must be inside `<CartProvider slug="...">`.

## 7. PRACTICAL EXAMPLE
```jsx
const [open, setOpen] = useState(false);
<BasketPanel slug={slug} open={open} onClose={() => setOpen(false)} />
```

## 8. DECISIONS
- Checkout is a LINK (it navigates); Keep shopping is a BUTTON (it only closes). Both are `h-12` and full width: easy thumb targets that match each other.
- Checkout is always solid orange; Keep shopping is an outline that only fills (light orange) on hover, so the main action never competes.
- The outline button's text uses the darker orange because bright orange text on white is hard to read.
- A bottom sheet on a phone (thumb reach), a centred card from `sm` up.
- `onClose` is kept in a ref so the keyboard effect does not restart on every render (which would steal focus each time).

## 9. WHERE USED
`BasketBar.js` (tap the bar) and `ProductBuyBox.js` ("View basket" after adding).

## 10. TRADEOFFS
+ One place to review and fix the basket, the same on every page. - Some focus-handling code, the price of being usable with a keyboard and a screen reader.

## 11. HOW TO USE
Render it next to the button that opens it and keep `open` in state.

## PIECE BY PIECE (real life: the counter and the basket)
`open`/`onClose` is lifting the basket onto the counter and putting it back. The effect is: put your finger on the "Close" tab, listen for Escape, freeze the shop behind, and when it goes back return your finger to where it was. The Tab loop is a ring around the counter. Each line is one line of the slip (item, size, `− 1 +`, Remove, price). The total is the sum at the bottom. Checkout and Keep shopping are "go to the till" and "carry on shopping".

## CHANGED IN THE SINGLE-SHOP FLOW (Batch 1)

The list of lines now comes from the shared [BasketLines](BasketLines.md) component (`foldAfter={null}`, so it shows all lines). Behaviour is the same; the old inline list moved into that file so checkout can reuse it.
