// =============================================================================
// FILE: apps/web/src/components/shop/ShopStickyBar.js   (Week 30 Day 3, About and Contact page)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/components/shop/ShopStickyBar.md   its guide
//   apps/web/src/app/shop/[slug]/page.js                 puts the tabs, search and chips inside it
//   apps/web/src/components/shop/ShopTabs.js             the Shop, About, Contact signs (passed in as tabs)
//   apps/web/src/components/shop/ShopSearchArea.js       the search box and the chip rows (passed in)
//   apps/web/src/hooks/useHideOnScrollDown.js            (no longer used here; kept for a possible slide-away bar)
//
// WHY THIS FILE EXISTS: keeps the tabs and the search bar pinned to the top while you scroll the shelves, like the marketplace.
// WHY IMPORTANT: a shopper who has scrolled through 30 products can search or switch category without going back to the top.
// DANGER: it must be a direct child of the tall page wrapper, or "sticky" stops working. The chips are hidden on phones after you scroll, so the pinned bar does not fill the screen.
// WHAT IT SOLVES: Real life: the menu board that stays at the top of the shop window while you walk along the racks.
// SYSTEM DESIGN: component layer, server-safe (no browser state any more). Server page -> ShopStickyBar({ search, chips }) -> the pinned search box and category chips.
// SYSTEM DESIGN PRINCIPLE: thin client shell around server-rendered content; DRY (the same bar for the Shop and About pages).
// (history) For a while the whole bar slid away on the way down and returned on the way up; it now stays pinned (see below).
// RULES: only the search box and the category chips are pinned (tabs now live in the header). search shown when given. chips shown at the top of the page; once scrolled past 120px they hide on phones (sm and wider keep them).
// HOW TO USE: <ShopStickyBar tabs={<ShopTabs .../>} search={<ShopSearchBox .../>} chips={<ShopChipRows .../>} />
// REUSE IN FUTURE PROJECTS: any long listing page: pin a filter bar and collapse the extras on small screens.
// WHEN SOMETHING GOES WRONG: it scrolls away -> a parent has overflow set, or it is not a direct child of the page wrapper.
// =============================================================================
// (centred tabs) The bar now pins ONLY the search box and the category chips (the tabs live in the navy header and scroll
// away with it). It no longer slides away: it stays on screen while you scroll, so search is always one tap away.
// useHideOnScrollDown / lib/stickyBar.js are kept as files (not used here any more) in case a slide-away bar is wanted again.
// ShopStickyBar({ search, chips }): the pinned block. (Plain markup, no browser state, so it can stay a server component.)
export default function ShopStickyBar({ search = null, chips = null }) {
  return (
    // sticky top-0 = stays at the top of the screen; z-30 = above the product cards; the shadow shows it is floating.
    <div className="sticky top-0 z-30 bg-white shadow-sm">
      {search && <div className="mx-auto max-w-5xl px-4 pt-3">{search}</div>}
      {/* one row of category chips under the search box */}
      {chips && <div className="mx-auto max-w-5xl px-4 pb-3">{chips}</div>}
      {search && !chips && <div className="pb-3" />}
    </div>
  );
}
