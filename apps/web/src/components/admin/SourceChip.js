// =============================================================================
// FILE: apps/web/src/components/admin/SourceChip.js   (Week 31 Day 5, shows where a shop joined from in the admin)
// =============================================================================
//
// RELATED FILES
//
//   apps/web/docs/src/components/admin/SourceChip.md  .. the guide for this file
//   apps/web/src/lib/signupSource.js  .. cleanSource and sourceLabel
//   apps/web/src/components/admin/ShopsTable.js  .. shows it in every row
//   apps/web/src/components/admin/ShopSummary.js  .. shows it on a shop page
//   apps/web/src/components/admin/ShopStatusChip.js  .. the sister pill it follows in look
//   apps/web/tests/signupSourceWiring.test.mjs  .. checks both screens use this one component
//
// -----------------------------------------------------------------------------
//
// WHY THIS FILE EXISTS
//
//   The shops list and the shop page both need to show the same small label. Written once here, both screens always look and behave the same.
//   Real life: head office sees a grey pill Poster beside a shop that joined from a poster.
//
// -----------------------------------------------------------------------------
//
// WHY IMPORTANT
//
//   Head office reads this to judge if posters work. A label that looks different on two screens causes mistakes.
//
// -----------------------------------------------------------------------------
//
// DANGER
//
//   If the word is not cleaned, odd text from the database could be shown. If a screen writes its own pill, the two screens drift apart.
//
// -----------------------------------------------------------------------------
//
// WHAT IT SOLVES
//
//   Real life: you add a new channel word, flyer, and it shows as Flyer in both screens with no code change.
//
// -----------------------------------------------------------------------------
//
// SYSTEM DESIGN
//
//   Layer: component.
//
//   Flow: adminApi -> ShopsTable and ShopSummary -> [SourceChip] -> screen.
//
//   Layer: component (server-safe, no state).
//
//   It takes in: a source word or null. It gives out: a pill or a dash.
//   It must never call the API.
//   It must never fetch private data or change anything.
//
// -----------------------------------------------------------------------------
//
// SYSTEM DESIGN PRINCIPLE
//
//   Single source of truth, separation of concerns, DRY (one place for each job).
//
// -----------------------------------------------------------------------------
//
// RULES
//
//   1. One component for both screens.
//
//   2. Only a clean word is shown.
//
//   3. No source shows a dash with an accessible name.
//
// -----------------------------------------------------------------------------
//
// WHY IT IS USED
//
//   Used by components/admin/ShopsTable.js and components/admin/ShopSummary.js.
//
// -----------------------------------------------------------------------------
//
// PRACTICAL EXAMPLE
//
//   <SourceChip source={shop.signupSource} />
//
// -----------------------------------------------------------------------------
//
// DECISIONS
//
//   A component versus text in each screen: two screens need it, so one component (DRY). A colour per source versus one grey look: one look, because the colour carries no meaning yet.
//
// -----------------------------------------------------------------------------
//
// WHERE USED
//
//   components/admin/ShopsTable.js and components/admin/ShopSummary.js.
//
// -----------------------------------------------------------------------------
//
// TRADEOFFS
//
//   Gain: consistent. Cost: all sources look alike. Change when: you want colours per channel.
//
// -----------------------------------------------------------------------------
//
// HOW TO USE
//
//   1. import SourceChip from './SourceChip';
//   2. <SourceChip source={shop.signupSource} />
//
// -----------------------------------------------------------------------------
//
// REUSE IN FUTURE PROJECTS
//
//   1. Salon booking app: show the booking channel on the bookings list.
//
//   2. School fee tracker: show how each parent joined.
//
//   Copy checklist: copy SourceChip.js and signupSource.js, no packages. Rahisisha-specific: the wording and brand colours. General: the structure.
//
// -----------------------------------------------------------------------------
//
// WHEN SOMETHING GOES WRONG
//
//   Symptom: every shop shows a dash. Cause: the API does not return signupSource, or the migration is not run on that database. Fix: check GET /v1/admin/shops.
//
// -----------------------------------------------------------------------------
//
// EXPLAINED PIECE BY PIECE
//
//   One pill when there is a clean word, one dash when there is not.
//
// =============================================================================
import { cleanSource, sourceLabel } from '../../lib/signupSource';

// SourceChip = the small pill that says where a shop joined from, for the platform admin. No source shows a dash.
// Real life: a shop that joined from a poster shows a pill "Poster"; a shop that came by itself shows "—".
export default function SourceChip({ source }) {
  // cleanSource makes sure only a safe word is ever written on the page; the text is also escaped by React.
  if (!cleanSource(source)) return <span className="text-slate-600" aria-label="No source">—</span>;
  return (
    <span className="inline-block rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-800">
      {sourceLabel(source)}
    </span>
  );
}
