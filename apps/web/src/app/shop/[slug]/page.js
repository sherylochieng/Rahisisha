// ═══════════════════════════════════════════════════════════
// FILE: apps/web/src/app/shop/[slug]/page.js
// ═══════════════════════════════════════════════════════════
//
// WHY THIS FILE EXISTS
//   This is the shop window: the public page a customer sees when they
//   open a shop's link (brio-hardware.rahisishabiashara.com). It shows the
//   shop's name and the products it is selling, with prices.
//
// WHY IMPORTANT
//   This is the page the owner shares on WhatsApp. It is the first thing
//   a customer sees, and the base the cart and checkout will grow from.
//
// DANGER (what breaks without it)
//   - The shop link opens the main Rahisisha landing page and the customer
//     never sees the shop.
//   - If this page ever called a private endpoint it would show private
//     data to strangers. It only uses publicApi.js.
//
// WHAT IT SOLVES
//   Shows { shop name, product grid, "More products" paging, a friendly
//   empty state, a not-found screen for unknown shops }.
//
// SYSTEM DESIGN PRINCIPLE
//   Server Component, public data only. The server asks the API and sends
//   finished HTML: fast on a cheap phone, and good for link previews.
//   Same paging idea as Orders: the page reads ?cursor= from the address
//   and shows a link to the next page, so no JavaScript is needed.
//
// RULES (never break these)
//   1. Use fetchStorefront only (public, no cookie). Never serverGet.
//   2. Validate the cursor shape before sending it on.
//   3. Show only what the API sends: name, description, price, photo address.
//   4. Prices go through formatKes. Never do money maths here.
//   5. A missing shop is notFound(), never a blank page.
//
// PRACTICAL EXAMPLES
//   brio-hardware.localhost:3001      -> proxy.js rewrites "/" to this page
//   localhost:3001/shop/brio-hardware -> the same page on the main address
//   ...?cursor=<bookmark>             -> the next page of products
//   localhost:3001/shop/nobody        -> the not-found screen
//
// DECISIONS
//   - (Week 30) A product with a photo shows it at the top of its card
//     (a plain img, lazy loaded). The whole photo is always visible: it is
//     FITTED inside a square (object-contain), never cropped, so a tall
//     dress or a wide bag is not cut off. A product WITHOUT a photo keeps
//     the coloured tile with the product's first letter, same square size,
//     so the grid stays even.
//   - (Week 30) Each card has an "Add" button (AddToBasket). Tapping it puts
//     the product in the customer's basket, which lives on THEIR phone
//     (lib/cart.js + CartProvider). A bar at the bottom (BasketBar) shows the
//     count and total and links to the checkout page. The page itself stays a
//     Server Component: only the small basket parts run in the browser.
//   - (Feature 3b, the product page) The card's picture and words are ONE LINK
//     to the product page (app/shop/[slug]/p/[id]): photo, name, "by <shop>"
//     and price. The description and the size tags moved to that page. Below
//     the link sits ONE button of the same size on every card (CardAction):
//     "Add" for a product with no sizes (a quick one-tap sale, with the small
//     - 1 + control once added), "Choose size" for a product with sizes (it
//     opens the product page, because a card button cannot ask "which size?"),
//     or "Sold out". The card photo is the 600 px version (photoUrl 'card').
//     The SizeChips file stays in the project, unused here.
//   - The page title is the shop's name, via generateMetadata, so a
//     WhatsApp link preview says "Brio Hardware".
//   - "Powered by Rahisisha Biashara" sits in a small footer.
//
// WHERE YOU WILL USE THIS IN FUTURE PROJECTS
//   Any "one page per customer" catalogue: a menu, a portfolio, a
//   property list.
//
// TRADEOFFS
//   + Simple and fast: the page itself is built on the server. Only the
//     basket parts (Add button, basket bar) are client JavaScript.
//   - No search or photo gallery yet (one photo per product).
//   - (4c-4a) Sold out and "few left" are shown, and the Add button is disabled for a
//     sold-out product, but sizes cannot be CHOSEN yet (Batch 5). The server does not
//     yet refuse a sold-out product at checkout either (Batch 4c-5).
//
// HOW TO USE
//   Nothing to call. Open /shop/<slug>, or a shop's own address.
//
// AI AUDIT NOTE
//   Written by AI at Sheryl's request (follow-up to Week 29 Day 4).
//   Declared in docs/AI_AUDIT_week_29_day4.md.
//
// ═══════════════════════════════════════════════════════════
// EXPLAINED PIECE BY PIECE (real life + where / when / how)
// ═══════════════════════════════════════════════════════════
//
// 1. CURSOR_PATTERN  =  "IS THIS BOOKMARK SHAPED LIKE OURS?"
//    Letters, numbers, - and _ only, up to 300 characters. Anything else
//    is ignored and the first page is shown.
//
// 2. getPage(params, searchParams)  =  "FETCH WHAT THIS VISIT ASKED FOR"
//    Next.js 16 gives params and searchParams as promises, so we await
//    them. Both generateMetadata and the page need the same answer.
//
// 3. generateMetadata  =  "THE SIGN OVER THE DOOR"
//    Sets the browser tab and link-preview title to the shop's name.
//
// 4. The header  =  "THE SHOP'S NAME BOARD"
//    A dark navy band with the name in the display font.
//
// 5. The grid  =  "THE SHELVES"
//    One card per product: the photo (or a letter tile when there is none),
//    the name, up to two lines of description, and the price in KES. 2 columns on a phone, 3 and 4
//    on larger screens.
//
//    (Week 30) p.image_url  =  "THE PICTURE IN THE SHOP WINDOW"
//    If the owner added a photo it is drawn at the top of the card. Real life:
//    a customer walking past decides from the picture, not the label. No photo
//    means the letter tile stays, like a plain price tag on the shelf.
//    aspect-square gives every picture the same square box, and object-contain
//    FITS the whole photo inside it without cutting or stretching (object-cover
//    would fill the box but crop the edges, which is what looked "zoomed in").
//    Real life: putting a whole dress on a hanger vs. only showing its middle.
//    loading="lazy" loads photos only when they scroll near, saving bundles.
//
// 6. The empty state  =  "NOTHING IN THE WINDOW YET"
//    Friendly words, not a blank screen.
//
// 7. "More products" link  =  "TURN THE PAGE"
//    Only shown when the API gave us a nextCursor.
//
// Batch 4a-2 additions (Week 30 Day 3): AISLE BUTTONS
// parseCategory  =  "IS THIS AISLE WORD SHAPED LIKE OURS?" (lib/shopParams.js)
//    Anything odd is ignored and the shopper sees All.
// <CategoryPills>  =  "THE AISLE SIGNS ABOVE THE SHELVES" All, Shoes, Beauty and
//    hair... Only aisles this shop really uses. The URL is the state
//    (?category=shoes), so the page can be shared on WhatsApp.
// shopHref(slug, {category, cursor})  =  ONE ADDRESS BUILDER, so "More products"
//    and "Back to the first products" keep the chosen aisle.
// Empty aisle  =  "Nothing in this category" with a hint to try All (an old link
//    to an aisle the shop no longer uses shows this, not an error).
//
// (Week 30 Day 3, Batch 4c-4a) STOCK ON THE SHELF
// <StockBadge label={p.stock_label} />  =  "THE STICKER ON THE PHOTO'S CORNER"
//    "Sold out" or "Few left". Nothing at all for a normal in-stock product.
//    The photo box got `relative` so the sticker can sit in its corner; a sold-out
//    photo is dimmed so the shelf looks closed.
// <SizeChips options={p.options} />  =  "THE SIZE TAGS UNDER THE NAME"
//    S, M, L ... crossed out when sold out, "Only 3 left" when low. Display only.
// <AddToBasket soldOut={...} />  =  "THE EMPTY-SHELF SIGN"
//    Disabled grey "Sold out" instead of the orange Add, when the whole product is gone.
//
// 8. (Week 30) <CartProvider slug={slug} shopName={shop.name}>  =  "THE SHARED BASKET ON THE COUNTER"
//    Wraps the whole page so every Add button and the basket bar look at the
//    SAME basket. The slug decides which shop's basket is loaded, so a customer
//    shopping at two shops never mixes them.
//
// 9. (Week 30) <AddToBasket product={p} />  =  "THE ADD BUTTON ON EACH SHELF"
//    Sits under the price on every card. One tap adds; after that it turns into
//    "- 2 +" so the amount can be changed in place. Real life: pointing at the
//    soda and saying "this one", then "make it two".
//
// 10. (Week 30) <BasketBar slug={slug} />  =  "THE PAY COUNTER AT THE FRONT"
//    Appears only when something is in the basket. Shows the count and the
//    total, and the orange Checkout button takes the customer to the payment page.
//    It is solid navy so it stands out from the white page.
//
// 11. (Week 30) <BasketLink slug={slug} />  =  "THE SIGN ABOVE THE KIOSK DOOR"
//    A small "Basket (2)" chip at the right of the navy header. A second way to
//    reach the checkout, at the spot a laptop user looks first (top right). It
//    draws nothing while the basket is empty.
// ═══════════════════════════════════════════════════════════
//
// UPDATE (Week 31 Day 4, Interest and visits)
//   Draws <TrackView> (apps/web/src/components/shop/TrackView.js) so a visit is counted once per shopper per day, and passes slug to ShopContactTab. Nothing was removed.

// (Week 31 Day 5, Open Graph) LINK PREVIEW CARD
//   generateMetadata now also returns the WhatsApp / Facebook / X card, built by
//   apps/web/src/lib/shareMeta.js (guide: apps/web/docs/src/lib/shareMeta.md).
//   The card shows the shop's name, one sentence and the Rahisisha picture. The browser tab title is unchanged.
//   Tested by apps/web/tests/shareWiring.test.mjs.
//   If the card is wrong: paste the link into the Facebook Sharing Debugger, which also clears WhatsApp's old copy.

import Link from 'next/link';
import { notFound } from 'next/navigation';

import { fetchStorefront } from '../../../lib/publicApi';
import { formatKes } from '../../../lib/format';
import EmptyState from '../../../components/shared/EmptyState';
// (Week 30) The basket: shared memory, the Add button and the bottom bar
import { CartProvider } from '../../../components/shop/CartProvider';
import BasketBar from '../../../components/shop/BasketBar';
import BasketLink from '../../../components/shop/BasketLink';
import OrdersLink from '../../../components/shop/OrdersLink';
import ShopFooter from '../../../components/shop/ShopFooter';
// (Week 30 Day 3, baskets) "You also have items from N other shops" reminder
import OtherBasketsNote from '../../../components/shop/OtherBasketsNote';
// (Week 30 Day 3, Batch 4c-4a) stock tags and size chips (labels only, from the API)
import StockBadge from '../../../components/shared/StockBadge';
// (Week 30 Day 3, Batch 4a-2) the aisle buttons and the shared address builder
import CategoryPills from '../../../components/shared/CategoryPills';
import { shopHref } from '../../../lib/shopHref';
import { shareMeta } from '../../../lib/shareMeta';   // (Week 31 Day 5) the link-preview card
import { productHref } from '../../../lib/productHref';
import { displayPrice } from '../../../lib/productPage';
import CardAction from '../../../components/shop/CardAction';
import { photoUrl } from '../../../lib/photoUrl';
import { parseCategory, parseSearch, parseSort, parseTab } from '../../../lib/shopParams';
// (Shop profile) tabs, the marketplace-style search area and the shared product card
import ShopTabs from '../../../components/shop/ShopTabs';
import ShopSearchArea, { ShopSearchBox, ShopCategoryChips, ShopSortChips } from '../../../components/shop/ShopSearchArea';
import ShopStickyBar from '../../../components/shop/ShopStickyBar';
import ShopShareButton from '../../../components/shop/ShopShareButton';
import { toCategoryCards } from '../../../lib/shopFeatured';
import { tidyLine } from '../../../lib/tidyText';
import ShopAbout from '../../../components/shop/ShopAbout';
import ShopContactTab from '../../../components/shop/ShopContactTab';
import TrackView from '../../../components/shop/TrackView';   // (Week 31 Day 4, Interest and visits) counts one visit per shopper per day
import ProductCard from '../../../components/market/ProductCard';
import { toShopCard } from '../../../lib/shopCard';

// Same shape rule as the Orders page: only characters our bookmarks use
const CURSOR_PATTERN = /^[A-Za-z0-9_-]{1,300}$/;


// Read the address word and the bookmark, then ask the API once
async function getPage(params, searchParams) {
  const { slug } = await params;
  const { cursor, category, q, sort, tab } = await searchParams;
  const safeCursor =
    typeof cursor === 'string' && CURSOR_PATTERN.test(cursor) ? cursor : null;

  // (Batch 4a-2) which aisle the shopper chose (null = All)
  const safeCategory = parseCategory(category);

  // (Shop profile) the search words, the sort and the tab, each read safely from the address
  const safeQ = parseSearch(q);
  const safeSort = parseSort(sort);
  const safeTab = parseTab(tab);

  // (About and Contact page) the About section also wants the shop's biggest aisles with a cover photo
  const page = await fetchStorefront(slug, safeCursor, safeCategory, { q: safeQ, sort: safeSort, featured: safeTab === 'about' });
  return { slug, cursor: safeCursor, category: safeCategory, q: safeQ, sort: safeSort, tab: safeTab, page };
}

// The browser tab and link-preview title: the shop's name
export async function generateMetadata({ params, searchParams }) {
  const { slug, page } = await getPage(params, searchParams);
  if (!page) return { title: 'Shop not found' };
  const description = `Shop online with ${page.shop.name}. Pay with M-Pesa.`;
  return {
    title: page.shop.name,
    description,
    // (Week 31 Day 5) The WhatsApp card says the shop's name. The address has no filters, so every share of the shop points at the plain shop page.
    ...shareMeta({ title: page.shop.name, description, path: shopHref(slug) }),
  };
}

export default async function ShopPage({ params, searchParams }) {
  const { slug, cursor, category, q, sort, tab, page } = await getPage(params, searchParams);

  // Unknown or closed shop: the not-found screen
  if (!page) notFound();

  const { shop, products, categories, nextCursor } = page;

  return (
    // (Week 30) CartProvider shares ONE basket with every Add button and the
    // basket bar below. It is a client part inside this server page.
    <CartProvider slug={slug}>
      {/* (Week 31 Day 4) draws nothing; counts this visit once a day for the Interest and visits report. */}
      <TrackView slug={slug} events={[{ kind: 'visit' }]} />
    <div className="min-h-screen bg-gray-50 flex flex-col">

      {/* THE SHOP'S NAME BOARD */}
      <header className="bg-brand-navy text-white">
        {/* (Week 30) flex + justify-between: the shop's name on the left, the
            Basket chip on the right. min-w-0 lets a long shop name wrap
            instead of pushing the chip off the screen. */}
        {/* (shop header) A shorter board (less padding, town and description on one line). The Shop, About and Contact
            signs sit right under it in the same navy (see the pinned bar below). */}
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 pb-3 pt-4 sm:pt-5">
          <div className="min-w-0">
            <h1 className="font-display text-2xl sm:text-3xl font-bold">{shop.name}</h1>
            {/* (shop header) the tagline is back: it says what the shop is for */}
            <p className="mt-1 text-sm text-gray-300">Shop online. Pay with M-Pesa.</p>
            {/* (Batch 4b) the shop's business card: town and one line, only when filled in.
                (shop header) they now share ONE line ("Kitengela · Dresses and shoes") to keep the header short. */}
            {(shop.town || shop.description) && (
              <p className="mt-0.5 max-w-xl text-sm text-gray-200">
                {[tidyLine(shop.town), tidyLine(shop.description)].filter(Boolean).join(' · ')}
              </p>
            )}
          </div>
          {/* (Week 30) The Basket chip. Shows only when the basket has items. */}
          {/* (Batch 1) The header holds Orders; the basket lives in the bar at the bottom. BasketLink is kept as a file but no longer drawn. */}
          {/* (shop header) Share (copies or shares the shop link) and Orders, side by side */}
          {/* (shop header) stacked: Share above Orders, each with its word beside the icon */}
          <div className="flex shrink-0 flex-col gap-1.5">
            <ShopShareButton slug={slug} name={shop.name} />
            <OrdersLink slug={slug} variant="row" />
          </div>
        </div>
        {/* (centred tabs) THE SIGNS: Shop, About, Contact, centred in the navy header. They scroll away with the header. */}
        <ShopTabs slug={slug} active={tab} />
      </header>

      {/* (centred tabs) THE PINNED BAR (Shop tab only): just the search box and the category chips. They stay at the top
          while you scroll, so search and categories are always one tap away. The sort chips scroll with the page. */}
      {tab === 'shop' && (
        <ShopStickyBar
          search={<ShopSearchBox slug={slug} categories={categories} q={q} sort={sort} category={category} />}
          chips={<ShopCategoryChips slug={slug} categories={categories} q={q} sort={sort} category={category} />}
        />
      )}

      {/* (Week 30 Day 3, baskets) a reminder when other shops have baskets waiting; draws nothing otherwise */}
      <OtherBasketsNote slug={slug} />

      {/* THE SHELVES */}
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:py-8">
        {/* (Shop profile) ABOUT and CONTACT are their own tabs; the Shop tab is the shelves below. */}
        {/* (About and Contact page) ONE page, two sections: About (with the aisle cards) then Contact. The Contact sign
            jumps straight to the Contact section (#contact). */}
        {tab === 'about' && (
          <div className="space-y-5">
            <ShopAbout shop={shop} slug={slug} cards={toCategoryCards(slug, page.featured)} />
            <ShopContactTab shop={shop} slug={slug} />
          </div>
        )}

        {tab === 'shop' && (
          <>
            {/* (Shop profile) THE SEARCH AREA, the marketplace look for this one shop: the search bar with its
                category dropdown, the sort chips and the category chips. This replaces the old row of
                category pills (CategoryPills.js is kept as a file). */}
            {/* (centred tabs) the search box and category chips live in the pinned bar above; the sort chips are here. */}
            <div className="mb-4"><ShopSortChips slug={slug} q={q} sort={sort} category={category} /></div>

            {products.length === 0 ? (
              <EmptyState
                title={cursor ? 'No more products' : q ? 'No products found' : category ? 'Nothing in this category' : 'Nothing for sale yet'}
                message={
                  cursor
                    ? 'You have seen everything this shop has.'
                    : q
                      ? `Nothing in this shop matches "${q}". Try another word.`
                      : category
                        ? 'This shop has nothing in this category right now. Try All.'
                        : 'This shop has not added products yet. Please check back soon.'
                }
              />
            ) : (
              /* (Shop profile) THE SHELVES: the same card as the marketplace, with the whole photo shown (tall frame),
                 no shop name (the whole page is this shop) and the Add / Choose size / Sold out button under it.
                 (Feature 3b) The button sits BELOW the link, not inside it: a button inside a link is not allowed in
                 HTML, and a tap on "Add" must not also open the product page. CardAction decides which button,
                 from the product's sizes. */
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
                {products.map((p) => (
                  <li key={p.id} className="flex">
                    <div className="flex w-full flex-col">
                      <ProductCard
                        card={toShopCard(slug, p)}
                        photo="tall"
                        showShop={false}
                        action={<CardAction slug={slug} product={p} />}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}

            {/* TURN THE PAGE (keeps the search, the sort and the category) */}
            {(nextCursor || cursor) && (
              <div className="mt-6 flex flex-wrap items-center justify-center gap-4 text-sm">
                {cursor && (
                  <Link href={shopHref(slug, { category, q, sort })} className="text-gray-600 underline">
                    Back to the first products
                  </Link>
                )}
                {nextCursor && (
                  <Link
                    href={shopHref(slug, { category, cursor: nextCursor, q, sort })}
                    className="rounded-lg bg-brand-orange px-4 py-2 font-semibold text-white hover:bg-brand-orange-dark"
                  >
                    More products
                  </Link>
                )}
              </div>
            )}
          </>
        )}
      </main>

      {/* (single-shop flow) readable footer with "Open your own shop"; clears the basket bar */}
      <ShopFooter />

      {/* (Week 30) The bar at the bottom: count, total and Checkout.
          It shows nothing while the basket is empty. */}
      <BasketBar slug={slug} />
    </div>
    </CartProvider>
  );
}