'use client';

/**
 * FILE: apps/web/src/components/shared/SortSelect.js   (Week 30 Day 5, Batch C1b)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/components/shared/SortSelect.md : guide.
 *  - apps/web/src/components/owner/StockToolbar.js : uses it for "Lowest stock first" etc.
 *  - apps/web/src/lib/stockView.js : STOCK_SORTS is the list of choices.
 *  - apps/web/src/components/owner/ProductsSortSelect.js : the older Products-only sort box with the same look.
 *
 * (Same day: 44 px high and rounded-xl, the same height as the search box and the category box, so the toolbar lines up.)
 *
 * WHY THIS FILE EXISTS: the Stock page and (next) the Products page need the same sort box; this one is generic.
 * WHY IMPORTANT: one look and one behaviour for "order of the list" everywhere.
 * DANGER: a missing label would make the box unreadable for screen readers.
 * WHAT IT SOLVES: choose "Newest first" or "Name A to Z" without caring which page you are on.
 * SYSTEM DESIGN: presentational component; parent owns the value and the URL. Toolbar -> SortSelect -> onChange(value).
 * SYSTEM DESIGN PRINCIPLE: controlled component, DRY.
 * RULES: choices come from the parent as [{value,label}]; navy arrow, orange tint like the other sort box.
 * DECISIONS: props instead of reading the URL, so it works on any page.
 * TRADEOFFS: slightly more wiring in the parent.
 * HOW TO USE: <SortSelect id="stock-sort" label="Order of the list" value={sort} choices={STOCK_SORTS} onChange={setSort} />
 * REUSE IN FUTURE PROJECTS: any list (bookings, invoices): pass your own choices.
 * WHEN SOMETHING GOES WRONG: box shows the first choice always -> value does not match any choice value.
 */

// ARROW: the small navy chevron drawn as a background picture (a native select has no arrow once appearance is off).
const ARROW =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath d='M1 1l5 5 5-5' fill='none' stroke='%230F172A' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E\")";

export default function SortSelect({ id, label, value, choices, onChange }) {
  return (
    <>
      {/* Hidden label for screen readers. */}
      <label className="sr-only" htmlFor={id}>{label}</label>
      {/* (6 Dec, phone fix) flex-1 + min-w-0 share the phone line with the category picker; from sm up it is 170px as before. */}
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-11 min-w-0 flex-1 appearance-none sm:w-[170px] sm:flex-none rounded-xl border border-orange-300 bg-orange-100 bg-no-repeat py-2 pl-3 pr-9 text-sm font-semibold text-brand-navy"
        style={{ backgroundImage: ARROW, backgroundPosition: 'right 12px center' }}
      >
        {choices.map((c) => (
          <option key={c.value} value={c.value}>{c.label}</option>
        ))}
      </select>
    </>
  );
}
