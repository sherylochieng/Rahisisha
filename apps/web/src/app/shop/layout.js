// =============================================================================
// FILE: apps/web/src/app/shop/layout.js   (Week 30 Day 3, shop profile)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/app/shop/layout.md                its guide
//   apps/web/src/app/(market)/layout.js                 loads the same icon font for the marketplace
//   apps/web/src/components/market/SearchBar.js         uses the icons on a shop page too
//
// WHY THIS FILE EXISTS: shop pages now reuse marketplace parts (search bar, cards) that draw Tabler icons, and the icon font was only loaded for the marketplace.
// WHY IMPORTANT: without it the search magnifier and the pin icons are blank on every shop page.
// DANGER: none beyond a few extra kilobytes of CSS on shop pages.
// WHAT IT SOLVES: Real life: the same signs on every street of the mall.
// SYSTEM DESIGN: a pass-through layout (it draws its children unchanged). Route /shop/** -> THIS -> page.
// SYSTEM DESIGN PRINCIPLE: DRY: one stylesheet import per route group.
// HOW TO USE: nothing to call; Next.js applies it to every page under /shop.
// REUSE IN FUTURE PROJECTS: any route group that needs a stylesheet its sibling groups do not.
// WHEN SOMETHING GOES WRONG: icons missing on a shop page -> this file was removed or the package is not installed.
// =============================================================================
import '@tabler/icons-webfont/dist/tabler-icons.min.css';

export default function ShopLayout({ children }) {
  return children;
}
