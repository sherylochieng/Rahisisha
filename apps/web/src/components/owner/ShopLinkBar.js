// =============================================================================
// FILE: apps/web/src/components/owner/ShopLinkBar.js   (Week 30 Day 3, Products page, step 2b)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/components/owner/ShopLinkBar.md  (its guide)
//   apps/web/src/hooks/useCopyLink.js  (copy and Copied!)
//   apps/web/src/lib/shareLinks.js  (the WhatsApp sentence and address)
//   apps/web/src/components/owner/buttonStyles.js  (button look)
//   apps/web/src/app/(authed)/products/page.js  (draws it)
//   apps/web/src/components/owner/ShopLinkCard.js  (the bigger dashboard version)
//
// WHY THIS FILE EXISTS
//   The Products page shows your shop link at the top so you can copy it or send it on WhatsApp without going back to the dashboard.
//
// WHY IMPORTANT
//   Owners share the shop link all day. It must be one tap away from the product list.
//
// DANGER
//   1. If the address is unknown (bad shop word) the bar must draw nothing, never a broken link.
//   2. The WhatsApp sentence must come from lib/shareLinks.js so it is identical everywhere.
//
// WHAT IT SOLVES
//   Real life: you tap Share on WhatsApp and WhatsApp opens with "Visit Brio online: https://brio.rahisishabiashara.com" ready to send.
//
// SYSTEM DESIGN
//   Layer: client component. Flow: products/page.js (server builds the url) -> ShopLinkBar -> useCopyLink / shareLinks. In: url, shopName. Out: a card with two
//   buttons. Must never: build the address (the server does). Scale: one per page.
//
// SYSTEM DESIGN PRINCIPLE
//   DRY: copy behaviour from useCopyLink, words from shareLinks, look from buttonStyles. Separation of concerns.
//
// RULES
//   1. 'use client' (it clicks and copies). 2. Draw nothing when url is empty. 3. WhatsApp stays orange.
//
// WHY IT IS USED
//   Drawn at the top of /products.
//
// PRACTICAL EXAMPLE
//   <ShopLinkBar url={shopUrl} shopName={tenant.name} />
//
// DECISIONS
//   - A second, slim component instead of reusing ShopLinkCard: the dashboard card is a big card with explanations; the bar matches the approved mockup. Both share the same hook and words, so no logic is duplicated.
//
// WHERE USED
//   app/(authed)/products/page.js.
//
// TRADEOFFS
//   + Compact. - Two components show the shop link (different layouts, same logic).
//
// HOW TO USE
//     <ShopLinkBar url={shopUrl} shopName={shopName} />
//
// REUSE IN FUTURE PROJECTS
//   (a) A salon app: "Your booking link" bar at the top of the services page. (b) A farm marketplace: "Your stall link". Copy the file and the two helpers it imports.
//
// WHEN SOMETHING GOES WRONG
//   - Nothing appears: shopUrl is null (check ROOT_DOMAIN and the shop word in the session).
//   - "Could not copy": the page is not on https (see useCopyLink guide).
//   - WhatsApp opens with an empty message: shareLinks.whatsappHref lost its encoding.
//
//
// UPDATE (Week 30 Day 5, products page revamp, batch A): a new "Open link" button before Copy link.
//   It opens your own shop in a new tab (target="_blank", rel="noopener noreferrer") so you can check what buyers see.
//   Nothing was removed. Real life: you tap Open link and your shop opens in a new tab, ready to check before you share it.
// =============================================================================
// EXPLAINED PIECE BY PIECE
//   useCopyLink       = THE COPY BUTTON'S BRAIN.
//   shopShareText     = THE SENTENCE.
//   whatsappHref      = THE WHATSAPP ADDRESS.
//   buttonClass       = THE BUTTON LOOK.
// =============================================================================


'use client';

import { useCopyLink } from '../../hooks/useCopyLink';
import { shopShareText, whatsappHref } from '../../lib/shareLinks';
import { buttonClass } from './buttonStyles';

// ShopLinkBar: the slim "Your shop link" bar at the top of the Products page.
//   url      the shop's public address (from buildShopUrl on the server), or null when unknown
//   shopName the shop's name, used in the WhatsApp sentence
export default function ShopLinkBar({ url, shopName }) {
  // copy(url) puts the link on the clipboard; message is "Copied!" for 3 seconds.
  const { message, copy } = useCopyLink();

  // No safe address (a bad shop word): show nothing instead of a broken link.
  if (!url) return null;

  return (
    <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-gray-100 bg-white px-5 py-4">
      {/* min-w-0 lets the long address shrink instead of pushing the buttons off a phone screen. */}
      <div className="min-w-0">
        <p className="font-display text-base font-bold text-brand-navy">Your shop link</p>
        <p className="mt-1.5 break-all rounded-lg border border-gray-100 bg-gray-50 px-3 py-2 text-sm font-medium text-brand-navy select-all">
          {url}
        </p>
      </div>

      <div className="ml-auto flex flex-wrap items-center gap-2">
        {/* "Copied!" line; always present so a screen reader announces the change. */}
        <span role="status" className="text-sm text-green-700">{message}</span>
        {/* (Week 30 Day 5, batch A) OPEN LINK: opens your own shop in a new tab so you can see what buyers see.
            target="_blank" + rel="noopener noreferrer": the new tab cannot reach back and control this one. */}
        <a href={url} target="_blank" rel="noopener noreferrer" className={buttonClass('neutral')}>
          Open link
        </a>
        <button type="button" onClick={() => copy(url)} className={buttonClass('neutral')}>
          Copy link
        </button>
        <a
          href={whatsappHref(shopShareText(shopName, url))}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonClass('primary')}
        >
          Share on WhatsApp
        </a>
      </div>
    </div>
  );
}
