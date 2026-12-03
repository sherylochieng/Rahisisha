# ShopLinkBar.js: the slim shop-link bar

**FILE:** `apps/web/src/components/owner/ShopLinkBar.js`   **Added in:** Week 30 Day 3, Products page, step 2a
**RELATED FILES:** [ShopLinkBar.md](ShopLinkBar.md) (its guide) · [useCopyLink.js](../../../../src/hooks/useCopyLink.js) (copy and Copied!) · [shareLinks.js](../../../../src/lib/shareLinks.js) (the WhatsApp sentence and address) · [buttonStyles.js](../../../../src/components/owner/buttonStyles.js) (button look) · [page.js](../../../../src/app/%28authed%29/products/page.js) (draws it) · [ShopLinkCard.js](../../../../src/components/owner/ShopLinkCard.js) (the bigger dashboard version)

## 1. WHY THIS FILE EXISTS
The Products page shows your shop link at the top so you can copy it or send it on WhatsApp without going back to the dashboard.

## 2. WHY IMPORTANT
Owners share the shop link all day. It must be one tap away from the product list.

## 3. DANGER
1. If the address is unknown (bad shop word) the bar must draw nothing, never a broken link.
2. The WhatsApp sentence must come from lib/shareLinks.js so it is identical everywhere.

## 4. WHAT IT SOLVES
Real life: you tap Share on WhatsApp and WhatsApp opens with "Visit Brio online: https://brio.rahisishabiashara.com" ready to send.

## 5. SYSTEM DESIGN
Layer: client component. Flow: products/page.js (server builds the url) -> ShopLinkBar -> useCopyLink / shareLinks. In: url, shopName. Out: a card with two
buttons. Must never: build the address (the server does). Scale: one per page.

## 6. SYSTEM DESIGN PRINCIPLE
DRY: copy behaviour from useCopyLink, words from shareLinks, look from buttonStyles. Separation of concerns.

## 7. RULES
1. 'use client' (it clicks and copies). 2. Draw nothing when url is empty. 3. WhatsApp stays orange.

## 8. WHY IT IS USED
Drawn at the top of /products.

## 9. PRACTICAL EXAMPLE
<ShopLinkBar url={shopUrl} shopName={tenant.name} />

## 10. DECISIONS
- A second, slim component instead of reusing ShopLinkCard: the dashboard card is a big card with explanations; the bar matches the approved mockup. Both share the same hook and words, so no logic is duplicated.

## 11. WHERE USED
app/(authed)/products/page.js.

## 12. TRADEOFFS
+ Compact. - Two components show the shop link (different layouts, same logic).

## 13. HOW TO USE
  <ShopLinkBar url={shopUrl} shopName={shopName} />

## 14. REUSE IN FUTURE PROJECTS
(a) A salon app: "Your booking link" bar at the top of the services page. (b) A farm marketplace: "Your stall link". Copy the file and the two helpers it imports.

## 15. WHEN SOMETHING GOES WRONG
- Nothing appears: shopUrl is null (check ROOT_DOMAIN and the shop word in the session).
- "Could not copy": the page is not on https (see useCopyLink guide).
- WhatsApp opens with an empty message: shareLinks.whatsappHref lost its encoding.

## 16. LINE BY LINE
```jsx
const { message, copy } = useCopyLink();
if (!url) return null;
```
`message` is "Copied!" for 3 seconds; `copy(url)` copies. No address, nothing drawn.
```jsx
<p className="break-all ... select-all">{url}</p>
```
The link as text; `break-all` stops a long address pushing the card wider than a phone; `select-all` lets the owner select it in one tap.
```jsx
<span role="status">{message}</span>
```
Always on the page, so a screen reader announces "Copied!" when it appears.
```jsx
<button onClick={() => copy(url)} className={buttonClass('neutral')}>Copy link</button>
<a href={whatsappHref(shopShareText(shopName, url))} target="_blank" rel="noopener noreferrer" className={buttonClass('primary')}>Share on WhatsApp</a>
```
Copy puts the link on the clipboard. The WhatsApp link opens WhatsApp with the sentence written. `noopener noreferrer` stops the new tab controlling this one.

## 17. IF YOU ONLY READ THIS PART
A slim card at the top of /products: your shop address, Copy link, and Share on WhatsApp (orange).

## UPDATE (Week 30 Day 5, products page revamp, batch A): Open link
**What changed:** a new **Open link** button, placed before Copy link. It is an `<a href={url} target="_blank" rel="noopener noreferrer">` using the same `buttonClass('neutral')` look, so it matches Copy link.
**Why:** to check what buyers see before sharing. `noopener noreferrer` stops the new tab controlling this one.
**If something looks wrong:** Open link opens the dashboard instead of the shop = `shopUrl` is wrong (check `ROOT_DOMAIN`); nothing happens = the browser blocked the new tab (allow pop-ups for the site).
**Reuse:** any "your public page" bar (a salon's booking page, a farm stall) can add the same button. Nothing was removed.
