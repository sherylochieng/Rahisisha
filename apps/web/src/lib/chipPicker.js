// =============================================================================
// FILE: apps/web/src/lib/chipPicker.js   (Week 30 Day 3, marketplace filters that scale)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/lib/chipPicker.md  (its guide, explains every function line by line)
//   apps/web/tests/chipPicker.test.mjs  (tests every rule in this file)
//   apps/web/src/components/market/ChipPicker.js  (the client component that uses these rules)
//   apps/web/src/app/(market)/shops/page.js  (builds the chip lists and uses chipClass for its own chips)
//   apps/web/src/lib/marketplaceView.js  (writes the addresses the chips link to)
//
// WHY THIS FILE EXISTS
//   A marketplace grows. Today you have 3 categories and 2 towns; next year you may have 60 categories and 40
//   towns. A row of 100 chips cannot fit on a phone. These pure functions decide WHICH chips are shown up front,
//   which ones wait behind a "More" button, and how the search box inside that panel narrows the list.
//
// WHY IMPORTANT
//   The filters are how a shopper reaches the right shop. If they do not fit on the screen, shoppers stop
//   filtering and leave. Keeping the rules here (and not inside the component) means they are tested without a
//   browser and used the same way for categories, towns and any future filter.
//
// DANGER
//   If splitChips forgot the chip the shopper already picked, the page would show "Nairobi" selected nowhere:
//   the shopper would not see why the list is short and could not clear it. The test "the picked chip is always
//   shown" guards that. If filterChips were case sensitive, typing "shoe" would not find "Shoes".
//
// WHAT IT SOLVES
//   Real life: 40 towns. The row shows the 6 biggest towns (Nairobi, Mombasa, ...), plus "More towns (34)".
//   You tap it, type "kis", and "Kisumu" is one tap away. If you came by a link for Kisumu, Kisumu is shown in
//   the row even though it is a small town.
//
// SYSTEM DESIGN
//   Architecture: functional core (pure functions, no React, no network) used by a thin client component.
//   Layer: lib.
//   Flow: shops page (server) -> builds items [{ key, label, href, count }] -> ChipPicker (client) ->
//         rankChips / splitChips / filterChips / moreLabel -> chips drawn as links.
//   In: arrays of plain objects and strings. Out: new arrays and strings, the input is never changed.
//   Must never: import React, fetch data, read the address, or change its input.
//   Who depends on it: ChipPicker.js and the shops page. A change in the item shape needs both updated.
//   Scaling: all the work is on one short list in the browser, so 10 chips or 500 chips is a few microseconds.
//   Bad input: missing counts count as 0, a missing label never crashes, an unknown picked key shows nothing extra.
//   Two requests at once: not applicable, these are pure.
//   Where it sits in Rahisisha: marketplace web layer, next to marketplaceView.js (address rules).
//
// SYSTEM DESIGN PRINCIPLE
//   Functional core and imperative shell. DRY: one place for the chip look (chipClass), the ranking and the search.
//   Progressive disclosure: show the common choices first, hide the long tail behind one button.
//
// RULES
//   1. Chips are ranked by count, biggest first, ties by label A to Z, so the order never jumps around.
//   2. At most `max` chips are shown up front.
//   3. The chip the shopper picked is ALWAYS shown up front, even if it is small.
//   4. The "More" panel lists every chip, so the shopper can search the whole list.
//   5. Searching ignores capital letters and extra spaces.
//
// DECISIONS
//   Alternative 1: a dropdown select for towns. Rejected: a select cannot show counts nicely or search on phones.
//   Alternative 2: load more chips from the server when asked. Rejected: the full list is small (at most 50) and
//   one request is cheaper than many.
//   Alternative 3: always show all chips and scroll sideways. Kept for phones (the row scrolls) but not enough alone.
//
// WHERE USED
//   ChipPicker.js (the component) and shops/page.js (chipClass for the sort chips).
//
// TRADEOFFS
//   Gain: a screen that stays tidy at any size. Cost: one extra tap to reach a small category or town.
//   Change it when: you want "popular" chosen by something other than count (for example featured towns).
//
// HOW TO USE
//   import { rankChips, splitChips, filterChips, moreLabel } from '../lib/chipPicker.js';
//   const items = rankChips([{ key:'nairobi', label:'Nairobi', href:'/shops?town=nairobi', count:9 }, ...]);
//   const { shown, hiddenCount } = splitChips(items, 'kisumu', 6);   // 6 chips, the picked one included
//   const matches = filterChips(items, ' kis ');                      // [{ ... Kisumu ... }]
//   moreLabel('towns', hiddenCount);                                  // 'More towns (34)'
//
// REUSE IN FUTURE PROJECTS
//   Example 1, a salon booking app: services (hair, nails, ...) and branches as chips; copy this file and the
//   component, change the nouns. Example 2, a farm produce marketplace: crops and counties; same copy, same tests.
//   Rahisisha specific: the orange/navy chip look in chipClass. General: everything else.
//   Copy checklist: this file, chipPicker.test.mjs, ChipPicker.js; Tailwind colours (brand-orange, brand-navy).
//   First test to run: "the picked chip is always shown".
//   Ready-to-paste usage in another project:
//     const { shown } = splitChips(branches.map((b) => ({ key:b.id, label:b.name, href:`/book?branch=${b.id}`, count:b.bookings })), picked, 5);
//
// WHEN SOMETHING GOES WRONG
//   Symptom: the picked town is missing from the row. Cause: selectedKey does not match item.key (case or spelling).
//   Where to look: the page builds key as the lowercase town; the address holds the lowercase town.
//   Fix: make both sides use the same key (the page lowercases both).
//   Symptom: typing in the panel finds nothing. Cause: the label is empty or filterChips got a non-string.
//   Symptom: chips jump order. Cause: counts are missing, so everything ties; ties fall back to the label A to Z.
// =============================================================================

// =============================================================================
// EXPLAINED PIECE BY PIECE (simple words)
//   chipClass(on): the look of one chip (orange when picked, white when not).
//   rankChips(items): sort the chips, the biggest first.
//   splitChips(items, selectedKey, max): choose the chips for the row, always including the picked one.
//   filterChips(items, text): the chips whose name contains what was typed.
//   moreLabel(noun, hiddenCount): the words on the "More" button.
// =============================================================================

// chipClass(on) -> string of Tailwind classes
// What: the look of a filter chip. One place, so the sort chips, category chips and town chips match.
// Why: it used to be written inside the page; the new picker needs the very same look (DRY).
// Example: chipClass(true) is orange with an orange border; chipClass(false) is white with a grey border.
export function chipClass(on) {
  const base = 'inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-3 py-1 text-xs';
  return on
    ? `${base} border-brand-orange bg-orange-100 text-orange-800`
    : `${base} border-slate-300 bg-white text-brand-navy hover:border-brand-orange`;
}

// Turn anything into a clean lowercase word for comparing. null and numbers never crash.
// Example: '  KIS ' -> 'kis'.
function clean(value) {
  return String(value ?? '').trim().toLowerCase();
}

// rankChips(items) -> a NEW array, biggest count first
// What: sorts by count (missing counts as 0), then by label A to Z so equal counts keep a steady order.
// Why: shoppers expect the busiest category or town first, and a stable order stops chips jumping between visits.
// Example: [{label:'Shoes',count:2},{label:'Bags',count:9}] -> Bags, Shoes.
export function rankChips(items = []) {
  return [...items].sort((a, b) => {
    const byCount = (Number(b.count) || 0) - (Number(a.count) || 0);
    if (byCount !== 0) return byCount;
    return clean(a.label).localeCompare(clean(b.label));
  });
}

// splitChips(items, selectedKey, max) -> { shown, hiddenCount }
// What: picks the chips for the visible row.
//   items = already ranked chips. selectedKey = the key the shopper picked ('' for none). max = row size.
// How: take the first `max`. If the picked chip is not in them, it takes the last place (the smallest one
//   in the row steps back into the panel). The picked chip is therefore always visible.
// Why: see DANGER. Returns hiddenCount so the button can say "More towns (34)".
// Example: 10 chips, max 3, picked the 8th -> shown = chips 1, 2 and 8; hiddenCount = 7.
export function splitChips(items = [], selectedKey = '', max = 8) {
  const limit = Math.max(1, Number(max) || 8);
  if (items.length <= limit) return { shown: items, hiddenCount: 0 };
  const picked = clean(selectedKey);
  const first = items.slice(0, limit);
  let shown = first;
  if (picked && !first.some((c) => clean(c.key) === picked)) {
    const chosen = items.find((c) => clean(c.key) === picked);
    if (chosen) shown = [...first.slice(0, limit - 1), chosen];
  }
  return { shown, hiddenCount: items.length - shown.length };
}

// filterChips(items, text) -> the chips whose label contains the text
// What: the search box inside the "More" panel. Empty text returns everything.
// Why: with 40 towns, typing "kis" is quicker than reading all of them.
// Example: filterChips(towns, 'KIS') -> [Kisumu, Kisii].
export function filterChips(items = [], text = '') {
  const word = clean(text);
  if (!word) return items;
  return items.filter((c) => clean(c.label).includes(word));
}

// moreLabel(noun, hiddenCount) -> the words on the button
// Example: moreLabel('towns', 34) -> 'More towns (34)'.
export function moreLabel(noun, hiddenCount) {
  return `More ${noun} (${hiddenCount})`;
}
