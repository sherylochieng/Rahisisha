/**
 * FILE: apps/web/src/components/shop/ContactButtons.js   (Week 31 Day 3, How customers buy: Ask on WhatsApp and Call shop)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/components/shop/ContactButtons.md : the guide for this file.
 *  - apps/web/src/lib/shopperBuying.js : contactButtons() decides which buttons exist and their links.
 *  - apps/web/src/components/shop/ProductBuyBox.js : draws it under the Order now button.
 *  - apps/web/src/app/shop/[slug]/checkout/page.js : draws it when the shop does not take web orders.
 *  - apps/web/tests/shopperLayout.test.mjs : checks the links open safely.
 *
 * WHY THIS FILE EXISTS: one place draws the outline buttons so the product page and the checkout note look and behave the same (DRY).
 * WHY IMPORTANT: for a Mama Mboga shop these buttons are the only way to buy.
 * DANGER: external links open in a new tab with rel noopener noreferrer. The component draws nothing when there are no buttons, so it never leaves an empty box.
 * WHAT IT SOLVES: a shopper taps Ask on WhatsApp and WhatsApp opens with the product name and link typed in.
 * SYSTEM DESIGN: layer = component (no state, usable from server or client). Flow: parent -> [ContactButtons] -> wa.me or tel link.
 * SYSTEM DESIGN PRINCIPLE: thin component, DRY, rules in the lib.
 * RULES: 1) outline buttons side by side. 2) a lone button is full width. 3) never orange (orange is only Order now).
 * HOW TO USE: <ContactButtons buttons={contactButtons(buying, { shopName, productName, url })} />
 * REUSE IN FUTURE PROJECTS: any shop-like page that offers chat and call: pass your own buttons.
 * WHEN SOMETHING GOES WRONG: nothing shows -> the shop's numbers are invalid or the switches are off.
 *
 * UPDATE (Week 31 Day 4, Interest and visits):
 *      New optional prop onTap(id): called with the tapped button id so ProductBuyBox can count WhatsApp and Call taps (apps/web/src/lib/trackEvent.js kindForButton). Callers that pass nothing behave exactly as before. Nothing was removed.
 */

// (Week 31 Day 4, Interest and visits) onTap(id) is optional: called with the tapped button's id ('inquiry' = Ask on WhatsApp, 'call' = Call shop)
// so the product page can count the tap. Nothing else about the buttons changes, and callers that pass nothing behave exactly as before.
export default function ContactButtons({ buttons, className = '', onTap = null }) {
  if (!Array.isArray(buttons) || buttons.length === 0) return null;
  return (
    <div className={`flex gap-2 ${className}`}>
      {buttons.map((b) => (
        <a
          key={b.id}
          href={b.href}
          onClick={onTap ? () => onTap(b.id) : undefined}
          {...(b.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
          className="flex h-12 flex-1 flex-col items-center justify-center rounded-lg border-2 border-brand-navy bg-white px-2 text-sm font-semibold leading-tight text-brand-navy transition hover:bg-gray-50 active:scale-95"
        >
          <span>{b.label}</span>
          {b.detail && <span className="text-[11px] font-medium text-gray-600">{b.detail}</span>}
        </a>
      ))}
    </div>
  );
}
