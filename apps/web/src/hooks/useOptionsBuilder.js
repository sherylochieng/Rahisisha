'use client';

// =============================================================================
// FILE: apps/web/src/hooks/useOptionsBuilder.js   (Week 30 Day 3, Batch 4c-4)
// =============================================================================
//
// RELATED FILES
//   - apps/web/docs/src/hooks/useOptionsBuilder.md ............. this file's guide
//   - apps/web/src/lib/optionsBuilder.js ....................... every rule; this hook only wires them to React
//   - apps/web/src/components/owner/SizesTable.js .............. uses it for the step-1 boxes
//   - apps/web/src/components/owner/OptionsBuilder.js .......... uses it for every tap and every row edit
//   - apps/web/src/components/owner/ProductForm.js ............. owns the `sizes` state and its setter
//
// WHY THIS FILE EXISTS
//   TWO components need the same three things: the ticks for the current `sizes` (builderFromSizes),
//   "rebuild the rows after a tap" (applyBuilder + onChange), and "edit or remove one row". Without
//   this hook each would repeat them and one would drift. Here they exist once.
//
// WHY IMPORTANT
//   The card must make ONE decision about whether to show the tap screen or the old typed table, and
//   the tap screen must make the SAME decision. A single hook means they cannot disagree.
//
// DANGER
//   1. The hook keeps NO state of its own; `sizes` and `onChange` come from the parent (ProductForm).
//      A second copy would make the form and the screen show different rows.
//   2. `builder` is null for products that must stay on the old table. Callers MUST check for null.
//   3. Functions here return nothing from onChange: the parent's setState is the only writer.
//
// WHAT IT SOLVES
//   Real life: Mama Njeri taps Colour. SizesTable and OptionsBuilder both read the same ticks and the
//   same rebuilt rows, because both got them from this hook.
//
// SYSTEM DESIGN
//   Layer: custom hook (web).
//   Owner taps -> component -> THIS HOOK -> lib/optionsBuilder.js (pure) -> onChange(sizes) -> ProductForm state.
//   In: sizes, onChange. Out: { builder, change, setRow, removeRow, fillAll, switchTo }.
//   Must never: call the API, hold its own copy of the rows, or contain a rule (rules live in the lib).
//   Scale: recomputes the ticks only when `sizes` changes (useMemo).
//
// SYSTEM DESIGN PRINCIPLE
//   - Separation of concerns: lib decides, hook wires, components draw.
//   - DRY: one place to read the ticks and rebuild rows.
//   - Single source of truth: the parent's `sizes`.
//
// RULES
//   1. builder = builderFromSizes(sizes), recalculated only when sizes changes.
//   2. change(nextBuilder) = onChange(applyBuilder(sizes, nextBuilder)).
//   3. switchTo(want) returns true when the tap screen handled it, false when the caller must use its
//      old switch (the product is on the old typed table).
//
// WHY IT IS USED
//   SizesTable.js (step 1) and OptionsBuilder.js (everything else).
//
// PRACTICAL EXAMPLE
//   const { builder, change, setRow, removeRow, fillAll, switchTo } = useOptionsBuilder(sizes, onChange);
//   change(toggleKind(builder, 'colour'));     // tap Colour
//   setRow(row.key, { stock: '5' });           // type 5 in a row
//   if (!switchTo(true)) legacyToggle();       // step 1 box
//
// DECISIONS (and what we rejected)
//   - A hook instead of a context: only two components need it and both receive sizes from the same parent.
//   - The pure decisions stayed in lib/optionsBuilder.js so they are tested with `node --test` and no browser.
//
// WHERE USED
//   components/owner/SizesTable.js, components/owner/OptionsBuilder.js.
//
// TRADEOFFS
//   + One wiring, easy to test through the lib.   - A tiny indirection to learn.
//
// HOW TO USE
//   Call it at the top of the component with (sizes, onChange). Use `builder` to draw; call the others on events.
//
// REUSE IN FUTURE PROJECTS
//   1. A salon booking app: same shape, `builder` = chosen service lengths and stylists, change() rebuilds the price rows.
//   2. A school fee tracker: `builder` = classes and terms; change() rebuilds the fee rows.
//   Copy this file with your own lib file that exports the same five functions. First test: switchTo on an empty form.
//
// WHEN SOMETHING GOES WRONG
//   - The screen and the card disagree about which table to show: one of them is not using this hook.
//   - Taps do nothing: the parent's onChange is not the setter of the `sizes` state.
// =============================================================================
//
// EXPLAINED PIECE BY PIECE
//   builder   = THE TICKS ON THE FORM, READ BACK FROM THE ROWS.
//   change    = TICK SOMETHING AND LET THE ROWS REWRITE THEMSELVES.
//   setRow    = TYPE IN ONE LINE.   removeRow = CROSS OUT ONE LINE.
//   fillAll   = WRITE THE SAME NUMBER IN EVERY LINE.
//   switchTo  = THE TWO BIG BOXES OF STEP 1.
// =============================================================================

import { useCallback, useMemo } from 'react';
import {
  applyBuilder, builderFromSizes, fillAllStock, removeRowFromBuilder, setRowField, switchOptions,
} from '../lib/optionsBuilder';

export function useOptionsBuilder(sizes, onChange) {
  // The ticks for what is on the form now. null = this product must use the old typed table.
  const builder = useMemo(() => builderFromSizes(sizes), [sizes]);

  // A tap: rebuild the rows from the new ticks and hand them to the parent.
  const change = useCallback((next) => onChange(applyBuilder(sizes, next)), [sizes, onChange]);

  // Typing in one row (stock or price).
  const setRow = useCallback((key, patch) => onChange(setRowField(sizes, key, patch)), [sizes, onChange]);

  // Removing one row (it stays removed on later taps).
  const removeRow = useCallback((key) => onChange(removeRowFromBuilder(sizes, key)), [sizes, onChange]);

  // "Same number for every row".
  const fillAll = useCallback((text) => onChange(fillAllStock(sizes, text)), [sizes, onChange]);

  // Step 1. true = the tap screen handled it; false = use the old switch.
  const switchTo = useCallback((want) => {
    const next = switchOptions(sizes, want);
    if (next === null) return false;
    if (next !== sizes) onChange(next);
    return true;
  }, [sizes, onChange]);

  return { builder, change, setRow, removeRow, fillAll, switchTo };
}
