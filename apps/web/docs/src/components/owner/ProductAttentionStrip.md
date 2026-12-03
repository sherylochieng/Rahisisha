# ProductAttentionStrip.js: the warning band on a product card

**FILE:** `apps/web/src/components/owner/ProductAttentionStrip.js`   **Added in:** Week 30 Day 5, Products page revamp, batch A
**RELATED FILES:** [ProductAttentionStrip.js](../../../../src/components/owner/ProductAttentionStrip.js) (the code) · [productAttention.js](../../../../src/lib/productAttention.js) (decides what it says) · [productAttention.md](../../lib/productAttention.md) · [ProductRow.js](../../../../src/components/owner/ProductRow.js) (places it and wires the button) · [ProductRow.md](ProductRow.md) · [AttentionBox.js](../../../../src/components/owner/AttentionBox.js) (the summary box) · [useQuickStock.js](../../../../src/hooks/useQuickStock.js) (what Restock opens) · [useProductSwitch.js](../../../../src/hooks/useProductSwitch.js) (what Show it flips)

## 1. WHY THIS FILE EXISTS
The coloured band across the top of a product card, for example "Running low: 2 in stock [Restock]". It makes the products that need the owner stand out in a long list.

## 2. WHY IMPORTANT
The summary box says "1 product is running low" but not which one. This strip is the answer, on the card, with the fix one tap away.

## 3. DANGER
1. It only DRAWS and calls `onAction`. What the button does is decided by `ProductRow`, which owns the hooks.
2. Colours keep their meaning: red = sold out, orange = needs a stock action, grey = information.
3. The button is disabled while a save runs (`busy`), so a double tap cannot send two saves.

## 4. WHAT IT SOLVES
Real life: Amina scrolls, sees one orange band, taps Restock, enters 20, and the band disappears.

## 5. SYSTEM DESIGN
Layer: component, presentational. Flow: `ProductRow -> attentionFor(view) -> <ProductAttentionStrip /> -> a band`. In: `attention`, `onAction`, `busy`, `open`. Out: a band with an icon, the sentence and one button. Must never: decide the sentence, call the API, hold state. Scale: at most 20 per page.

## 6. SYSTEM DESIGN PRINCIPLE
Separation of concerns (words in the lib, looks here, behaviour in `ProductRow`), DRY (one strip for all four problems), accessibility (a real button with `aria-expanded` for the stock panel).

## 7. RULES
1. One strip per card; the parent decides whether to draw it. 2. An unknown tone falls back to grey. 3. When the action opens the stock panel and the panel is open, the button says "Close".

## 8. WHY IT IS USED
Drawn at the top of `ProductRow` whenever `attentionFor()` returns something.

## 9. PRACTICAL EXAMPLE
```jsx
<ProductAttentionStrip attention={attention} busy={visible.busy} open={quick.open}
  onAction={attention.action === 'visible' ? visible.toggle : quick.toggle} />
```

## 10. DECISIONS
- Separate from `ProductRow` so the row stays readable and the strip can be reused on other cards.
- The button is small (not the 150px card buttons): the strip is a hint, not a second toolbar.

## 11. WHERE USED
`components/owner/ProductRow.js`.

## 12. TRADEOFFS
+ Obvious and quick. - One more element on a problem card (intended).

## 13. HOW TO USE
Pass the object from `attentionFor()` and a click handler (see the practical example).

## 14. REUSE IN FUTURE PROJECTS
(a) **Salon app:** an orange band on a booking card "Not confirmed [Send reminder]". (b) **School fee tracker:** a red band on a pupil card "Overdue 30 days [Send WhatsApp]". Copy the file and keep `TONES`. Nothing in it is specific to Rahisisha.

## 15. WHEN SOMETHING GOES WRONG
- **Wrong colour:** the `tone` from `attentionFor` (`productAttention.js`).
- **Button does nothing:** `ProductRow` passed the wrong `onAction`; check `attention.action`.
- **Icon missing:** the Tabler icon font did not load; the words still show.

## 16. LINE BY LINE
```jsx
const TONES = { red: { band: 'bg-red-100 text-red-800', button: '... bg-brand-navy text-white ...' }, orange: {...}, grey: {...} };
const ICONS = { red: 'ti-alert-octagon', orange: 'ti-alert-triangle', grey: 'ti-eye-off' };
```
Colours for the band and its button, and the icon for each kind. Dark navy buttons on red and orange bands match the card's Update stock button; the grey band gets a white button.
```jsx
const tone = TONES[attention.tone] ? attention.tone : 'grey';
const opensPanel = attention.action === 'stock';
```
A safe tone (unknown becomes grey), and whether this button opens the stock panel.
```jsx
<div className={`flex flex-wrap items-center justify-between gap-2 px-4 py-2 text-sm ${TONES[tone].band}`}>
```
The band: words on the left, button on the right, wrapping under each other on a narrow phone.
```jsx
<i className={`ti ${ICONS[tone]} text-base`} aria-hidden="true" />
<span>{attention.text}</span>
```
The icon is decoration (hidden from screen readers); the sentence is the message.
```jsx
<button type="button" onClick={onAction} disabled={busy} aria-expanded={opensPanel ? open : undefined} ...>
  {opensPanel && open ? 'Close' : attention.button}
</button>
```
One button. Disabled while saving. For stock actions it reports open or closed to screen readers and says "Close" while the panel is open.

## 17. IF YOU ONLY READ THIS PART
A coloured band with an icon, one sentence and one button. All decisions live in `lib/productAttention.js`; `ProductRow` decides what the button does.
