'use client';

/**
 * FILE: apps/web/src/components/owner/RecentChanges.js   (Week 30 Day 5, Batch C1b)
 * (Week 30 Day 5, Batch C1c web) ADDED: each line now shows a small coloured TagPill (row.tag) under the product name. Related: apps/web/src/components/shared/TagPill.js, apps/web/src/lib/stockAdjust.js.
 *
 * RELATED FILES:
 *  - apps/web/docs/src/components/owner/RecentChanges.md : guide.
 *  - apps/web/src/lib/stockView.js : recentView() words a line; recentSummary() gives the count and the latest line.
 *  - apps/web/src/app/(authed)/stock/page.js : fetches /stock/recent?limit=20 and renders this at the top.
 *  - apps/api/src/services/stockMovements.service.js : readRecentChanges() feeds it.
 *
 * WHY THIS FILE EXISTS: you liked the Recent changes card: one bar at the top that says how many changes happened today and the
 *   latest one; tap it and it opens the list of changes.
 * WHY IMPORTANT: it answers "what just happened to my stock?" in one glance, without taking room from the list.
 * DANGER: counting the wrong day would show a wrong number; the day is the Nairobi day (recentSummary).
 * WHAT IT SOLVES: "Recent changes  4 today  Last: +6 JEZI, 19:11"; tap, and see "+6 JEZI, Added by you, 4 Dec, 19:11" and the lines before it.
 * SYSTEM DESIGN: small client component (it only remembers open or closed). API -> page.js -> RecentChanges. No fetching here.
 * SYSTEM DESIGN PRINCIPLE: pure view of data; the words and the count come from lib (recentView, recentSummary).
 * RULES: the whole bar is a button (aria-expanded); green for stock up, red for down; shows up to the 20 lines the page fetched.
 * DECISIONS: one card with a count, instead of always showing lines (it saves room); no new API, the count comes from the 20 newest lines.
 * TRADEOFFS: "20+ today" when all 20 fetched lines are from today (the real number may be higher).
 * HOW TO USE: <RecentChanges items={recent.items} />
 * REUSE IN FUTURE PROJECTS: an activity bar for orders or bookings: same shape.
 * WHEN SOMETHING GOES WRONG: always "None today" -> no movement has today's Nairobi date; open it to see older lines. Empty list -> /stock/recent returned nothing.
 */

import { useState } from 'react';
import { recentView, recentSummary } from '../../lib/stockView';

// TONE: colour by direction. Real life: stock arriving is green, a sale is red.
import TagPill from '../shared/TagPill'; // (Batch C1c) the small coloured tag on each line
import { THEME } from '../../lib/theme'; // (6 Dec) the card recipe shared with every list

const TONE = { up: 'text-green-700', down: 'text-red-700' };

export default function RecentChanges({ items }) {
  // open: is the list showing.
  const [open, setOpen] = useState(false);
  const rows = items.map(recentView);
  const summary = recentSummary(items);

  return (
    <section aria-label="Recent changes" className={`overflow-hidden ${THEME.card}`}>
      <button
        type="button"
        onClick={() => setOpen((was) => !was)}
        aria-expanded={open}
        className="flex w-full items-center gap-2.5 px-4 py-3 text-left hover:bg-gray-50"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#F97316" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
          <path d="M3 3v5h5" />
          <path d="M12 7v5l3 2" />
        </svg>
        <span className="font-display text-sm font-bold text-brand-navy">Recent changes</span>
        <span className="whitespace-nowrap rounded-full bg-orange-100 px-2.5 py-0.5 text-xs font-bold text-orange-800">{summary.countText}</span>
        {summary.lastText && <span className="ml-auto hidden truncate text-xs text-gray-500 sm:block">Last: {summary.lastText}</span>}
        <span aria-hidden="true" className="ml-auto text-gray-400 sm:ml-2">{open ? '▴' : '▾'}</span>
      </button>

      {open && (
        <div className="border-t border-gray-100 px-4 pb-3">
          {rows.length === 0 ? (
            <p className="pt-3 text-sm text-gray-600">Nothing yet. Sales and deliveries show here as they happen.</p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {rows.map((row) => (
                <li key={row.id} className="flex items-start gap-3 py-2 text-sm">
                  <span className={`w-12 shrink-0 font-semibold ${TONE[row.tone]}`}>{row.quantityText}</span>
                  <span className="min-w-0 flex-1">
                    <span className="font-medium text-brand-navy">{row.productName}</span>
                    {row.sizeLabel && <span className="text-gray-500"> ({row.sizeLabel})</span>}
                    <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-gray-500">
                      <TagPill tag={row.tag} />
                      {row.detail && <span>{row.detail}</span>}
                    </span>
                  </span>
                  <span className="shrink-0 text-xs text-gray-500">{row.when}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
