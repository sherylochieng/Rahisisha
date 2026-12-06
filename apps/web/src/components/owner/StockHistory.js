/**
 * FILE: apps/web/src/components/owner/StockHistory.js   (Week 30 Day 5, Batch C1: the Stock page)
 * (Week 30 Day 5, Batch C1c web) ADDED: each line now also shows a small coloured TagPill (row.tag). Related: apps/web/src/components/shared/TagPill.js, apps/web/src/lib/stockAdjust.js (movementTag).
 *
 * RELATED FILES
 *   - apps/web/docs/src/components/owner/StockHistory.md       (this file's guide)
 *   - apps/web/src/hooks/useStockHistory.js                     (loads the lines; this file only draws them)
 *   - apps/web/src/lib/stockView.js                             (historyView made each row: sign, title, detail, time)
 *   - apps/web/src/components/owner/StockRow.js                 (shows this under a product row)
 *   - API: GET /v1/stock/products/:productId/history (apps/api/src/controllers/stock.controller.js)
 *
 * WHY THIS FILE EXISTS: "Why does it say 3 when I thought I had 5?" The history answers it: every change, newest first, with
 *   what it was (sold, added by you, corrected) and when.
 * WHY IMPORTANT / DANGER: read only. It shows what the API sends; it must not hide a line or reorder them (the API's order is
 *   the truth). A sign (+ or -) is always shown so a sale is never mistaken for an arrival.
 * WHAT IT SOLVES: Amina sees "+10 Added by you, From Gikomba" above "-1 Sold, Paid order" and understands the number.
 * SYSTEM DESIGN: component layer (presentational). StockRow -> useStockHistory -> this file draws historyView rows.
 *   In: history (the hook's result), productName. Out: a list. Never: fetch, sort, or format dates itself.
 * SYSTEM DESIGN PRINCIPLE: separation of concerns, thin shell, honest empty states.
 * RULES: loading, failed and empty each have calm words; history starts from the day this feature went live.
 * HOW TO USE: {history.open && <StockHistory history={history} productName={item.name} />}
 * REUSE IN FUTURE PROJECTS: any activity log (a customer's orders, a wallet's movements): same list, different rows.
 * WHEN SOMETHING GOES WRONG: empty for an old product = nothing was recorded before the feature; failed = network or the
 *   product was removed; wrong colour = the tone from historyView.
 */

// TONE: the colour of the signed number: up = green (stock came in), down = grey-red (stock went out).
import TagPill from '../shared/TagPill'; // (Batch C1c) the small coloured tag on each line
import OpenPanel from '../shared/OpenPanel'; // (6 Dec) the shared frame: blue panel, title, X and Esc

const TONE = { up: 'text-green-700', down: 'text-red-700' };

// StockHistory({ history, productName }): the open history panel for one product.
// Real life: the stock book opened at one page.
export default function StockHistory({ history, productName }) {
  const { phase, rows, message } = history;

  return (
    <OpenPanel title={`History: ${productName}`} onClose={history.toggle}>

      {phase === 'loading' && <p className="text-sm text-gray-600">Loading the history...</p>}

      {phase === 'failed' && (
        <p role="alert" className="text-sm text-red-600">
          {message || 'Could not load the history.'} Close this and open it again to try once more.
        </p>
      )}

      {phase === 'ready' && rows.length === 0 && (
        <p className="text-sm text-gray-600">
          No changes recorded yet. From now on, every sale, delivery and correction is written here.
        </p>
      )}

      {phase === 'ready' && rows.length > 0 && (
        <ul className="divide-y divide-gray-200">
          {rows.map((row) => (
            <li key={row.id} className="flex items-start gap-3 py-2 text-sm">
              <span className={`w-12 shrink-0 font-semibold ${TONE[row.tone]}`}>{row.quantityText}</span>
              <span className="min-w-0 flex-1">
                {/* (6 Dec) The coloured tag now says the kind of change, so the old plain title is not repeated beside it. */}
                <TagPill tag={row.tag} />
                {row.sizeLabel && <span className="text-gray-500"> ({row.sizeLabel})</span>}
                {row.detail && <span className="block text-xs text-gray-500">{row.detail}</span>}
              </span>
              <span className="shrink-0 text-xs text-gray-500">{row.when}</span>
            </li>
          ))}
        </ul>
      )}
    </OpenPanel>
  );
}
