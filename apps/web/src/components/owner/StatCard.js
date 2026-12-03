/**
 * FILE: apps/web/src/components/owner/StatCard.js
 *
 * RELATED FILES:
 *   - apps/web/docs/src/components/owner/StatCard.md              (this file's guide)
 *   - apps/web/src/app/(authed)/dashboard/page.js                 (Overview: Sales today, Orders waiting, Customers, Wallet, Messages, Your shop)
 *   - apps/web/src/app/(authed)/sales/page.js                     (Sales: Total sales, Orders, Average order)
 *   - apps/web/src/lib/salesView.js                               (the words and tones the pages hand in)
 *
 * WHY THIS FILE EXISTS: the Overview and Sales pages show a dozen small number cards. One component draws them all, so the
 *   look (rounded corners, thin border, small label, bold number) is defined once and matches the Products and Orders pages.
 * WHY IMPORTANT / DANGER: if each page drew its own card, they would drift apart. A card with `href` must be a real link, not
 *   a clickable div, so keyboards and screen readers can use it.
 * WHAT IT SOLVES: Amina sees the same card style for "Sales today" and "Wallet balance".
 * SYSTEM DESIGN: component layer, a server-safe presentational component (no state, no 'use client'). Flow:
 *   page.js (server) -> StatCard -> HTML. In: label, value, hint, hintTone, note, href, tone. Out: a card.
 *   Never: fetch data or decide what a number means; the page and lib/salesView.js do that.
 * SYSTEM DESIGN PRINCIPLE: DRY, separation of concerns, one look in one place.
 * RULES: hintTone is 'up' (green), 'down' (red) or 'flat' (grey); tone 'attention' makes the card soft orange; with href the
 *   whole card is one Link.
 * HOW TO USE: <StatCard label="Sales today" value="KES 8,450" hint="+KES 2,100 more than yesterday" hintTone="up" />
 *   <StatCard label="Orders waiting for you" value="2" hint="Paid. Pack them next." tone="attention" href="/orders" />
 * REUSE IN FUTURE PROJECTS: a salon app uses it for "Bookings today"; a school fee tracker for "Fees collected". Copy the file;
 *   the Tailwind classes are the only Rahisisha-specific part (brand-navy, brand-orange).
 * WHEN SOMETHING GOES WRONG: a card is too wide on a phone = the parent grid is missing `grid-cols-2`; the colour is wrong =
 *   hintTone or tone is not one of the allowed words.
 */

import Link from 'next/link';

// HINT_COLOURS: the colour of the small line under the number. Real life: green arrow up, red arrow down, grey for no change.
const HINT_COLOURS = { up: 'text-green-700 font-semibold', down: 'text-red-700 font-semibold', flat: 'text-gray-500' };

// TONES: the card background. 'attention' = soft orange (something needs you).
const TONES = {
  plain: 'border-gray-100 bg-white',
  // (Week 30 Day 5) attention now has a thin orange outline (was border-orange-200) so the cards that need you stand out
  attention: 'border-brand-orange bg-orange-50',
};

export default function StatCard({ label, value, note = '', hint = '', hintTone = 'flat', tone = 'plain', href = null }) {
  // The inside of the card. The same markup is used with or without a link.
  const inside = (
    <>
      <p className="text-xs font-semibold text-gray-500">{label}</p>
      <p className="mt-1 font-display text-2xl font-bold text-brand-navy">
        {value}
        {/* note = a small word after the number, like "new this week" */}
        {note && <span className="ml-1.5 text-xs font-medium text-gray-500">{note}</span>}
      </p>
      {hint && <p className={`mt-1 text-xs ${HINT_COLOURS[hintTone] ?? HINT_COLOURS.flat}`}>{hint}</p>}
    </>
  );

  const box = `block rounded-2xl border p-3 shadow-sm ${TONES[tone] ?? TONES.plain}`;

  // With a href the whole card is a link (hover shows the orange border); without, a plain box.
  return href ? (
    <Link href={href} className={`${box} transition hover:border-brand-orange`}>{inside}</Link>
  ) : (
    <div className={box}>{inside}</div>
  );
}
