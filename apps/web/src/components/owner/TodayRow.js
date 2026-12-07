/**
 * FILE: apps/web/src/components/owner/TodayRow.js   (Week 31 Day 1, the "Needs you today" page, web part)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/components/owner/TodayRow.md : the guide for this file.
 *  - apps/web/src/lib/todayView.js : todayRows() builds the object this component draws.
 *  - apps/web/src/app/(authed)/today/page.js : draws one TodayRow per row.
 *  - apps/web/src/components/shared/TagPill.js : the coloured tag. apps/web/src/components/owner/buttonStyles.js : BTN.row, the 88 x 32 button.
 *  - apps/web/tests/todayLayout.test.mjs : checks the row stays a plain link.
 *
 * WHY THIS FILE EXISTS: one row of the Today list: a tag, who or what, a small grey detail line, and one action button.
 * WHY IMPORTANT: every kind of job (pack, reply, low, cost) must look and behave the same, so the owner learns it once.
 * DANGER: the whole row is ONE link. Never put a second link or button inside it (a link inside a link is invalid and breaks
 *      taps on phones). The button is a styled span for that reason.
 * WHAT IT SOLVES: "Pack  Mary W.  KES 3,200 · 2 items  [Open]" in one tappable row.
 *
 * SYSTEM DESIGN: layer = component (presentational, server-safe, no state). Flow: page -> todayRows -> [TodayRow] -> Link. In: row.
 *      Out: a link. Never: fetch, state, business rules (todayView.js owns those).
 * SYSTEM DESIGN PRINCIPLE: DRY (one row for four kinds); accessibility (one link, a clear name); functional core / thin shell.
 * RULES: the title is truncated (one line), the detail is truncated, the button keeps its size so rows line up.
 * DECISIONS: tap anywhere on the row opens the same place as the button; the button only tells her what will happen.
 * WHERE USED: the Today page. TRADEOFFS: no inline actions yet (like "mark packed"); that is a later step.
 *
 * HOW TO USE: <TodayRow row={{ key, tag: { text: 'Pack', tone: 'amber' }, title: 'Mary', detail: 'KES 3,200 · 2 items', button: 'Open', href: '/orders/1' }} />
 * REUSE IN FUTURE PROJECTS: any "to-do row" list (bookings to confirm, fees to chase). Change nothing here; only the builders in the lib.
 * WHEN SOMETHING GOES WRONG: the button text is cut -> a button word is longer than the 88px button; shorten it in todayView.js.
 *
 * EXPLAINED PIECE BY PIECE: a link; left side tag + words; right side button look.
 */

import Link from 'next/link';
import TagPill from '../shared/TagPill';
import { BTN } from './buttonStyles';

// TodayRow({ row }): one tappable row.
export default function TodayRow({ row }) {
  return (
    <Link
      href={row.href}
      className="flex items-center justify-between gap-3 rounded-lg px-2 py-3 transition hover:bg-gray-50"
    >
      {/* Left: the tag, then the title over the grey detail line. min-w-0 lets the words shrink instead of pushing the button off. */}
      <span className="flex min-w-0 items-center gap-3">
        <TagPill tag={row.tag} />
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold text-brand-navy">{row.title}</span>
          <span className="block truncate text-xs text-gray-500">{row.detail}</span>
        </span>
      </span>
      {/* Right: the action button look. It is a span (not a button) because the whole row is already the link. */}
      <span className={`shrink-0 ${BTN.row}`}>{row.button}</span>
    </Link>
  );
}
