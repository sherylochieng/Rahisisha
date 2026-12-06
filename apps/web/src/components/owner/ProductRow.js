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
//
//
// UPDATE (6 Dec, Products page on the shared UI kit, Option A): the card is rebuilt on the shared parts (ListCard, ProductThumb,
//   THEME, STATUS_TONES) with the five columns of PRODUCTS_GRID. Three buttons now: Update stock / Count stock (opens
//   ProductStockPanel, the same Add / Reduce / Count panel as the Stock page), Edit, and More (opens ProductMorePanel: Copy link,
//   Share on WhatsApp, View as buyer, Delete and the two help lines). The old quick-stock panel (useQuickStock + StockPanel) is no
//   longer used here, because stock changes must go through the reasoned Add / Reduce / Count routes. The small number circle was
//   dropped (the grey title bar now explains the columns). Switches, hooks and the warning strip are unchanged.
//   RELATED FILES added: ProductStockPanel.js, ProductMorePanel.js, apps/web/src/lib/productsColumns.js, shared/ListCard.js.

'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

import { api } from '../../lib/api';
import { formatKes } from '../../lib/format';
import { rowView, visibilityBody, marketplaceBody } from '../../lib/productsView';
import { attentionFor } from '../../lib/productAttention';
import { productShareUrl } from '../../lib/shareLinks';
import { PRODUCTS_GRID } from '../../lib/productsColumns'; // (6 Dec) the grid shared with the grey title bar
import { THEME, STATUS_TONES } from '../../lib/theme'; // (6 Dec) the shared Orders-style recipes
import { useCopyLink } from '../../hooks/useCopyLink';
import { useProductSwitch } from '../../hooks/useProductSwitch';
import ToggleSwitch from '../shared/ToggleSwitch';
import ListCard from '../shared/ListCard';
import ProductThumb from '../shared/ProductThumb';
import ProductAttentionStrip from './ProductAttentionStrip';
import ProductStockPanel from './ProductStockPanel';
import ProductMorePanel from './ProductMorePanel';
import { buttonClass } from './buttonStyles';

// ProductRow: one product in the owner's list: photo and name, price, stock tag, two switches, three buttons,
// and the blue panel under the card when Update stock / Count stock / More is open.
//   product   one item of GET /products
//   shopUrl   the shop's public address (or null)   shopName  the shop's name   slug  the shop word
export default function ProductRow({ product, shopUrl, shopName, slug }) {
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
  const copy = useCopyLink();

  // Which blue panel is open under the card: null (none), 'stock' (Update / Count stock) or 'more' (Share and more).
  // Only one at a time, like the Stock page. An open panel turns the card orange (selected).
  const [panel, setPanel] = useState(null);
  const show = (which) => setPanel(panel === which ? null : which);
  const close = () => setPanel(null);

  // The words and permissions, worked out from what the switches show NOW (so Share turns on
  // the moment the owner switches Visible on, before the server answers).
  const view = rowView({
    ...product,
    status: visible.on ? 'active' : product.status === 'active' ? 'draft' : product.status,
    list_in_marketplace: marketplace.on,
  });

  // The one warning this card deserves (sold out, running low, not counted, hidden), or null.
  const attention = attentionFor(view);

  // The buyer's address for this product, or null when the shop address is unknown.
  const url = productShareUrl({ shopUrl, slug, productId: product.id });
  const canShare = view.canShare && Boolean(url);
  const counted = view.stock.tone !== 'none';
  const visLabelId = `vis-${product.id}`;
  const mktLabelId = `mkt-${product.id}`;

  return (
    <ListCard selected={panel !== null}>
      {/* THE WARNING STRIP across the top. "Show it" flips the Visible switch; "Restock" / "Count stock" open the stock panel. */}
      {attention && (
        <ProductAttentionStrip
          attention={attention}
          busy={attention.action === 'visible' ? visible.busy : false}
          open={panel === 'stock'}
          onAction={attention.action === 'visible' ? visible.toggle : () => show('stock')}
        />
      )}

      {/* THE ROW: five cells under the five titles on a computer (PRODUCTS_GRID); stacked lines on a phone. */}
      <div className={`${PRODUCTS_GRID} flex flex-wrap items-center gap-2 p-3`}>
        {/* Cell 1: photo, name, SKU and category. Tapping them opens the Edit page. w-full gives it a whole line on a phone
            (same fix as the Stock row); sm:w-auto hands it back to the grid column on a computer. */}
        <Link
          href={`/products/${product.id}/edit`}
          aria-label={`Edit ${product.name}`}
          className="flex w-full min-w-0 items-center gap-2 sm:w-auto"
        >
          <ProductThumb name={product.name} imageUrl={product.image_url} />
          <span className="min-w-0">
            <span className={`block break-words ${THEME.cardName}`}>{product.name}</span>
            <span className={`block ${THEME.cardMeta}`}>
              {product.sku ? `SKU: ${product.sku}` : 'No SKU'}
              <span className="mx-1.5 text-gray-300">|</span>
              {product.category_name || 'No category'}
            </span>
          </span>
        </Link>

        {/* Cell 2: the price. */}
        <p className="text-sm font-bold text-brand-navy">{formatKes(product.price_cents)}</p>

        {/* Cell 3: the stock tag (the same colours as the Stock page) and a small detail line. */}
        <div className="min-w-0">
          <span className={`${THEME.statusTag} ${STATUS_TONES[view.stock.tone]}`}>{view.stock.word}</span>
          <p className={`mt-0.5 ${THEME.cardMeta}`}>{view.stock.tone === 'none' ? 'Not counted yet' : view.stock.detail}</p>
        </div>

        {/* Cell 4: the two switches, one under the other, each with its own short word. */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2">
            <ToggleSwitch on={visible.on} busy={visible.busy} onToggle={visible.toggle} labelId={visLabelId} />
            <span id={visLabelId} className={`text-xs font-medium ${visible.on ? 'text-green-700' : 'text-gray-500'}`}>
              {visible.on ? 'Visible' : 'Hidden'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <ToggleSwitch on={marketplace.on} busy={marketplace.busy} onToggle={marketplace.toggle} labelId={mktLabelId} />
            <span id={mktLabelId} className={`text-xs font-medium ${marketplace.on ? 'text-green-700' : 'text-gray-500'}`}>
              Marketplace
            </span>
          </div>
          {visible.error && <span role="alert" className="text-xs text-red-600">{visible.error}</span>}
          {marketplace.error && <span role="alert" className="text-xs text-red-600">{marketplace.error}</span>}
        </div>

        {/* Cell 5: the three buttons. w-full gives them their own line on a phone; sm:justify-end puts them at the right on a
            computer. The stock button is solid orange and turns light orange with an orange outline while its panel is open. */}
        <div className="flex w-full shrink-0 items-center gap-2 sm:w-auto sm:justify-end">
          <button
            type="button"
            onClick={() => show('stock')}
            aria-expanded={panel === 'stock'}
            className={buttonClass(panel === 'stock' ? 'rowActive' : 'rowPrimary')}
          >
            {counted ? 'Update stock' : 'Count stock'}
          </button>
          <Link href={`/products/${product.id}/edit`} className={buttonClass('row')} aria-label={`Edit ${product.name}`}>
            Edit
          </Link>
          <button
            type="button"
            onClick={() => show('more')}
            aria-expanded={panel === 'more'}
            className={buttonClass(panel === 'more' ? 'rowActive' : 'row')}
          >
            More
          </button>
        </div>
      </div>

      {/* THE BLUE PANELS under the card. Only one is open at a time. */}
      {panel === 'stock' && <ProductStockPanel product={product} onSaved={refresh} onClose={close} />}
      {panel === 'more' && (
        <ProductMorePanel
          product={product}
          view={view}
          url={url}
          canShare={canShare}
          shopName={shopName}
          copy={copy}
          onClose={close}
        />
      )}
    </ListCard>
  );
}
