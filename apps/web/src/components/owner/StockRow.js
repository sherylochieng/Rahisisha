'use client';

/**
 * FILE: apps/web/src/components/owner/StockRow.js   (Week 30 Day 5, Batch C1: the Stock page)
 *
 * RELATED FILES
 *   - apps/web/docs/src/components/owner/StockRow.md            (this file's guide)
 *   - apps/web/src/app/(authed)/stock/page.js                    (the page that draws one of these per product)
 *   - apps/web/src/hooks/useAddStock.js and useStockHistory.js   (the behaviour this row owns)
 *   - apps/web/src/components/owner/AddStockPanel.js and StockHistory.js (the two panels it can open)
 *   - apps/web/src/lib/stockView.js                              (stockWords, sizesSummary: the words on the row)
 *   - apps/web/src/lib/productsHref.js                           (the link from a name to the Products list)
 *   - apps/web/src/components/owner/buttonStyles.js              (the shared button looks)
 *
 * WHY THIS FILE EXISTS: one product's row on the Stock page: name, sizes, total with its words, and two buttons (Add stock,
 *   History) that open a panel under the row. It is a client component because the buttons open panels and call the API.
 * WHY IMPORTANT / DANGER: after Add stock the page must refresh (router.refresh) or the old number stays; only one panel is
 *   open at a time, so two forms never fight over the same product.
 * WHAT IT SOLVES: Amina sees "Handbag, 2, Running low", taps Add stock, types 10; the row now reads 12, In stock.
 * SYSTEM DESIGN: component layer (client). page.js (server) -> StockRow -> hooks -> API; router.refresh() re-runs the server page.
 *   In: item { productId, name, total, stockLabel, variants }. Out: a row and its panels. Never: fetch the list itself.
 * SYSTEM DESIGN PRINCIPLE: separation of concerns (server page reads, client row acts), DRY (shared hooks and button styles).
 * RULES: the name links to that product in the Products list; opening Add stock closes History and the other way round.
 * HOW TO USE: {items.map((item) => <StockRow key={item.productId} item={item} />)}
 * REUSE IN FUTURE PROJECTS: any list row with two actions that open panels (a customer row with Message and History).
 * WHEN SOMETHING GOES WRONG: number unchanged after saving = router.refresh did not run; both panels open = the toggle guards
 *   were removed; buttons overflow on a phone = the wrap classes changed.
 *
 * UPDATE (Week 30 Day 5, Batch C1b: Stock list v2). This file changed from a card with two buttons into one list ROW:
 *  - First a photo tile (ProductThumb), then name + SKU, Category, Stock number, Status, Last added, and the buttons.
 *  - (6 Dec, shared kit v1) The card is now a ListCard (orange when open, as in Orders); the status word is a THEME.statusTag with STATUS_TONES; the open button turns light orange with an orange outline (rowActive); the grid moved to lib/stockColumns.js. Related: apps/web/src/components/shared/ListCard.js, apps/web/src/lib/theme.js, apps/web/src/lib/stockColumns.js.
 *  - (Batch C1c) The button now reads Update stock and opens UpdateStockPanel (tabs: Add stock, Reduce stock, Count stock); buttons are the Orders row size (88 x 32, 12px bold).
 *    Related files added: apps/web/src/hooks/useUpdateStock.js, apps/web/src/components/owner/UpdateStockPanel.js, apps/web/src/lib/stockAdjust.js.
 *  - The WHOLE row is clickable (and works with Enter and Space) to open it in place. Tabs: Update stock, History.
 *  - A product with no count ("Not counted") shows Count stock instead of Update stock, with CountStockPanel.
 *  - Only one panel is open at a time; the buttons stop the row click so tapping Update does not also toggle the row.
 *  - FINAL LOOK (mockup you approved): each row is its own card (small gap, like the Orders cards). Hover = navy border on light orange; open = navy ring on light orange, panel below with a blue border. The SKU moved under the name (no own column) so the table fits; the name opens the product, the category filters the list (categoryHref prop from page.js); the three buttons are the same size.
 *  - LOOK (earlier the same day, after your screenshot, replaced by the line above): rows are no longer separate cards. They sit in ONE table box (page.js), divided by thin lines, with its own SKU column, a coloured status tag and a short Update button, so you can read the numbers down the page at a glance.
 *  - The name no longer links to the Products list (the whole row is the click target now); the Products page will carry the full details.
 *  - New RELATED FILES: ProductThumb.js, CountStockPanel.js, useCountStock.js, lib/stockView.js (stockNumberText, lastAddedText).
 *  - WHEN SOMETHING GOES WRONG: row will not open -> a parent element is swallowing clicks; panel flashes closed -> the click reached both the button and the row (check stopPropagation).
 */

import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useUpdateStock } from '../../hooks/useUpdateStock'; // (Batch C1c) replaces useAddStock here: Add, Reduce and Count tabs
import { useCountStock } from '../../hooks/useCountStock';
import { useStockHistory } from '../../hooks/useStockHistory';
import { stockWords, stockNumberText, lastAddedText } from '../../lib/stockView';
import { productsHref } from '../../lib/productsHref';
import { THEME, STATUS_TONES } from '../../lib/theme'; // (6 Dec) the shared Orders-style recipes
import { STOCK_GRID } from '../../lib/stockColumns'; // (6 Dec) the grid now lives in lib so the title bar and the rows share it
import { buttonClass } from './buttonStyles';
import ListCard from '../shared/ListCard';
import ProductThumb from '../shared/ProductThumb';
import UpdateStockPanel from './UpdateStockPanel'; // (Batch C1c) replaces AddStockPanel here
import CountStockPanel from './CountStockPanel';
import StockHistory from './StockHistory';

// TONE: colour of the status word and number. 'none' (Not counted) is quiet grey, never red.
const TONE = { ok: 'text-green-700', low: 'text-amber-700', out: 'text-red-700', none: 'text-gray-500' };

// (6 Dec) PILL (the status word colours) moved to STATUS_TONES in lib/theme.js so every page shares it.
// (6 Dec) The grid moved to apps/web/src/lib/stockColumns.js; it is re-exported here so older imports keep working.
export { STOCK_GRID };

export default function StockRow({ item, categoryHref }) {
  const router = useRouter();
  const words = stockWords(item.stockLabel);
  const counted = item.counted;

  // The three panels' state. add and count are only used when they apply.
  const update = useUpdateStock({ variants: item.variants, onSaved: () => router.refresh() });
  const count = useCountStock({ productId: item.productId, onCounted: () => router.refresh() });
  const history = useStockHistory({ productId: item.productId });

  // rowOpen: is the row expanded. The panels below appear only when it is.
  const [rowOpen, setRowOpen] = useState(false);

  // closeAll: shut every panel (used when the row closes, so nothing stays half open).
  function closeAll() {
    if (update.open) update.toggle();
    if (count.open) count.toggle();
    if (history.open) history.toggle();
  }

  // toggleRow: click on the row itself.
  function toggleRow() {
    if (rowOpen) closeAll();
    setRowOpen(!rowOpen);
  }

  // show: open exactly one panel (update, count or history), closing the others. Clicking the open one closes it.
  function show(which) {
    const isOpen = { update: update.open, count: count.open, history: history.open }[which];
    if (update.open) update.toggle();
    if (count.open) count.toggle();
    if (history.open) history.toggle();
    if (!isOpen) {
      setRowOpen(true);
      if (which === 'update') update.toggle();
      if (which === 'count') count.toggle();
      if (which === 'history') history.toggle();
    }
  }

  // stop: keep a button tap from also toggling the row.
  const stop = (fn) => (event) => {
    event.stopPropagation();
    fn();
  };

  // onKey: Enter or Space on the row opens it, like a button.
  function onKey(event) {
    if (event.target !== event.currentTarget) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      toggleRow();
    }
  }

  return (
    // (6 Dec) ListCard: white with a grey outline; light orange with an orange outline when open (same as an Orders card).
    <ListCard selected={rowOpen}>
      <div
        role="button"
        tabIndex={0}
        aria-expanded={rowOpen}
        onClick={toggleRow}
        onKeyDown={onKey}
        className={`${STOCK_GRID} flex cursor-pointer flex-wrap items-center gap-2 p-3`}
      >
        {/* Item: photo, the name in full (tap it to open the product), the SKU small under it. */}
        {/* (6 Dec, phone fix) w-full gives the photo and name a whole line on a phone. Before, this box shared the line with the
            category, number and tag, and Tailwind squeezed it to a few pixels so "Dress" printed one letter per line. From sm up,
            sm:w-auto hands the box back to the grid column. */}
        <div className="flex w-full min-w-0 items-center gap-2 sm:w-auto">
          <ProductThumb name={item.name} imageUrl={item.imageUrl} />
          <div className="min-w-0">
            <Link
              href={productsHref({ q: item.name })}
              onClick={(event) => event.stopPropagation()}
              className={`block break-words ${THEME.cardName} hover:text-orange-700 hover:underline`}
            >
              {item.name}
            </Link>
            <p className={THEME.cardMeta}>{item.sku || 'No SKU'}</p>
          </div>
        </div>

        {/* Category in full; tap it to show only that category. */}
        <div className="min-w-0">
          {item.categoryName ? (
            <Link
              href={categoryHref}
              onClick={(event) => event.stopPropagation()}
              className="break-words text-sm leading-tight text-blue-700 hover:underline"
            >
              {item.categoryName}
            </Link>
          ) : (
            <span className="text-sm text-gray-500">No category</span>
          )}
        </div>

        {/* Stock number and status. */}
        <p className={`text-base font-bold ${TONE[words.tone]}`}>{stockNumberText(item.total)}</p>
        <p><span className={`${THEME.statusTag} ${STATUS_TONES[words.tone]}`}>{words.text}</span></p>

        {/* Last added. */}
        <p className={`whitespace-nowrap ${THEME.cardMeta}`}><span className="sm:hidden">Added: </span>{lastAddedText(item.lastAddedAt)}</p>

        {/* Buttons. */}
        {/* (6 Dec, phone fix) On a phone the buttons take their own full line under the details, left aligned; from sm up they sit
            at the right end of the ACTIONS column as before. */}
        <div className="flex w-full shrink-0 items-center gap-2 sm:w-auto sm:justify-end">
          {counted ? (
            <button type="button" onClick={stop(() => show('update'))} aria-expanded={update.open} className={buttonClass(update.open ? 'rowActive' : 'rowPrimary')}>
              Update stock
            </button>
          ) : (
            <button type="button" onClick={stop(() => show('count'))} aria-expanded={count.open} className={buttonClass(count.open ? 'rowActive' : 'rowPrimary')}>
              Count stock
            </button>
          )}
          <button type="button" onClick={stop(() => show('history'))} aria-expanded={history.open} className={buttonClass(history.open ? 'rowActive' : 'row')}>
            History
          </button>
                  </div>
      </div>

      {rowOpen && counted && !update.open && !history.open && (
        <p className={`${THEME.panel} px-4 py-3 text-sm text-gray-700`}>
          Tap Update stock to add, reduce or count, or History to see every change.
        </p>
      )}
      {rowOpen && !counted && !count.open && !history.open && (
        <p className={`${THEME.panel} px-4 py-3 text-sm text-gray-700`}>
          This item is not counted yet. Tap Count stock to enter how many you have.
        </p>
      )}

      {update.open && <UpdateStockPanel update={update} productName={item.name} />}
      {count.open && <CountStockPanel count={count} productName={item.name} />}
      {history.open && <StockHistory history={history} productName={item.name} />}
    </ListCard>
  );
}
