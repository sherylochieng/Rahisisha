/**
 * FILE: apps/web/src/components/owner/StockReportTabs.js   (Week 31 Day 2, the tab bar shared by every Stock report tab)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/components/owner/StockReportTabs.md : the guide for this file.
 *  - apps/web/src/lib/stockReportView.js : STOCK_REPORT_TABS, the one list of tabs.
 *  - apps/web/src/app/(authed)/reports/stock/page.js : tab A draws it with current="value".
 *  - apps/web/src/app/(authed)/reports/stock/moved/page.js : tab B draws it with current="moved".
 *  - apps/web/tests/stockMovedLayout.test.mjs : checks both pages use it.
 *
 * WHY THIS FILE EXISTS: tab A had its tab bar written inline with the lit tab fixed to "value". With two tabs the bar must light the tab you are
 *      on, and it must be written once (DRY), so What to buy later is one new line in STOCK_REPORT_TABS and nothing here.
 * WHY IMPORTANT: this is how you move between the report tabs. A bar that lights the wrong tab makes you think you are on another report.
 * DANGER: tabs are real links (not buttons) so Back, refresh and sharing work; keep them links. A wrong `current` lights nothing.
 * WHAT IT SOLVES: on What moved, "What moved" is orange and "Money in stock" is a plain outlined pill.
 * SYSTEM DESIGN: layer = component (presentational, server-safe, no state). Flow: page -> [tabs] -> Link. Never fetches. Scaling: a loop over 2 to 3 tabs.
 * SYSTEM DESIGN PRINCIPLE: DRY, single source of truth (STOCK_REPORT_TABS), thin shell over a list.
 * RULES: 1) the lit tab is solid orange with aria-current="page". 2) the others are white with a grey outline. 3) the bar scrolls sideways on a narrow phone.
 * HOW TO USE: <StockReportTabs current="moved" />
 * REUSE IN FUTURE PROJECTS: any page group with tabs: pass the list in, light the one named current.
 * WHEN SOMETHING GOES WRONG: no tab is lit -> `current` does not match a tab key. A tab is missing -> it is not in STOCK_REPORT_TABS.
 */

import Link from 'next/link';
import { STOCK_REPORT_TABS } from '../../lib/stockReportView';

// StockReportTabs: one link per tab; the one whose key equals `current` is lit.
export default function StockReportTabs({ current }) {
  return (
    <nav aria-label="Choose a report" className="flex gap-2 overflow-x-auto whitespace-nowrap [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {STOCK_REPORT_TABS.map((tab) => {
        // on: is this the tab you are on? Lit = solid orange (as tab A always looked); off = white with a grey outline.
        const on = tab.key === current;
        return (
          <Link
            key={tab.key}
            href={tab.href}
            aria-current={on ? 'page' : undefined}
            className={`shrink-0 rounded-full border px-4 py-2 text-sm font-medium ${
              on ? 'border-brand-orange bg-brand-orange text-white' : 'border-gray-300 bg-white text-gray-700 hover:border-gray-400'
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
