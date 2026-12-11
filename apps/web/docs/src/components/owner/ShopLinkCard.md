# ShopLinkCard.js: Share Your Shop Link

**File:** `apps/web/src/components/owner/ShopLinkCard.js`
**Doc:** `apps/web/docs/src/components/owner/ShopLinkCard.md`
**Added:** Week 29 Day 4 follow-up

---

## WHY THIS FILE EXISTS

Shows the shop's public link on the dashboard and lets the owner open it, copy it, share it on WhatsApp or use the phone's Share sheet.

## WHY IMPORTANT

The link is how customers find the shop. If the owner cannot easily find and share it, nobody visits.

## DANGER

- It only displays a link it is given. It never builds the link (`lib/shopUrl.js` does) and never reads cookies or calls the API.
- The link is public. Never pass a secret into this component.
- Never use `dangerouslySetInnerHTML`. The link is shown as plain text.
- Copy and Share depend on the browser. The link stays visible so the owner can select it by hand.

## WHAT IT SOLVES

One card with the link, a Copy button, a Share on WhatsApp button, a Share button (only where the browser supports it) and an Open button.

## SYSTEM DESIGN PRINCIPLE

Fail soft: if copying or sharing is not possible, the card still works as plain text.

## RULES

- `'use client'` because it reacts to clicks and uses the clipboard.
- The WhatsApp address is built with `encodeURIComponent`.
- "Copied!" is announced with `role="status"`.
- A note says the public shop page is coming soon, until it is built.

## PRACTICAL EXAMPLE

`<ShopLinkCard url="https://amina.rahisishabiashara.com" shopName="Amina's Boutique" />`.

## TRADEOFFS

+ No libraries. - Older browsers cannot copy with one click.

## PIECE BY PIECE (simple words, real-life examples)

### useState

A small memory for the "Copied!" note.

### canShare

Asks whether this browser has a Share sheet. Phones usually do.

### whatsappHref

A WhatsApp address with the message already written, made safe with `encodeURIComponent`.

### handleCopy

Copies the link. Real life: photocopying your business card. If the copier is broken, the card is still in your hand.

### handleShare

Opens the phone's own share menu. Closing it is not an error.

### target="_blank" and rel="noopener noreferrer"

Opens a new tab that cannot control this one. A standard safety habit.

---

*Written by AI at Sheryl's request (declared in `AI_AUDIT_week_29_day4.md`, follow-up section). Last updated 18 November 2026.*

---

## FOLLOW-UP (18 November 2026): the "coming soon" note was replaced

The public shop page now exists (`apps/web/src/app/shop/[slug]/page.js`), so the small note under the link no longer says it is "coming soon". It now reads: "Customers who open this link see your shop and the products you have set to active." Only that comment and sentence changed. Copy, WhatsApp, Share and Open work exactly as before, and the link they use now leads to the real shop window.

## ADDED IN PRODUCTS PAGE STEP 2b (Week 30 Day 3)
The card now uses `useCopyLink` (copy, "Copied!", Share sheet) and `shareLinks` (the sentence "Visit <shop> online: <link>" and the WhatsApp address) instead of its own copies of that code. The owner sees exactly the same card and the same words. The old inline code is kept in the file as comments. New related files: [useCopyLink.js](../../../../src/hooks/useCopyLink.js), [shareLinks.js](../../../../src/lib/shareLinks.js). If Copy link stops working here, look at useCopyLink first (its guide has the checklist).

## UPDATE (Week 30 Day 5)
New optional prop showOpen (default true). The Overview page passes showOpen={false} because it already has a View my shop button at the top. With the default the Open button shows exactly as before. Nothing else changed.

## UPDATE (Week 31 Day 1, Overview in the shared look)
One class changed: the card border is `border-gray-200` (was `border-gray-100`) so it matches the shared cards next to it on the Overview. Nothing else changed. The same card on other pages gets the slightly darker border too.

## UPDATE (Week 31 Day 2, Setup checklist)
New optional prop `onShared`. When given, it is called after Copy link, Share on WhatsApp and Share.... Without it nothing changes. Two lines changed to add the call (`handleCopy`, `handleShare` became small blocks); the function signature gained `onShared`. See [TrackedShopLinkCard.md](TrackedShopLinkCard.md).


---

## UPDATE (Week 31 Day 5, shop poster)

New optional prop `posterHref`, which defaults to `POSTER_PAGE_HREF` from [posterView.js](../../../../src/lib/posterView.js). It draws a **Print poster** button next to Copy, WhatsApp and Open. The button opens `/print/poster`, where the seller prints the shop link as a QR code poster, A6 cards or stickers (see [the print page guide](../../app/print.poster.page.md)).

Every page that already draws this card gets the button with no change, because the default is the print page. Pass `posterHref={null}` to hide it.

Only one line changed: the function's first line gained the `posterHref` prop. Everything else was added. The Copy, WhatsApp, Share and Open buttons behave exactly as before. A test in [posterWiring.test.mjs](../../../../tests/posterWiring.test.mjs) checks that none of them was lost.
