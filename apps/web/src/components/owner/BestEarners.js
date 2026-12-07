// =============================================================================
// FILE: apps/web/src/components/owner/BestEarners.js   (Week 31 Day 1, Batch C3: profit and best earners, web part)
// =============================================================================
//
// RELATED FILES
//   - apps/web/docs/src/components/owner/BestEarners.md ........ this file's guide
//   - apps/web/src/lib/profitView.js ........................... decides the state and every sentence (profitCardView)
//   - apps/web/src/app/(authed)/dashboard/page.js .............. the Overview: fetches the answer and draws this card
//   - apps/web/src/components/owner/BestSellers.js ............. the sister list (by units sold); same row look
//   - apps/web/tests/profitView.test.mjs ....................... tests of the rules this card shows
//   - apps/web/tests/bestEarnersLayout.test.mjs ................ guards this file's wording and wiring
//   - apps/api/src/controllers/profit.controller.js ............ GET /v1/sales/profit
//
// WHY THIS FILE EXISTS
//   Best sellers say what sells most. This card says what EARNS most, which can be a different product. It shows this
//   month's profit and margin and the top five earners, and tells the owner honestly when some sales have no cost yet.
//
// WHY IMPORTANT   It is the first place owners see the value of typing a cost price. If it lies or crashes, they stop trusting it.
//
// DANGER
//   - Private numbers: only for the signed-in owner's Overview. Never use it on a page buyers can open.
//   - It never fetches. The page fetches and passes the answer in, so a slow or failed request cannot freeze the card.
//   - Shop product names are text from the database. React escapes them; never use dangerouslySetInnerHTML here.
//
// WHAT IT SOLVES   Real life: "Floral dress sells 16 a month but the Linen set earns me more per sale" becomes visible.
//
// SYSTEM DESIGN
//   Layer: component (server-safe, presentational). Overview page -> BestEarners -> profitCardView (lib) -> markup.
//   In: profit (the API data object or null). Out: a titled card. Must never fetch, save or decide money rules.
//   1 shop vs 10,000: no cost; five rows at most.
//
// SYSTEM DESIGN PRINCIPLE   Thin component, rules in a pure lib. DRY: same peach number circle and row look as BestSellers.
//
// RULES
//   1. Title "Best earners", sub-label "This month".
//   2. Four states from profitCardView: unavailable, empty, needsCost, ready.
//   3. A loss row shows in the warning colour. The note is orange and links to Products.
//   4. Each row links to that product in the Products list (same as Best sellers).
//
// WHY IT IS USED   The Overview draws it once, next to Best sellers.
//
// PRACTICAL EXAMPLE   <BestEarners profit={profit} />   where profit = await serverGet(profitPath()).catch(() => null)
//
// DECISIONS
//   - Fixed to this month so the card is a quick glance; the Sales page will get the period picker and the fuller table.
//   - The two small number boxes (Profit, Margin) sit above the list, so the headline is read first.
//
// TRADEOFFS   Gain: a glance that tells you what to restock. Cost: only sales made after costs were entered are included.
//
// HOW TO USE   See PRACTICAL EXAMPLE. Pass null if the request failed; the card explains quietly.
//
// REUSE IN FUTURE PROJECTS
//   1. Salon booking app: "Top services by profit". Copy this card and profitView.js, rename the words.
//   2. Farm marketplace: "Top crops by profit". Same card.
//   Checklist: BestEarners.js, profitView.js, salesView.js, both test files.
//
// WHEN SOMETHING GOES WRONG
//   - "Profit is not available right now": the request failed; check the API deploy and that you are signed in.
//   - Margin shows "-": nothing sold has a cost yet.
//   - Rows are empty but you had sales: none of the sold products has a cost, so the note asks you to add costs.
//
// EXPLAINED PIECE BY PIECE
//   view      = THE DECIDED CARD (from profitCardView)
//   header    = TITLE AND "THIS MONTH"
//   tiles     = THE TWO BIG NUMBERS: Profit and Margin
//   list      = THE TOP FIVE, EACH A LINK
//   note      = THE ORANGE "SOME PRODUCTS HAVE NO COST YET" LINE
// =============================================================================
//
// (Week 31 Day 1, Overview in the shared look) CHANGED, nothing important removed: the card now sits in the shared <SectionCard>
// (same box as Stock and Products), the period is a blue "This month" tag, Profit and Margin are shared <StatTile>s with orange
// numbers, and the list has the grey title bar (PRODUCT ... PROFIT AND MARGIN). The words, the rows, the links and the orange
// note come from profitView.js exactly as before. BEFORE: a white shadow card with grey boxes inside. AFTER: the shared look.
// =============================================================================

import Link from 'next/link';
import { profitCardView } from '../../lib/profitView';
// The shared look: the titled box, the number tile, the coloured tag and the grey title bar.
import SectionCard from '../shared/SectionCard';
import StatTile from '../shared/StatTile';
import TagPill from '../shared/TagPill';
import ColumnHeaderBar from '../shared/ColumnHeaderBar';
// EARNERS_COLUMNS and BAR_GRID: the words and layout of the grey title bar (pure, tested).
import { EARNERS_COLUMNS, BAR_GRID } from '../../lib/overviewView';

// BestEarners({ profit }): the card. profit is the answer of GET /v1/sales/profit (or null when it could not be read).
export default function BestEarners({ profit }) {
  // The words and numbers all come from the lib; this component only draws them.
  const view = profitCardView(profit);
  return (
    <SectionCard title="Best earners" aside={<TagPill tag={{ text: 'This month', tone: 'blue' }} />}>
      {/* Quiet message states: no answer, no sales yet, or no costs yet. */}
      {view.message && (
        <p className="py-4 text-center text-sm text-gray-500">{view.message}</p>
      )}

      {/* The two big numbers: only when there is a real answer. Same orange-number tiles as Stock. */}
      {view.state !== 'unavailable' && view.state !== 'empty' && (
        <div className="grid grid-cols-2 gap-2">
          <StatTile label="Profit" value={view.profitText} />
          <StatTile label="Margin" value={view.marginText} />
        </div>
      )}

      {/* The top five, under the grey title bar. Same peach number circle and row look as Best sellers. */}
      {view.rows.length > 0 && (
        <div className="mt-3">
          <ColumnHeaderBar columns={EARNERS_COLUMNS} gridClass={BAR_GRID} />
          <ol className="mt-1 divide-y divide-gray-100">
            {view.rows.map((row) => (
              <li key={row.name}>
                <Link
                  href={row.href}
                  className="flex items-center gap-3 rounded-lg px-1.5 py-2 text-sm transition hover:bg-gray-50"
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-orange-100 text-xs font-bold text-orange-700">
                    {row.rank}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-brand-navy">{row.name}</span>
                  <span className={`shrink-0 font-semibold ${row.isLoss ? 'text-orange-700' : 'text-brand-navy'}`}>
                    {row.profitText}
                    <span className="ml-1 text-xs font-normal text-gray-500">{row.marginText}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </div>
      )}

      {/* The orange note: some sold products have no cost yet, so they are left out. */}
      {view.note && (
        <p className="mt-3 rounded-lg bg-orange-50 px-3 py-2 text-xs text-orange-800" role="status">
          {view.note.text}{' '}
          <Link href={view.note.href} className="font-semibold underline">{view.note.linkText}</Link>
        </p>
      )}
    </SectionCard>
  );
}
