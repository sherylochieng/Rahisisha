// =============================================================================
// FILE: apps/web/src/components/shop/ShopSearchArea.js   (Week 30 Day 3, shop profile)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/components/shop/ShopSearchArea.md  its guide
//   apps/web/src/components/market/SearchBar.js          the marketplace search bar, reused with this shop's address
//   apps/web/src/components/market/ChipPicker.js         the category chips, reused
//   apps/web/src/lib/shopTabs.js                         SORT_CHIPS, sortChipHref, categoryChipHref
//   apps/web/src/lib/chipPicker.js                       chipClass: the chip look
//   apps/web/src/app/shop/[slug]/page.js                 draws it at the top of the Shop tab
//
// WHY THIS FILE EXISTS: the marketplace-style search area for ONE shop: the bar with its category dropdown and orange button, the sort chips and the category chips.
// WHY IMPORTANT: a shopper in a shop of 200 products finds "blue dress" in one tap.
// DANGER: if the addresses it writes dropped the search or sort, tapping a chip would forget what the shopper typed.
// WHAT IT SOLVES: Real life: asking the shopkeeper "do you have a red top, and what is your cheapest?"
// SYSTEM DESIGN: component layer. Shop page -> THIS -> SearchBar (live search to /shop/<slug>) and links. It never fetches: the page re-reads the address and asks the API.
// SYSTEM DESIGN PRINCIPLE: DRY (marketplace parts reused, not copied), separation of concerns.
// RULES: searching and sorting start again from the first page (no bookmark).
// HOW TO USE: <ShopSearchArea slug={slug} categories={categories} q={q} sort={sort} category={category} />
// REUSE IN FUTURE PROJECTS: a salon app: search one salon's services by price.
// WHEN SOMETHING GOES WRONG: chips do nothing -> the address words (q, sort, category) differ from what the page reads.
// =============================================================================
import Link from 'next/link';

import SearchBar from '../market/SearchBar';
import ChipPicker from '../market/ChipPicker';
import { chipClass } from '../../lib/chipPicker';
import { SORT_CHIPS, categoryChipHref, sortChipHref } from '../../lib/shopTabs';

// (About and Contact page) The search area is now two pieces so the sticky bar can pin the search box and let the
// chip rows tuck away on phones: ShopSearchBox (the search bar) and ShopChipRows (sort chips + category chips).
// The default export still draws both together, exactly as before, so nothing that used it breaks.

// ShopSearchBox: the marketplace search bar, pointed at THIS shop. live = results update as you type.
export function ShopSearchBox({ slug, categories = [], q = null, sort = 'newest', category = null }) {
  return (
    <SearchBar
      categories={categories}
      defaultQ={q || ''}
      defaultCategory={category || ''}
      action={`/shop/${slug}`}
      placeholder="Search this shop"
      live
      baseParams={{ category, sort: sort === 'newest' ? null : sort }}
    />
  );
}

// (centred tabs) ShopSortChips and ShopCategoryChips are separate so the pinned bar can keep the CATEGORY chips on screen
// while the sort chips scroll away with the page (a pinned bar with both is too tall on a phone).
// ShopSortChips: Newest, Price low to high, Price high to low.
export function ShopSortChips({ slug, q = null, sort = 'newest', category = null }) {
  return (
    <nav aria-label="Sort products" className="flex gap-2 overflow-x-auto pb-0.5">
      {SORT_CHIPS.map((c) => (
        <Link
          key={c.key}
          href={sortChipHref(slug, c.key, { category, q })}
          aria-current={sort === c.key ? 'true' : undefined}
          className={chipClass(sort === c.key)}
        >
          {c.label}
        </Link>
      ))}
    </nav>
  );
}

// ShopCategoryChips: All plus the categories this shop uses (each remembers the search and the sort).
export function ShopCategoryChips({ slug, categories = [], q = null, sort = 'newest', category = null }) {
  const items = categories.map((c) => ({
    key: c.slug,
    label: c.name,
    href: categoryChipHref(slug, c.slug, { q, sort }),
  }));
  return (
    <ChipPicker
      items={items}
      selectedKey={category || ''}
      max={6}
      noun="categories"
      showCount={false}
      allChip={{ label: 'All', href: categoryChipHref(slug, null, { q, sort }) }}
    />
  );
}

// ShopChipRows: both together (kept as before).
export function ShopChipRows(props) {
  return (
    <div>
      <div className="mt-3"><ShopSortChips {...props} /></div>
      <ShopCategoryChips {...props} />
    </div>
  );
}

// The old single piece: both together.
export default function ShopSearchArea(props) {
  return (
    <section aria-label="Search this shop" className="mb-4">
      <ShopSearchBox {...props} />
      <ShopChipRows {...props} />
    </section>
  );
}
