# **apps/web/src/components/owner/ProductMorePanel.js**: Share and more, the secondary actions of a product

*(Week 30 Day 7, Products page on the shared UI kit)*

**RELATED FILES**
- [apps/web/src/components/owner/ProductMorePanel.js](../../../../src/components/owner/ProductMorePanel.js): the code this guide explains.
- [apps/web/src/components/owner/ProductRow.js](../../../../src/components/owner/ProductRow.js): opens this panel from the More button
- [apps/web/src/components/owner/DeleteProductButton.js](../../../../src/components/owner/DeleteProductButton.js): the Delete button, unchanged
- [apps/web/src/components/owner/buttonStyles.js](../../../../src/components/owner/buttonStyles.js): BTN and buttonClass give the buttons their look
- [apps/web/src/lib/shareLinks.js](../../../../src/lib/shareLinks.js): productShareText and whatsappHref build the share message
- [apps/web/src/components/shared/OpenPanel.js](../../../../src/components/shared/OpenPanel.js): the blue frame
- [apps/web/src/hooks/useCopyLink.js](../../../../src/hooks/useCopyLink.js): the copy action and its message

## WHY THIS FILE EXISTS
The old product card showed five extra buttons (Copy link, Share on WhatsApp, View as buyer, Delete, plus help lines). On the new row there is only room for three buttons, so everything else moves into this panel, opened by More. Nothing was removed, it just moved.

## WHY IMPORTANT
It keeps every old action one tap away while the row stays clean, which is what makes the phone view usable.

## DANGER
If the Delete button were lost the owner could not remove a product; if the share buttons stayed clickable for a hidden product, a buyer could be sent a link that shows nothing.

## WHAT IT SOLVES
Real life: you tap More on Maxi Dress and see Copy link, Share on WhatsApp, View as buyer and Delete, with the two help lines about Visible and Marketplace.

## SYSTEM DESIGN
Layer = component (thin shell). Flow: ProductRow -> [ProductMorePanel] -> shareLinks (pure) / DeleteProductButton -> API. In: product, view, url, canShare, shopName, copy, onClose. Out: JSX. It never fetches by itself.

## SYSTEM DESIGN PRINCIPLE
Separation of concerns: the row shows the summary, this panel holds the secondary actions. DRY: same button styles as before.

## RULES
Share buttons are disabled when the product is hidden (canShare false) and a line says why. Copy shows its message ("Link copied") under the buttons. The help lines come from rowView so the words never drift.

## WHY IT IS USED
ProductRow opens it when the owner taps More.

## PRACTICAL EXAMPLE
<ProductMorePanel product={product} view={view} url={url} canShare={canShare} shopName={shopName} copy={copy} onClose={close} />

## DECISIONS
Why a panel and not a menu: it matches the blue panel used everywhere and works with a thumb on a phone.

## WHERE USED
ProductRow.js.

## TRADEOFFS
Gain: a cleaner row. Cost: one extra tap to share.

## HOW TO USE
Render it while panel === "more": {panel === "more" && <ProductMorePanel ... />}.

## REUSE IN FUTURE PROJECTS
1) A salon app: put Share booking link, Duplicate and Delete in a More panel on each service. 2) A school fee tracker: Send reminder, Print receipt, Delete. Copy the file and change the actions.

## WHEN SOMETHING GOES WRONG
Symptom: Share buttons greyed. Cause: the product is hidden (Visible switch off). Fix: switch Visible on. Symptom: Copy shows nothing: the browser blocked clipboard access; use WhatsApp instead.

## EXPLAINED PIECE BY PIECE
A blue panel with two help lines, a row of action buttons, a hint when sharing is off, and the copy message.

## LINE BY LINE

```js
<OpenPanel title={`Share and more: ${product.name}`} onClose={onClose}>
```
The shared blue frame with a title and an X.

```js
<p>{view.visibleHelp}</p><p>{view.marketplaceHelp}</p>
```
What the two switches mean right now, from rowView, so the words match the rest of the app.

```js
<button ... onClick={() => copy.copy(url)}>Copy link</button>
```
Copies the buyer link. Disabled for hidden products.

```js
canShare ? <a href={whatsappHref(...)}>
```
Opens WhatsApp with the message; otherwise a greyed span that is not a link.

```js
<DeleteProductButton .../>
```
Same delete button with its own confirmation, unchanged.

```js
<p role="status">{copy.message}</p>
```
Announces Link copied to screen readers too.

## IF YOU ONLY READ THIS PART
Everything that did not fit on the row lives here, behind More.
