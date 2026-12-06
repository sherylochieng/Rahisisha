# ProductRow.js: one product in the owner list

**FILE:** `apps/web/src/components/owner/ProductRow.js`   **Added in:** Week 30 Day 3, Products page, step 2a
**RELATED FILES:** [ProductRow.md](ProductRow.md) (its guide) · [productsView.js](../../../../src/lib/productsView.js) (rowView, visibilityBody, marketplaceBody) · [shareLinks.js](../../../../src/lib/shareLinks.js) (buyer address and WhatsApp text) · [useProductSwitch.js](../../../../src/hooks/useProductSwitch.js) (the two switches) · [useQuickStock.js](../../../../src/hooks/useQuickStock.js) (stock panel) · [useCopyLink.js](../../../../src/hooks/useCopyLink.js) (copy link) · [ToggleSwitch.js](../../../../src/components/shared/ToggleSwitch.js) (drawing of a switch) · [StockPanel.js](../../../../src/components/owner/StockPanel.js) (panel) · [DeleteProductButton.js](../../../../src/components/owner/DeleteProductButton.js) (Delete) · [buttonStyles.js](../../../../src/components/owner/buttonStyles.js) (button look) · [page.js](../../../../src/app/%28authed%29/products/page.js) (draws the rows)

## 1. WHY THIS FILE EXISTS
One row of the Products page: photo, name, price, code, category, stock tag, the two switches, six equal buttons and the quick stock panel.

## 2. WHY IMPORTANT
This row is where the owner runs the shop day to day: hide a product, restock, share it on WhatsApp, open it as a buyer sees it.

## 3. DANGER
1. A hidden product must not be shareable (no public page, buyers would get a dead link).
2. Switch results must match the server: after every save the page refreshes.
3. The Delete button keeps its two-step confirmation.

## 4. WHAT IT SOLVES
Real life: you switch Visible to buyers on; Share on WhatsApp turns orange at once, you tap it and the buyer link opens WhatsApp.

## 5. SYSTEM DESIGN
Layer: client component. Flow: page.js -> ProductRow -> hooks (useProductSwitch x2, useQuickStock, useCopyLink) -> api -> API routes -> Postgres.
In: product, shopUrl, shopName, slug. Out: a list item. Must never: contain rules (rowView decides words and permissions). Scale: 20 rows per page.

## 6. SYSTEM DESIGN PRINCIPLE
Thin shell over a pure rulebook (rowView), hooks for behaviour, shared buttons and switch for look (DRY).

## 7. RULES
1. Photo and name open Edit. 2. Visible = status active/draft only (no schema change). 3. The marketplace switch saves list_in_marketplace and its help text is honest ("when the marketplace opens"). 4. View as buyer opens the shop's own address in a new tab.

## 8. WHY IT IS USED
Every row of /products.

## 9. PRACTICAL EXAMPLE
<ProductRow product={p} shopUrl={shopUrl} shopName={name} slug={slug} />

## 10. DECISIONS
- rowView gets the OPTIMISTIC switch values so Share enables the moment Visible is switched on.
- Links not router pushes for Edit, so a long-press or new tab works.
- Share and View as buyer are <span aria-disabled> when not allowed, so nobody taps a dead link.
- Each product is its own white card with a small gap between cards (the page's list uses space-y-4), so one product is easy to tell from the next.

## 11. WHERE USED
app/(authed)/products/page.js (one per product).

## 12. TRADEOFFS
+ Everything on one line. - Many hooks per row (cheap; 20 rows per page).

## 13. HOW TO USE
  <ProductRow product={product} shopUrl={shopUrl} shopName="Brio" slug="brio" />

## 14. REUSE IN FUTURE PROJECTS
(a) A salon: a service row with Active switch, Book link and Share. (b) A farm app: a produce row with Stock panel and Share. Copy ProductRow with its hooks and rowView; swap the field names.

## 15. WHEN SOMETHING GOES WRONG
- Share buttons grey on a visible product: shopUrl is null (check ROOT_DOMAIN) or the slug is unsafe.
- Switch jumps back with a red sentence: the save failed (offline or the API refused).
- Numbers look old after a save: router.refresh was not called (onSaved).
- Buttons uneven: someone added classes beside BTN.

## 16. LINE BY LINE
```jsx
const visible = useProductSwitch({ initialOn: product.status === 'active', save: (on) => api.updateProduct(product.id, visibilityBody(on)), onSaved: refresh });
```
The "Visible to buyers" switch: starts from the server status, saves status active or draft, then refreshes the page. The marketplace switch is the same with `marketplaceBody` and `list_in_marketplace`.
```jsx
const quick = useQuickStock({ productId: product.id, onSaved: refresh });
const copy = useCopyLink();
```
The stock panel and the copy message for this row.
```jsx
const view = rowView({ ...product, status: visible.on ? 'active' : ..., list_in_marketplace: marketplace.on });
```
The words and permissions, from what the switches show NOW.
```jsx
const url = productShareUrl({ shopUrl, slug, productId: product.id });
const canShare = view.canShare && Boolean(url);
```
The buyer's address, and whether sharing is allowed (visible AND the address is known).
```jsx
<Link href={`/products/${product.id}/edit`}> ... photo, name, price | SKU, category, stock word + detail
```
Left side: tap to edit. A grey box when there is no photo; "No category" softly when none.
```jsx
<ToggleSwitch on={visible.on} busy={visible.busy} onToggle={visible.toggle} labelId=... />
```
Right side: each switch with its words, a help line and a red error line.
```jsx
<button onClick={quick.toggle} aria-expanded={quick.open} className={BTN.dark}>{counted ? 'Update stock' : 'Count stock'}</button>
```
Navy button; says Count stock when the product was never counted.
```jsx
{canShare ? <a href={whatsappHref(productShareText(...))} className={BTN.primary}>Share on WhatsApp</a> : <span aria-disabled="true" className={BTN.off}>Share on WhatsApp</span>}
```
Orange link when allowed; the same size greyed-out box when not. View as buyer works the same way.
```jsx
<DeleteProductButton productId=... buttonClassName={BTN.danger} />
```
The existing two-step Delete, now drawn in the same equal-size box.
```jsx
{quick.open && <StockPanel .../>}
```
The panel appears only while open.

## 17. IF YOU ONLY READ THIS PART
One list item with photo, words, two self-saving switches, six equal buttons, and the quick stock panel; all rules come from productsView and the hooks.

## UPDATED (Week 30 Day 3, marketplace photo rule)
The help line under the marketplace switch is written by `rowView` (see productsView guide). It now names the real conditions: the product switch, Visible to buyers, a photo, and the shop switch in Shop profile. The component itself did not change. The earlier wording "when the marketplace opens" in rule 3 is history.

## UPDATE (Week 30 Day 5, products page revamp, batch A): number, warning strip, outline
**What changed (nothing removed):**
1. **Number.** New optional prop `number`. The page passes `index + 1`, so card 1, 2, 3 ... on this page. It is a small peach circle (`bg-orange-100`, orange text) before the photo, inside the Edit link. It is `aria-hidden` because the product name already says which product it is. The numbers count the cards on the page you are viewing; page two starts again at 1 because the list loads page by page.
2. **Warning strip.** `const attention = attentionFor(view)` (from [productAttention.js](../../../../src/lib/productAttention.js)) is computed from the LIVE `view` (which already includes the optimistic switch values). If it is not null, [ProductAttentionStrip](ProductAttentionStrip.md) is drawn at the top of the card. Its button: for `action === 'visible'` it calls `visible.toggle` (Show it); otherwise `quick.toggle` (Restock / Count stock open the same stock panel as the Update stock button). While the stock panel is open the button says Close.
3. **Outline.** Red outline for sold out, orange for low or not counted, the normal light outline otherwise (grey strips and healthy cards).
**Line by line (new parts):**
```jsx
const attention = attentionFor(view);
const outline = attention && attention.tone === 'red' ? 'border-red-300' : attention && attention.tone === 'orange' ? 'border-brand-orange' : 'border-gray-100';
```
One warning or none, and the outline colour that goes with it.
```jsx
<li className={`overflow-hidden rounded-2xl border bg-white shadow-sm ${outline}`}>
```
Same card as before; only the border colour is now chosen. `overflow-hidden` also trims the strip to the rounded corners.
```jsx
{attention && (<ProductAttentionStrip attention={attention} busy={attention.action === 'visible' ? visible.busy : false} open={quick.open} onAction={attention.action === 'visible' ? visible.toggle : quick.toggle} />)}
```
Draw the band only when there is something to say, and wire its button to the right hook.
**If something looks wrong:** the strip stays after restocking = `router.refresh()` is not called after the save (check `useQuickStock` `onSaved`); the number is missing = the page did not pass `number`; every card has an orange outline = `attentionFor` returns a warning for healthy products (see its tests).
**Real life:** Kitenge dress is card number 1 with an orange outline and a band "Running low: 2 in stock [Restock]"; Poster is card number 4 and looks exactly as before.

## UPDATE (6 Dec, Products page on the shared UI kit): rebuilt as Option A

The card is now built from the shared parts: [ListCard](../shared/ListCard.md) (orange when a panel is open), [ProductThumb](../shared/ProductThumb.md), THEME and STATUS_TONES, and the five columns of [productsColumns](../../lib/productsColumns.md). Cells: name and SKU and category, price, stock tag, two switches (Visible, Marketplace), three buttons (Update stock or Count stock, Edit, More). Update stock / Count stock opens [ProductStockPanel](./ProductStockPanel.md), the same Add / Reduce / Count panel as the Stock page. More opens [ProductMorePanel](./ProductMorePanel.md) with Copy link, Share on WhatsApp, View as buyer, Delete and the two help lines (nothing was removed, it moved). The old quick-stock panel is no longer used here. The small number circle was dropped. On a phone the name cell and the buttons each get a full line (`w-full`, `sm:w-auto` from the sm breakpoint). Guarded by [productsMobileLayout test](../../../tests/productsMobileLayout.test.md).

**When something goes wrong:** names squeezed one letter wide or buttons squashed on a phone means a `w-full` was removed from the name cell or the buttons box. Panel does not close after saving means ProductStockPanel's onClose was not passed.
