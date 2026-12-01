// =============================================================================
// FILE: apps/web/src/components/shop/ShopTabs.js   (Week 30 Day 3, shop profile)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/components/shop/ShopTabs.md        its guide
//   apps/web/src/lib/shopTabs.js                         SHOP_TABS and shopTabHref
//   apps/web/src/app/shop/[slug]/page.js                 draws it under the shop header
//
// WHY THIS FILE EXISTS: the Shop, About and Contact signs under the shop header.
// WHY IMPORTANT: shoppers learn who the shop is and how to reach it without leaving the shop link.
// DANGER: a wrong href opens the wrong tab or loses the search.
// WHAT IT SOLVES: Real life: the signs above the shop door.
// SYSTEM DESIGN: component layer, a set of links (no state). Page -> ShopTabs -> shopTabHref -> /shop/<slug>?tab=...
// SYSTEM DESIGN PRINCIPLE: separation of concerns, DRY (names live in lib/shopTabs.js).
// RULES: the active tab is marked (aria-current and a thick orange line); tabs are big enough for a thumb.
// HOW TO USE: <ShopTabs slug={slug} active={tab} />
// REUSE IN FUTURE PROJECTS: a salon app: Services / About / Contact; a school app: Fees / News / Contact.
// WHEN SOMETHING GOES WRONG: no tab highlighted -> `active` is not one of shop, about, contact.
// =============================================================================
import Link from 'next/link';

import { SHOP_TABS, shopTabHref } from '../../lib/shopTabs';

export default function ShopTabs({ slug, active = 'shop' }) {
  return (
    // (shop header) the signs now sit in the navy header colour: white words, an orange line under the one you are on,
    // and the same orange line (with a soft lighter background) when you hover another. Real life: the brass sign rail
    // above a shop door.
    <nav aria-label="Shop sections" className="bg-brand-navy">
      <ul className="mx-auto flex max-w-5xl justify-center px-4">
        {SHOP_TABS.map((t) => {
          const on = t.key === active;
          return (
            <li key={t.key} className="flex-1 sm:flex-none">
              <Link
                href={shopTabHref(slug, t.key)}
                aria-current={on ? 'page' : undefined}
                className={`block border-b-[3px] px-5 py-2.5 text-center text-base text-white transition-colors ${
                  on ? 'border-brand-orange font-bold' : 'border-transparent font-medium text-white/90 hover:border-brand-orange hover:bg-white/10 hover:text-white'
                }`}
              >
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
