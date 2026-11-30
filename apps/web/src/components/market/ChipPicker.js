'use client';
// =============================================================================
// FILE: apps/web/src/components/market/ChipPicker.js   (Week 30 Day 3, marketplace filters that scale)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/components/market/ChipPicker.md  (its guide, line by line)
//   apps/web/src/lib/chipPicker.js  (the rules it uses: rankChips, splitChips, filterChips, moreLabel, chipClass)
//   apps/web/tests/chipPicker.test.mjs  (tests those rules)
//   apps/web/src/app/(market)/shops/page.js  (uses it twice: categories and towns)
//
// WHY THIS FILE EXISTS
//   One row of filter chips that stays tidy however many choices exist. It shows the busiest few, always
//   including the one you picked, and a "More ..." button opens a small panel with a search box and the full list.
//
// WHY IMPORTANT
//   With 60 categories and 40 towns, a plain chip row fills the screen on a phone and pushes the shops out of
//   sight. This is the difference between a marketplace that works at 3 shops and one that works at 3,000.
//
// DANGER
//   Every chip is a normal link, so the address stays the state. If this file turned chips into buttons that
//   only change React state, shared links and the Back button would stop working. Keep them links.
//   It must stay a small client component: only the open/closed state and the typed word live here.
//
// WHAT IT SOLVES
//   Real life: a shopper on a phone taps "More towns (34)", types "kis", taps "Kisumu (3)" and the page reloads
//   showing only Kisumu shops. The panel closes by itself.
//
// SYSTEM DESIGN
//   Architecture: server page + small client island. Layer: component (client).
//   Flow: shops page (server) -> builds items with ready-made hrefs -> <ChipPicker> -> chips are <Link>s ->
//         the browser goes to the new address -> the server page renders again with the new filter.
//   In: items [{ key, label, href, count }], selectedKey, max, noun, allChip. Out: markup. Must never: fetch data
//   or build addresses (the page does that, so one place knows the address rules).
//   Scaling: renders at most `max` chips plus the panel list (the API sends at most 50 towns and the categories
//   list is short), so cost does not grow with the number of shops.
//   Where it sits: market components, next to SearchBar.js and ShopCard.js.
//
// SYSTEM DESIGN PRINCIPLE
//   Progressive disclosure, URL as state, DRY (the same component for categories, towns and any later filter),
//   functional core (the rules live in lib/chipPicker.js).
//
// RULES
//   1. The row never shows more than `max` chips plus the "More" button.
//   2. The picked chip is always in the row.
//   3. The panel lists everything and filters as you type.
//   4. Tapping any chip in the panel closes it. Escape closes it too.
//   5. The panel opens BELOW the row (not inside it) because the row scrolls sideways and would clip it.
//
// DECISIONS
//   Alternative: the HTML <details> element (no JavaScript). Rejected because we also need the search box and the
//   closing on tap, which need state. Alternative: a custom hook (useChipSearch). Not needed: the only state is two
//   useState values, and the rules are already pure functions in lib/chipPicker.js. A hook would add a file with
//   nothing to share.
//
// WHERE USED
//   shops/page.js, for "category" and "town".
//
// TRADEOFFS
//   Gain: tidy at any size, still shareable links. Cost: a little JavaScript on the shops page.
//   Change it when: you want a full-screen sheet on phones (swap the panel markup, keep the props).
//
// HOW TO USE
//   <ChipPicker
//     noun="towns"
//     selectedKey={params.town}
//     max={6}
//     allChip={{ label: 'Anywhere', href: here({ town: '' }), icon: 'ti-map-pin' }}
//     showCount   // optional, default true: writes 'Nairobi (3)'
//     items={townItems}   // [{ key:'nairobi', label:'Nairobi', href:'/shops?town=nairobi', count:3 }, ...]
//   />
//
// REUSE IN FUTURE PROJECTS
//   Example 1, a salon booking app: <ChipPicker noun="branches" items={branchItems} ... /> with hrefs like
//   /book?branch=westlands. Example 2, a school fees tracker: classes as chips on the fee list.
//   Rahisisha specific: the chip colours. General: everything else.
//   Copy checklist: this file, lib/chipPicker.js and its test, Tailwind brand colours; first test to run:
//   "the picked chip is always shown". Imagined project snippet:
//     <ChipPicker noun="crops" selectedKey={crop} items={crops.map((c) => ({ key:c.slug, label:c.name, href:`/market?crop=${c.slug}`, count:c.farms }))} />
//
// WHEN SOMETHING GOES WRONG
//   Symptom: the "More" button never appears. Cause: you passed `max` bigger than the number of items; that is
//   correct, nothing is hidden. Symptom: tapping a chip in the panel changes the page but the panel stays open.
//   Cause: the onClick that closes it was removed. Symptom: picked chip not highlighted. Cause: item.key and
//   selectedKey differ in spelling or case.
// =============================================================================

// =============================================================================
// EXPLAINED PIECE BY PIECE (simple words)
//   The row: an optional "All" chip, the chosen few chips, then the "More" button.
//   The panel: a search box and the full list, shown only while open.
//   open: is the panel showing. text: what was typed in the panel's search box.
// =============================================================================
import Link from 'next/link';
import { useState } from 'react';

import { chipClass, filterChips, moreLabel, rankChips, splitChips } from '../../lib/chipPicker';

// ChipPicker({ items, selectedKey, max, noun, allChip })
//   items: [{ key, label, href, count? }]  every choice, each with its finished address.
//   selectedKey: the key now picked ('' for none).  max: chips in the row (default 8).
//   noun: plural word for the button and the search box, e.g. 'towns'.
//   allChip: { label, href, icon? } the "no filter" chip shown first (on when nothing is picked).
//   showCount: write the count in brackets after the label (default true). Categories pass false because their
//   count is products, not shops, and is only used to put the busiest first.
export default function ChipPicker({ items = [], selectedKey = '', max = 8, noun = 'choices', allChip = null, showCount = true }) {
  // open: panel showing or not. text: the panel's search word. Both are only about this screen, not the address.
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');

  // Rank once, then choose the row. The panel uses the full ranked list.
  const ranked = rankChips(items);
  const { shown, hiddenCount } = splitChips(ranked, selectedKey, max);
  const matches = filterChips(ranked, text);
  const picked = String(selectedKey || '').toLowerCase();

  // Close the panel and clear the search word (used after a tap and on Escape).
  function close() {
    setOpen(false);
    setText('');
  }

  // One chip as a link. The count, when there is one, is written in brackets: "Nairobi (3)".
  function chip(item) {
    const on = picked !== '' && String(item.key).toLowerCase() === picked;
    return (
      <Link key={item.key} href={item.href} onClick={close} className={chipClass(on)}>
        {item.label}{showCount && item.count != null ? ` (${item.count})` : ''}
      </Link>
    );
  }

  // Nothing to choose from: draw nothing (the page then has no empty row).
  if (items.length === 0) return null;

  return (
    <div className="mt-2">
      {/* The row. It scrolls sideways on a small phone if the few chips still do not fit. */}
      <div className="flex gap-2 overflow-x-auto pb-0.5">
        {allChip && (
          <Link href={allChip.href} onClick={close} className={chipClass(picked === '')}>
            {allChip.icon && <i className={`ti ${allChip.icon}`} aria-hidden="true" />}{allChip.label}
          </Link>
        )}
        {shown.map(chip)}
        {hiddenCount > 0 && (
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            className={`${chipClass(false)} border-dashed`}
          >
            {moreLabel(noun, hiddenCount)}
            <i className={`ti ${open ? 'ti-chevron-up' : 'ti-chevron-down'}`} aria-hidden="true" />
          </button>
        )}
      </div>

      {/* The panel: opens below the row because the row would clip it. Escape closes it. */}
      {open && (
        <div
          className="mt-2 rounded-xl border border-slate-300 bg-white p-2.5"
          onKeyDown={(e) => { if (e.key === 'Escape') close(); }}
        >
          <label className="sr-only" htmlFor={`find-${noun}`}>Find in {noun}</label>
          <input
            id={`find-${noun}`}
            type="search"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={`Find in ${noun}`}
            autoFocus
            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-brand-navy outline-none focus:border-brand-orange"
          />
          {/* The list scrolls inside the panel, so 50 choices never push the shops far down. */}
          <div className="mt-2 flex max-h-56 flex-wrap gap-2 overflow-y-auto">
            {matches.length > 0 ? matches.map(chip) : <p className="px-1 py-2 text-xs text-slate-500">Nothing matches “{text}”.</p>}
          </div>
        </div>
      )}
    </div>
  );
}
