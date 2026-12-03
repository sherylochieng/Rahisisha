/**
 * FILE: apps/web/src/components/owner/SalesBars.js
 *
 * RELATED FILES:
 *   - apps/web/docs/src/components/owner/SalesBars.md             (this file's guide)
 *   - apps/web/src/lib/salesView.js                               (barView makes the bars this draws)
 *   - apps/web/src/app/(authed)/dashboard/page.js                 (Overview: "Sales this week")
 *   - apps/web/src/app/(authed)/sales/page.js                     (Sales: "Sales each day")
 *
 * WHY THIS FILE EXISTS: both pages show the same simple bar chart. It is plain HTML and Tailwind, no chart library, so it is
 *   light, loads at once on a phone and needs no extra package.
 * WHY IMPORTANT / DANGER: a chart nobody can read aloud is useless to a screen reader, so the group has a text summary and
 *   every bar has a title. Heights come ready from barView (scaled to the best day); this file never does the maths.
 * WHAT IT SOLVES: Amina sees at a glance that Thursday was her best day.
 * SYSTEM DESIGN: component layer, server-safe presentational component. page.js -> barView(days) -> SalesBars -> HTML.
 *   In: bars (from barView), height in pixels. Out: a row of bars. Never: fetch or calculate money.
 * SYSTEM DESIGN PRINCIPLE: DRY (one chart for two pages), functional core (maths in lib), accessibility.
 * RULES: the last bar is the orange one ("today"); the others are light orange; zero days show a tiny grey stub.
 * HOW TO USE: <SalesBars bars={barView(week.days)} summary="Sales for the last 7 days" />
 * REUSE IN FUTURE PROJECTS: any "per day" chart: a salon's bookings per day, a farm's harvest per day. Copy the file and barView.
 * WHEN SOMETHING GOES WRONG: bars have no height = the parent has no height (we set one with `style`); labels collide on a long
 *   period = showLabel from barView is being ignored.
 */

import { kes } from '../../lib/salesView';

export default function SalesBars({ bars, summary, height = 130 }) {
  // Nothing to draw: say so instead of an empty box.
  if (!bars || bars.length === 0) {
    return <p className="py-6 text-center text-sm text-gray-500">No sales to show yet.</p>;
  }

  return (
    // role="img" + aria-label = one sentence for screen readers instead of reading every bar.
    <div role="img" aria-label={summary} className="flex items-end gap-1.5" style={{ height }}>
      {bars.map((bar) => {
        const hasSales = bar.salesCents > 0;
        return (
          <div key={bar.day} className="flex h-full min-w-0 flex-1 flex-col justify-end text-center">
            {/* The bar. title shows the day's money when the owner hovers or long-presses it. */}
            <div
              title={`${bar.day}: ${kes(bar.salesCents)} from ${bar.orders} ${bar.orders === 1 ? 'order' : 'orders'}`}
              className={`w-full rounded-t-md ${hasSales ? (bar.isLast ? 'bg-brand-orange' : 'bg-orange-300') : 'bg-gray-200'}`}
              style={{ height: `${bar.heightPct}%` }}
            />
            {/* The label under the bar: a weekday for a week, a day number for a month. Empty when crowded. */}
            <p className="mt-1 h-4 truncate text-[11px] text-gray-500">{bar.showLabel ? bar.label : ''}</p>
          </div>
        );
      })}
    </div>
  );
}
