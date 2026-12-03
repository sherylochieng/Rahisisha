// =============================================================================
// FILE: apps/web/src/lib/productSteps.js   (Week 30 Day 5, Product form revamp)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/lib/productSteps.md ........ its guide
//   apps/web/src/components/owner/ProductForm.js .. calls every function here (owns the state)
//   apps/web/src/components/owner/ProductStepTracker.js .. draws what stepStates() returns
//   apps/web/src/components/owner/FormCard.js ..... shows the summary line summaryFor() returns
//   apps/web/src/lib/productFields.js ............. validateAbout(): the name and price check we read
//   apps/web/src/lib/sizesTable.js ................ sizesTotal(): how many items are counted
//   apps/web/src/lib/productVisibility.js ......... describeVisibility(): the words for step 4
//   apps/web/tests/productSteps.test.mjs .......... its tests (docs/tests/productSteps.test.md)
//
// WHY THIS FILE EXISTS
//   The new Add/Edit product screen has a tracker pinned at the top (Photos, About, Add stock, Who can see it,
//   Check and add). Each dot must be: a tick (passed and fine), red with "!" (passed but something is wrong),
//   the current one, or still to do. This file decides that, and writes the one-line summary each folded card shows.
//
// WHY IMPORTANT
//   If this decision lived inside JSX, the tracker, the card and the bottom bar could disagree: the tracker says
//   "all good" while the bar says "fix About". One pure function means one answer for all three.
//
// DANGER
//   1. A step is only red when the owner has already LEFT it (n < furthest). A step she has not reached yet must
//      never be red: it would scold her for a form she has not filled in.
//   2. The words must match what validateAbout() really checks. If the check changes, the words change here.
//   3. Pure functions only: no React, no fetch. Imports end in ".js" so `node --test` can load this file.
//
// WHAT IT SOLVES
//   Real life: Amina skips the price, taps Next twice and arrives at "Who can see it". The tracker shows About in red
//   with "About: price missing". She taps it, types 1800, and the dot turns into an orange tick.
//
// SYSTEM DESIGN
//   Layer: lib (functional core). Flow: ProductForm state -> stepProblems() / stepStates() / summaryFor() ->
//   ProductStepTracker + FormCard. In: plain values from the form. Out: plain arrays and strings.
//   Must never: change state, call the API, choose colours (the components do that).
//   Scale: five steps, a few string checks: free for 1 shop or 10,000.
//
// SYSTEM DESIGN PRINCIPLE
//   Functional core, imperative shell (decisions here, drawing in components). Single source of truth (one place
//   decides what is wrong). Separation of concerns.
//
// RULES
//   1. TRACKER_STEPS are numbered 1..5 and match the five cards.
//   2. stepProblems() returns text only for step 2 (About) and step 3 (Add stock). Photos and Who can see it can
//      never block saving, so they never turn red; the checklist on step 5 warns about them instead.
//   3. stepStates(): current -> 'current'; left behind with a problem -> 'problem'; left behind and fine -> 'done';
//      not reached -> 'todo'.
//   4. summaryFor() never invents numbers: it only repeats what the owner typed.
//
// WHY IT IS USED
//   ProductForm calls it on every render. Without it the colours and words would be tangled into the markup.
//
// PRACTICAL EXAMPLE
//   stepProblems({ name: 'Dress', price: '', stockAnswered: true, nudgePending: false, sizesOk: true })
//     -> { 2: 'price missing', 3: null }
//
// DECISIONS
//   - Words are short ("price missing") because they sit under a dot on a phone.
//   - `furthest` is passed in (not stored here) so the file stays pure.
//
// WHERE USED
//   components/owner/ProductForm.js
//
// TRADEOFFS
//   + Tested in plain Node. - Step wording is duplicated in TRACKER_STEPS and the card titles in ProductForm; change both.
//
// HOW TO USE
//   import { stepProblems, stepStates, summaryFor } from '../../lib/productSteps.js';
//   const problems = stepProblems({ name, price, stockAnswered, nudgePending, sizesOk });
//   const dots = stepStates({ current: step, furthest, problems });   // [{ n, label, state, note }]
//
// REUSE IN FUTURE PROJECTS
//   (a) Salon booking app: steps Service, Time, Details, Confirm. Copy this file, rename TRACKER_STEPS, rewrite
//       stepProblems() for "no time chosen". Keep stepStates() as it is.
//   (b) School fee tracker: steps Pupil, Fees, Payment, Receipt, same idea.
//   Copy checklist: this file, ProductStepTracker.js, the test. First test: node --test tests/productSteps.test.mjs.
//   General: stepStates(). Specific to Rahisisha: the words and stepProblems().
//
// WHEN SOMETHING GOES WRONG
//   - A dot is red though the owner never visited that step: `furthest` is wrong in the form (it must be the highest
//     step reached, not the current one).
//   - A dot is a tick though the price is empty: stepProblems() was fed the wrong `price`; log it in ProductForm.
//   - The test "red only after leaving" fails: someone made stepStates() mark the current step red.
// =============================================================================
// EXPLAINED PIECE BY PIECE
//   TRACKER_STEPS = THE FIVE DOTS' NAMES.   stepProblems = "WHAT IS WRONG RIGHT NOW?"
//   stepStates    = "WHICH COLOUR IS EACH DOT?"   summaryFor = "THE ONE LINE ON A FOLDED CARD".
// =============================================================================

import { validateAbout } from './productFields.js';
import { sizesTotal } from './sizesTable.js';
import { describeVisibility } from './productVisibility.js';

// The five dots. `label` is the name under the dot; `short` is the word used in "About: price missing".
export const TRACKER_STEPS = [
  { n: 1, label: 'Photos', short: 'Photos' },
  { n: 2, label: 'About', short: 'About' },
  { n: 3, label: 'Add stock', short: 'Stock' },
  { n: 4, label: 'Who can see it', short: 'Visibility' },
  { n: 5, label: 'Check and add', short: 'Check' },
];

// stepProblems: what is wrong on step 2 and step 3 right now (null = nothing wrong).
//   Example: { name: '', price: '1800' } -> step 2 says "name missing".
export function stepProblems({ name, price, stockAnswered, nudgePending, sizesOk }) {
  const about = validateAbout({ name, price });
  let aboutText = null;
  if (about.name && about.price) aboutText = 'name and price missing';
  else if (about.name) aboutText = 'name missing';
  else if (about.price) aboutText = String(price ?? '').trim() === '' ? 'price missing' : 'price not valid';

  let stockText = null;
  if (!stockAnswered) stockText = 'choose an answer';
  else if (nudgePending) stockText = 'answer the question';
  else if (!sizesOk) stockText = 'check the sizes';

  return { 2: aboutText, 3: stockText };
}

// stepStates: the colour state of each dot.
//   current = the step on screen; furthest = the highest step she has reached;
//   problems = what stepProblems() returned.
export function stepStates({ current, furthest, problems = {} }) {
  return TRACKER_STEPS.map((s) => {
    const problem = problems[s.n] ?? null;
    let state = 'todo';
    if (s.n === current) state = 'current';
    else if (s.n < furthest) state = problem ? 'problem' : 'done';
    return {
      n: s.n,
      label: s.label,
      state,
      note: state === 'problem' ? `${s.short === 'Stock' ? 'Add stock' : s.short}: ${problem}` : '',
    };
  });
}

// stockSummary: "Has choices, 3 rows, 10 in stock" or "12 in stock" or "Not counted yet".
export function stockSummary(sizes) {
  const total = sizesTotal(sizes);
  if (sizes.hasOptions) {
    const rows = sizes.rows.length;
    return `Has choices · ${rows} ${rows === 1 ? 'row' : 'rows'} · ${total} in stock`;
  }
  return total > 0 ? `${total} in stock` : 'Not counted yet';
}

// summaryFor: the line shown on a folded card (steps 1 to 4). Step 5 has none.
export function summaryFor(n, { photosCount = 0, name = '', price = '', categoryName = '', sizes, status = 'active', listInMarketplace = false }) {
  if (n === 1) return photosCount > 0 ? `${photosCount} ${photosCount === 1 ? 'photo' : 'photos'} added` : 'No photo yet';
  if (n === 2) {
    return [String(name).trim(), String(price).trim() ? `KES ${String(price).trim()}` : '', categoryName].filter(Boolean).join(' · ');
  }
  if (n === 3) return sizes ? stockSummary(sizes) : '';
  if (n === 4) return describeVisibility({ status, listInMarketplace });
  return '';
}
