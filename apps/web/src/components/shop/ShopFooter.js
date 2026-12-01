// =============================================================================
// FILE: apps/web/src/components/shop/ShopFooter.js   (single-shop flow)
// =============================================================================
// RELATED FILES
//   - apps/web/docs/src/components/shop/ShopFooter.md      its guide
//   - apps/web/src/app/shop/[slug]/page.js                  shop page footer
//   - apps/web/src/app/shop/[slug]/p/[id]/page.js           product page footer
//   - apps/web/src/app/shop/[slug]/checkout/page.js         checkout footer
//   - apps/web/src/app/shop/[slug]/orders/page.js           orders page footer
//   - apps/web/src/app/sell/page.js                         where "Open your own shop" leads
//
// WHY THIS FILE EXISTS: one footer for every shop page, readable, never hidden by a fixed bar.
// WHY IMPORTANT: the footer was small light-grey text and the product and checkout bars covered it.
// DANGER: remove the bottom room and the footer hides behind the Pay or Buy bar again.
// WHAT IT SOLVES: Real life: the shop's door sign stays readable even when a counter blocks the floor.
// SYSTEM DESIGN: component layer, no state. Page -> ShopFooter. Report this shop joins it later,
//   next to "Powered by".
// SYSTEM DESIGN PRINCIPLE: DRY (one footer), single source of truth for footer wording.
// RULES: `clearBar` 'always' = room for a bar on every screen; 'mobile' = phones only; none = normal.
// HOW TO USE: <ShopFooter clearBar="mobile" />
// REUSE IN FUTURE PROJECTS: any white-label storefront: change the link and wording.
// WHEN SOMETHING GOES WRONG: footer hidden -> wrong clearBar value for that page.
// =============================================================================
import Link from 'next/link';

// Extra bottom room so a fixed bar never sits on top of the footer.
const ROOM = { always: 'pb-28', mobile: 'pb-28 md:pb-8', none: 'pb-8' };

export default function ShopFooter({ clearBar = 'none' }) {
  return (
    <footer className={`px-4 pt-6 text-center text-sm text-gray-600 ${ROOM[clearBar] || ROOM.none}`}>
      <p>
        Powered by <span className="font-semibold text-brand-navy">Rahisisha Biashara</span>
      </p>
      <p className="mt-1">
        <Link href="/sell" className="font-semibold text-brand-navy underline hover:text-brand-orange-dark">
          Open your own shop
        </Link>
      </p>
    </footer>
  );
}
