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
 */

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAddStock } from '../../hooks/useAddStock';
import { useStockHistory } from '../../hooks/useStockHistory';
import { stockWords, sizesSummary } from '../../lib/stockView';
import { productsHref } from '../../lib/productsHref';
import { buttonClass } from './buttonStyles';
import AddStockPanel from './AddStockPanel';
import StockHistory from './StockHistory';

// TONE: the colour of the total, by the words stockWords gives it.
const TONE = { ok: 'text-green-700', low: 'text-amber-700', out: 'text-red-700' };

// StockRow({ item }): one product on the Stock page.
// Real life: one line of the stock book with two pens beside it: "received" and "look back".
export default function StockRow({ item }) {
  const router = useRouter();
  const words = stockWords(item.stockLabel);
  const summary = sizesSummary(item.variants);

  // After stock is added the server page must read the new numbers.
  const add = useAddStock({ variants: item.variants, onAdded: () => router.refresh() });
  const history = useStockHistory({ productId: item.productId });

  // Only one panel at a time: opening one closes the other.
  const openAdd = () => {
    if (history.open) history.toggle();
    add.toggle();
  };
  const openHistory = () => {
    if (add.open) add.toggle();
    history.toggle();
  };

  return (
    <li className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
      <div className="flex flex-wrap items-center gap-3 p-4">
        {/* Name and sizes. The name opens this product in the Products list. */}
        <div className="min-w-0 flex-1">
          <Link href={productsHref({ q: item.name })} className="block truncate text-sm font-semibold text-brand-navy hover:underline">
            {item.name}
          </Link>
          {summary && <p className="truncate text-xs text-gray-500">{summary}</p>}
        </div>

        {/* The total, with its words. */}
        <div className="w-24 shrink-0 text-right">
          <p className={`text-lg font-bold ${TONE[words.tone]}`}>{item.total}</p>
          <p className={`text-xs ${TONE[words.tone]}`}>{words.text}</p>
        </div>

        {/* The two actions. */}
        <div className="flex shrink-0 gap-2">
          <button type="button" onClick={openAdd} aria-expanded={add.open} className={buttonClass('small')}>
            Add stock
          </button>
          <button type="button" onClick={openHistory} aria-expanded={history.open} className={buttonClass('small')}>
            History
          </button>
        </div>
      </div>

      {add.open && <AddStockPanel add={add} productName={item.name} />}
      {history.open && <StockHistory history={history} productName={item.name} />}
    </li>
  );
}
