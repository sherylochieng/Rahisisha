/**
 * FILE: apps/web/src/components/shared/SectionCard.js   (Week 31 Day 1, Overview in the shared look)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/components/shared/SectionCard.md : the guide for this file.
 *  - apps/web/src/lib/theme.js : THEME.sectionCard (the box) and THEME.panelTitle (the heading) are the recipes used here.
 *  - apps/web/src/app/(authed)/dashboard/page.js : Sales this week, Best sellers and Latest products sit inside it.
 *  - apps/web/src/components/owner/BestEarners.js : the Best earners card is built on it.
 *  - apps/web/tests/overviewLayout.test.mjs : checks the Overview uses it and that it stays a plain, state-free component.
 *
 * WHY THIS FILE EXISTS: every Overview box repeated the same long class text ("rounded-2xl border border-gray-100 bg-white
 *      p-4 shadow-sm") and its own heading. This is the one titled box, in the Stock and Products look (grey-200 border,
 *      no shadow), with an optional small thing on the right of the heading (a tag, a period, a link).
 * WHY IMPORTANT: change the box look once here and every card follows. Without it the cards drift apart again.
 * DANGER: it draws what it is given and nothing else. Do not fetch data or add state inside it. If a card needs data, the
 *      page fetches it and passes it down.
 * WHAT IT SOLVES: "Overview cards look different from Stock cards." Real life: "Sales this week" with a "This week" tag on
 *      the right, then the bars underneath.
 *
 * SYSTEM DESIGN: layer = component (shared, presentational). Flow: page -> [SectionCard] -> children. In: title, aside,
 *      className, children. Out: a <section> labelled by its heading (screen readers can jump to it). No state, no
 *      JavaScript sent to the phone (it works inside Server Components).
 * SYSTEM DESIGN PRINCIPLE: DRY; composition (children go inside); accessibility (aria-labelledby ties the heading to the box).
 * RULES: title is required text. aside is optional and sits on the right of the heading. className ADDS to the box (for
 *      example lg:col-span-2); it never replaces the look. id values are made from the title so two cards never clash.
 * DECISIONS: a new shared file instead of copying the box into each card. The heading uses THEME.panelTitle (16px display).
 * WHERE USED: Overview (dashboard) only for now; Sales, Inbox and Payments adopt it later, each with a mockup first.
 * TRADEOFFS: two boxes exist for a short time (this and the older white cards on pages not moved yet).
 *
 * HOW TO USE: <SectionCard title="Best sellers" aside={<TagPill tag={{ text: 'This week', tone: 'blue' }} />}>...</SectionCard>
 *
 * REUSE IN FUTURE PROJECTS: 1) A school fee tracker: <SectionCard title="Unpaid fees">...rows...</SectionCard> on the home page.
 *      2) A salon app: <SectionCard title="Today's bookings" aside="12 booked">. Rahisisha-specific: the grey and brand colours
 *      come from theme.js. General: all of the structure. Copy checklist: this file, theme.js, tailwind.config.js brand colours.
 *
 * WHEN SOMETHING GOES WRONG: the box has no border -> the file is outside tailwind.config.js "content" or THEME.sectionCard
 *      was edited. Two cards share an id -> two cards were given the same title; give them different titles.
 *
 * EXPLAINED PIECE BY PIECE: make an id from the title, draw the box, draw the heading row (title left, aside right), draw the children.
 */

import { THEME } from '../../lib/theme';

// idFromTitle: "Best sellers" -> "card-best-sellers". Used so the heading and the box can point at each other (screen readers).
function idFromTitle(title) {
  return 'card-' + String(title).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

// SectionCard: the titled box.
// Real life: <SectionCard title="Sales this week" aside={...}> then the week bars as children.
export default function SectionCard({ title, aside = null, className = '', children }) {
  const headingId = idFromTitle(title);
  return (
    <section aria-labelledby={headingId} className={`${THEME.sectionCard} ${className}`.trim()}>
      {/* Heading row: the title on the left, the small extra on the right. items-center keeps a tag level with the words. */}
      <div className="flex items-center justify-between gap-2">
        <h2 id={headingId} className={THEME.panelTitle}>{title}</h2>
        {aside}
      </div>
      {/* The card's content. mt-3 gives the same gap under every heading. */}
      <div className="mt-3">{children}</div>
    </section>
  );
}
