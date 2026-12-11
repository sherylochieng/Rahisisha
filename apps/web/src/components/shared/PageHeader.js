/**
 * FILE: apps/web/src/components/shared/PageHeader.js   (Week 30 Day 5, shared UI kit v1 + Batch C1c web)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/components/shared/PageHeader.md : the guide for this file.
 *  - apps/web/src/app/print/poster/page.js : (Week 31 Day 5) uses it for the print page title.
 *  - apps/web/src/lib/theme.js : the recipes (THEME) this component is built from.
 *  - apps/web/docs/src/lib/theme.md : the guide for those recipes.
 *  - apps/web/src/app/(authed)/stock/page.js : the Stock page title row.
 *
 * WHY THIS FILE EXISTS: every dashboard page starts with a title, a grey sentence and often one action button. One
 *      component keeps the title size and spacing the same on every page.
 *
 * WHY IMPORTANT: the page title is the first thing you see; if it changes size from page to page the dashboard feels
 *      unfinished.
 *
 * DANGER: none for data; a wrong title style only looks off. Keep the title short so it does not wrap next to the
 *      button.
 *
 * WHAT IT SOLVES: "Stock and Orders titles are not the same." Both are THEME.pageTitle (24px bold, Plus Jakarta Sans).
 *
 * SYSTEM DESIGN: layer = component (shared, presentational). Flow: page -> [PageHeader(title, subtitle, children)]. In:
 *      title, subtitle, children (the action button). Out: one div.
 *
 * SYSTEM DESIGN PRINCIPLE: DRY; single source of truth for the title look; slot (children) for the action.
 *
 * RULES: title 24px bold; subtitle 14px grey; the action sits on the right and wraps under on a phone.
 *
 * DECISIONS: children for the action, so each page chooses its own button.
 *
 * WHERE USED: the Stock page now; every dashboard page later.
 *
 * TRADEOFFS: only one action slot.
 *
 * HOW TO USE: <PageHeader title="Stock" subtitle="What you have now."><Link ...>+ Add product</Link></PageHeader>
 *
 * REUSE IN FUTURE PROJECTS: 1) A school fee tracker: use it for the fees list the same way, changing only the words you
 *      pass in. 2) A salon booking app: same on the Bookings page. Rahisisha-specific: the brand colours (set in
 *      tailwind.config.js and theme.js). General: all of the structure. Copy checklist: this file, theme.js,
 *      tailwind.config.js brand colours.
 *
 * WHEN SOMETHING GOES WRONG: the title is the wrong size -> the page writes its own h1 instead of using this.
 *
 * EXPLAINED PIECE BY PIECE: a flex row: title and subtitle on the left, the slot on the right.
 */

import { THEME } from '../../lib/theme';

// PageHeader: the title, a grey sentence, and room for one action button.
// Real life: "Stock", "What you have now...", and the "+ Add product" button on the right.
export default function PageHeader({ title, subtitle = '', children = null }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className={THEME.pageTitle}>{title}</h1>
        {subtitle && <p className={`mt-0.5 ${THEME.pageSubtitle}`}>{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}
