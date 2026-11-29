// =============================================================================
// FILE: apps/web/src/components/shared/ToggleSwitch.js   (Week 30 Day 3, Products page, step 2b)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/components/shared/ToggleSwitch.md  (its guide)
//   apps/web/src/components/owner/ProductRow.js  (uses it twice per row)
//   apps/web/src/hooks/useProductSwitch.js  (provides on, busy, toggle)
//
// WHY THIS FILE EXISTS
//   The Products page has two switches per product. This is the one drawing of a switch. It knows nothing about products.
//
// WHY IMPORTANT
//   A switch drawn twice with small differences ends up looking different on each screen. One piece keeps them identical and accessible.
//
// DANGER
//   1. It must be role="switch" with aria-checked, otherwise a screen reader announces a plain button and the owner cannot tell on from off.
//   2. It must be disabled while saving so two taps cannot send two requests.
//
// WHAT IT SOLVES
//   Real life: "Visible to buyers" shows an orange switch with the knob on the right; tapping it flips it.
//
// SYSTEM DESIGN
//   Layer: shared component (drawing only). Flow: ProductRow -> useProductSwitch -> ToggleSwitch. In: on, busy, onToggle, labelId. Out: a button.
//   Must never: save anything or decide what on means. Scale: one tiny element per switch.
//
// SYSTEM DESIGN PRINCIPLE
//   Separation of concerns (the hook decides, the component draws); accessibility by design.
//
// RULES
//   1. Orange when on, grey when off. 2. 40 x 22 px track, 16 px knob. 3. labelId points to the words beside it.
//
// WHY IT IS USED
//   ProductRow draws it twice per product. It lives in components/shared so any other screen can use it.
//
// PRACTICAL EXAMPLE
//   <ToggleSwitch on={vis.on} busy={vis.busy} onToggle={vis.toggle} labelId="vis-123" />
//
// DECISIONS
//   - Colour plus knob position: the state is clear without colour (colour-blind owners).
//   - A real <button>: works with keyboard (Space or Enter) for free.
//
// WHERE USED
//   components/owner/ProductRow.js (two per row).
//
// TRADEOFFS
//   + Tiny and accessible. - No label of its own; the caller supplies words and labelId.
//
// HOW TO USE
//     <span id="x">Accept online bookings</span>
//     <ToggleSwitch on={on} busy={busy} onToggle={toggle} labelId="x" />
//
// REUSE IN FUTURE PROJECTS
//   (a) A salon app: "Accept online bookings" per service. (b) A school app: "Show to parents" per notice. Copy the file; change the brand colours only.
//
// WHEN SOMETHING GOES WRONG
//   - The switch does not move: the parent is not passing a changing `on` (use useProductSwitch).
//   - Screen reader says only "button": role or aria-checked was removed.
//   - Switch looks faded and does nothing: `busy` is stuck true because the save never finished.
//
// =============================================================================
// EXPLAINED PIECE BY PIECE
//   button role=switch  = THE SWITCH (keyboard and screen reader friendly).
//   on / busy           = STATE FROM THE CALLER.
//   span knob           = THE ROUND KNOB, moves left or right.
// =============================================================================


// ToggleSwitch: an on/off switch. It only DRAWS; the caller decides what on and off mean.
//   on       true = switched on (orange, knob right)
//   busy     true while a save is running (the switch is disabled and slightly faded)
//   onToggle called when the owner taps it
//   labelId  the id of the words next to it, so a screen reader says "Visible to buyers, on"
export default function ToggleSwitch({ on, busy = false, onToggle, labelId }) {
  return (
    // role="switch" + aria-checked tell a screen reader this is an on/off switch, not a plain button.
    // 40 x 22 px track; the colour changes with the state so it is clear even without reading words.
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-labelledby={labelId}
      disabled={busy}
      onClick={onToggle}
      className={`relative h-[22px] w-10 shrink-0 rounded-full transition-colors disabled:opacity-60 ${
        on ? 'bg-brand-orange' : 'bg-gray-300'
      }`}
    >
      {/* The round knob. left-[21px] = right end, left-[3px] = left end of the 40 px track. */}
      <span
        aria-hidden="true"
        className={`absolute top-[3px] h-4 w-4 rounded-full bg-white shadow transition-all ${
          on ? 'left-[21px]' : 'left-[3px]'
        }`}
      />
    </button>
  );
}
