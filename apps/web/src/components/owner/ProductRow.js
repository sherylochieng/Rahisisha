// =============================================================================
// FILE: apps/web/src/components/owner/ProductRow.js   (Week 30 Day 3, Products page, step 2b)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/components/owner/ProductRow.md  (its guide)
//   apps/web/src/lib/productsView.js  (rowView, visibilityBody, marketplaceBody)
//   apps/web/src/lib/shareLinks.js  (buyer address and WhatsApp text)
//   apps/web/src/hooks/useProductSwitch.js  (the two switches)
//   apps/web/src/hooks/useQuickStock.js  (stock panel)
//   apps/web/src/hooks/useCopyLink.js  (copy link)
//   apps/web/src/components/shared/ToggleSwitch.js  (drawing of a switch)
//   apps/web/src/components/owner/StockPanel.js  (panel)
//   apps/web/src/components/owner/DeleteProductButton.js  (Delete)
//   apps/web/src/components/owner/buttonStyles.js  (button look)
//   apps/web/src/app/(authed)/products/page.js  (draws the rows)
//   apps/web/src/components/owner/ProductAttentionStrip.js  (the warning band across the top of a card)
//   apps/web/src/lib/productAttention.js  (attentionFor(): decides which warning a card gets)
//
// WHY THIS FILE EXISTS
//   One row of the Products page: photo, name, price, code, category, stock tag, the two switches, six equal buttons and the quick stock panel.
//
// WHY IMPORTANT
//   This row is where the owner runs the shop day to day: hide a product, restock, share it on WhatsApp, open it as a buyer sees it.
//
// DANGER
//   1. A hidden product must not be shareable (no public page, buyers would get a dead link).
//   2. Switch results must match the server: after every save the page refreshes.
//   3. The Delete button keeps its two-step confirmation.
//
// WHAT IT SOLVES
//   Real life: you switch Visible to buyers on; Share on WhatsApp turns orange at once, you tap it and the buyer link opens WhatsApp.
//
// SYSTEM DESIGN
//   Layer: client component. Flow: page.js -> ProductRow -> hooks (useProductSwitch x2, useQuickStock, useCopyLink) -> api -> API routes -> Postgres.
//   In: product, shopUrl, shopName, slug. Out: a list item. Must never: contain rules (rowView decides words and permissions). Scale: 20 rows per page.
//
// SYSTEM DESIGN PRINCIPLE
//   Thin shell over a pure rulebook (rowView), hooks for behaviour, shared buttons and switch for look (DRY).
//
// RULES
//   1. Photo and name open Edit. 2. Visible = status active/draft only (no schema change). 3. The marketplace switch saves list_in_marketplace and its help text is honest ("when the marketplace opens"). 4. View as buyer opens the shop's own address in a new tab.
//
// WHY IT IS USED
//   Every row of /products.
//
// PRACTICAL EXAMPLE
//   <ProductRow product={p} shopUrl={shopUrl} shopName={name} slug={slug} />
//
// DECISIONS
//   - rowView gets the OPTIMISTIC switch values so Share enables the moment Visible is switched on.
//   - Links not router pushes for Edit, so a long-press or new tab works.
//   - Share and View as buyer are <span aria-disabled> when not allowed, so nobody taps a dead link.
//   - Each product is its own white card with a small gap between cards (the page's list uses space-y-4), so one product is easy to tell from the next.
//
// WHERE USED
//   app/(authed)/products/page.js (one per product).
//
// TRADEOFFS
//   + Everything on one line. - Many hooks per row (cheap; 20 rows per page).
//
// HOW TO USE
//     <ProductRow product={product} shopUrl={shopUrl} shopName="Brio" slug="brio" />
//
// REUSE IN FUTURE PROJECTS
//   (a) A salon: a service row with Active switch, Book link and Share. (b) A farm app: a produce row with Stock panel and Share. Copy ProductRow with its hooks and rowView; swap the field names.
//
// WHEN SOMETHING GOES WRONG
//   - Share buttons grey on a visible product: shopUrl is null (check ROOT_DOMAIN) or the slug is unsafe.
//   - Switch jumps back with a red sentence: the save failed (offline or the API refused).
//   - Numbers look old after a save: router.refresh was not called (onSaved).
//   - Buttons uneven: someone added classes beside BTN.
//
// UPDATE (Week 30 Day 5, products page revamp, batch A): nothing was removed, three things were added.
//   1. NUMBER: a new prop `number` (1, 2, 3 ... counted by the page) draws a small peach circle before the photo.
//      The numbers count the cards on THIS page; page two starts again at 1 (the list loads page by page).
//   2. WARNING STRIP: attentionFor(view) may return a warning (sold out, running low, no stock count, hidden). It is drawn
//      across the top of the card by ProductAttentionStrip. Its button opens the stock panel (Restock / Count stock) or flips
//      the Visible switch (Show it). It reads the LIVE view, so it disappears the moment the owner fixes the problem.
//   3. OUTLINE: a red or orange outline on cards that have a strip (grey strips keep the normal outline).
//   Real life: Kitenge dress has 2 left. Its card is number 1, has an orange outline and a band "Running low: 2 in stock [Restock]".
//
// =============================================================================
// EXPLAINED PIECE BY PIECE
//   visible / marketplace = THE TWO SWITCHES (each saves itself).
//   quick                 = THE UPDATE STOCK PANEL STATE.
//   copy                  = THE COPY LINK STATE.
//   view = rowView(...)   = THE WORDS AND PERMISSIONS RIGHT NOW.
//   attention             = (Week 30 Day 5) THE ONE WARNING THIS CARD DESERVES RIGHT NOW (or none).
//   url / canShare        = THE BUYER ADDRESS, AND MAY WE SHARE IT.
//   buttons               = SIX EQUAL BUTTONS.
// =============================================================================


'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { api } from '../../lib/api';
import { formatKes } from '../../lib/format';
import { photoUrl } from '../../lib/photoUrl';
import { rowView, visibilityBody, marketplaceBody } from '../../lib/productsView';
import { attentionFor } from '../../lib/productAttention';
import { productShareUrl, productShareText, whatsappHref } from '../../lib/shareLinks';
import { useCopyLink } from '../../hooks/useCopyLink';
import { useProductSwitch } from '../../hooks/useProductSwitch';
import { useQuickStock } from '../../hooks/useQuickStock';
import ToggleSwitch from '../shared/ToggleSwitch';
import DeleteProductButton from './DeleteProductButton';
import StockPanel from './StockPanel';
import ProductAttentionStrip from './ProductAttentionStrip';
import { buttonClass, BTN } from './buttonStyles';

// The little colour tags for the stock word (same colours as the rest of the app).
const STOCK_TONES = {
  ok: 'bg-green-100 text-green-700',
  low: 'bg-brand-cream text-brand-orange-dark',
  out: 'bg-gray-200 text-gray-700',
  none: 'bg-gray-100 text-gray-600',
};

// ProductRow: one product in the owner's list: photo, words, two switches, six equal buttons,
// and the quick stock panel.
//   product   one item of GET /products
//   shopUrl   the shop's public address (or null)   shopName  the shop's name   slug  the shop word
// number (Week 30 Day 5): the card's place in the list on this page (1, 2, 3 ...). Optional: no number, no circle.
export default function ProductRow({ product, shopUrl, shopName, slug, number = null }) {
  const router = useRouter();
  // After any save, ask the server for the page again so the numbers and pills are true.
  const refresh = () => router.refresh();

  // Switch 1: visible to buyers = status active <-> draft. Switch 2: the marketplace flag.
  const visible = useProductSwitch({
    initialOn: product.status === 'active',
    save: (on) => api.updateProduct(product.id, visibilityBody(on)),
    onSaved: refresh,
  });
  const marketplace = useProductSwitch({
    initialOn: Boolean(product.list_in_marketplace),
    save: (on) => api.updateProduct(product.id, marketplaceBody(on)),
    onSaved: refresh,
  });
  const quick = useQuickStock({ productId: product.id, onSaved: refresh });
  const copy = useCopyLink();

  // The words and permissions, worked out from what the switches show NOW (so Share turns on
  // the moment the owner switches Visible on, before the server answers).
  const view = rowView({
    ...product,
    status: visible.on ? 'active' : product.status === 'active' ? 'draft' : product.status,
    list_in_marketplace: marketplace.on,
  });

  // (Week 30 Day 5) The one warning this card deserves, from the LIVE view (so it follows the switches), or null.
  // Real life: Visible switched on -> the grey "Hidden from buyers" band vanishes at once.
  const attention = attentionFor(view);
  // Outline colour by warning: red = sold out, orange = needs a stock action, otherwise the normal light outline.
  const outline = attention && attention.tone === 'red'
    ? 'border-red-300'
    : attention && attention.tone === 'orange'
      ? 'border-brand-orange'
      : 'border-gray-100';

  // The buyer's address for this product, or null when the shop address is unknown.
  const url = productShareUrl({ shopUrl, slug, productId: product.id });
  const canShare = view.canShare && Boolean(url);
  const counted = view.stock.tone !== 'none';
  const visLabelId = `vis-${product.id}`;
  const mktLabelId = `mkt-${product.id}`;

  return (
    <li className={`overflow-hidden rounded-2xl border bg-white shadow-sm ${outline}`}>
      {/* (Week 30 Day 5) THE WARNING STRIP: the band across the top. onAction: "Show it" flips the Visible switch,
          "Restock" / "Count stock" open the stock panel (the same one the Update stock button opens). */}
      {attention && (
        <ProductAttentionStrip
          attention={attention}
          busy={attention.action === 'visible' ? visible.busy : false}
          open={quick.open}
          onAction={attention.action === 'visible' ? visible.toggle : quick.toggle}
        />
      )}

      <div className="flex flex-wrap items-start gap-4 p-4">
        {/* Photo + words: tapping them opens the Edit page. */}
        <Link
          href={`/products/${product.id}/edit`}
          aria-label={`Edit ${product.name}`}
          className="flex min-w-[300px] flex-1 items-start gap-3 text-left"
        >
          {/* (Week 30 Day 5) THE NUMBER: a small peach circle. aria-hidden because the card's own name already
              says which product it is; the number is a visual helper ("look at number 4"). */}
          {number !== null && (
            <span
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-orange-100 text-xs font-bold text-orange-800"
              aria-hidden="true"
            >
              {number}
            </span>
          )}
          {product.image_url ? (
            // Plain <img>: the picture lives on Cloudinary.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={photoUrl(product.image_url, 'thumb')}
              alt=""
              loading="lazy"
              className="h-12 w-12 shrink-0 rounded-lg border border-gray-200 object-cover"
            />
          ) : (
            <span className="h-12 w-12 shrink-0 rounded-lg bg-gray-100" aria-hidden="true" />
          )}
          <span className="flex min-w-0 flex-col gap-1">
            <span className="break-words text-sm font-semibold text-brand-navy">{product.name}</span>
            <span className="text-xs text-gray-500">
              {formatKes(product.price_cents)}
              <span className="mx-1.5 text-gray-300">|</span>
              SKU: {product.sku || '—'}
            </span>
            <span>
              {product.category_name ? (
                <span className="rounded bg-brand-cream px-2 py-0.5 text-xs text-brand-navy">{product.category_name}</span>
              ) : (
                <span className="text-xs text-gray-400">No category</span>
              )}
            </span>
            <span className="flex flex-wrap items-center gap-2 text-xs text-gray-600">
              <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${STOCK_TONES[view.stock.tone]}`}>
                {view.stock.word}
              </span>
              <span>{view.stock.detail}</span>
            </span>
          </span>
        </Link>

        {/* The two switches, each with its words and one line of help. */}
        <div className="flex flex-col items-end gap-3">
          <div className="flex flex-col items-end gap-1">
            <div className="flex items-center gap-2">
              <span id={visLabelId} className={`text-xs font-medium ${visible.on ? 'text-green-700' : 'text-gray-500'}`}>
                {view.visibleWord}
              </span>
              <ToggleSwitch on={visible.on} busy={visible.busy} onToggle={visible.toggle} labelId={visLabelId} />
            </div>
            <span className="max-w-[230px] text-right text-xs text-gray-400">{view.visibleHelp}</span>
            {visible.error && <span role="alert" className="max-w-[230px] text-right text-xs text-red-600">{visible.error}</span>}
          </div>
          <div className="flex flex-col items-end gap-1">
            <div className="flex items-center gap-2">
              <span id={mktLabelId} className={`text-xs font-medium ${marketplace.on ? 'text-green-700' : 'text-gray-500'}`}>
                {view.marketplaceWord}
              </span>
              <ToggleSwitch on={marketplace.on} busy={marketplace.busy} onToggle={marketplace.toggle} labelId={mktLabelId} />
            </div>
            <span className="max-w-[230px] text-right text-xs text-gray-400">{view.marketplaceHelp}</span>
            {marketplace.error && <span role="alert" className="max-w-[230px] text-right text-xs text-red-600">{marketplace.error}</span>}
          </div>
        </div>
      </div>

      {/* The six buttons, all the same size (BTN in buttonStyles.js). */}
      <div className="flex flex-wrap items-center gap-2 px-4 pb-4">
        <button
          type="button"
          onClick={quick.toggle}
          aria-expanded={quick.open}
          className={BTN.dark}
        >
          {counted ? 'Update stock' : 'Count stock'}
        </button>
        <Link href={`/products/${product.id}/edit`} className={BTN.neutral} aria-label={`Edit ${product.name}`}>
          Edit
        </Link>
        <button
          type="button"
          disabled={!canShare}
          onClick={() => copy.copy(url)}
          className={buttonClass('neutral', canShare)}
        >
          Copy link
        </button>
        {canShare ? (
          <a
            href={whatsappHref(productShareText({ name: product.name, shopName, url }))}
            target="_blank"
            rel="noopener noreferrer"
            className={BTN.primary}
          >
            Share on WhatsApp
          </a>
        ) : (
          <span aria-disabled="true" className={BTN.off}>Share on WhatsApp</span>
        )}
        {canShare ? (
          <a href={url} target="_blank" rel="noopener noreferrer" className={BTN.neutral}>
            View as buyer
          </a>
        ) : (
          <span aria-disabled="true" className={BTN.off}>View as buyer</span>
        )}
        <DeleteProductButton productId={product.id} productName={product.name} buttonClassName={BTN.danger} />
      </div>

      {!canShare && view.shareHelp && <p className="px-4 pb-3 text-xs text-gray-500">{view.shareHelp}</p>}
      <p role="status" className="px-4 text-xs text-green-700 empty:hidden">{copy.message}</p>

      {quick.open && <StockPanel product={product} quick={quick} counted={counted} />}
    </li>
  );
}
