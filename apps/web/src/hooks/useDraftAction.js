'use client';

// =============================================================================
// FILE: apps/web/src/hooks/useDraftAction.js   (Week 30 Day 3, Batch 4c-4)
// =============================================================================
//
// RELATED FILES
//   - apps/web/docs/src/hooks/useDraftAction.md ................ this file's guide
//   - apps/web/src/components/owner/OptionsBuilder.js .......... uses it twice: "type a word and Add" and "same number for every row"
//   - apps/web/src/lib/optionsBuilder.js ....................... addValue / fillAllStock decide; this hook only holds the typing
//   - apps/web/src/components/shared/formParts.js .............. the input look the typed box uses
//
// WHY THIS FILE EXISTS
//   Two boxes on the stock screen work the same way: you TYPE something, press a button, and a small
//   friendly line beside the box tells you what happened ("We wrote 2 litres as 2 L for you.").
//   Without this hook each box would repeat the same three things: the typed text, the note, and the
//   "clear the box when it worked" rule. Here they are written once.
//
// WHY IMPORTANT
//   If one copy forgets to clear the box after a success, the owner adds the same word twice. With one
//   hook, the rule is fixed in one place for every box that uses it.
//
// DANGER
//   1. The hook holds only the words being typed and the note. It never holds saved data: whatever
//      should be saved goes out through `run` (which calls the parent's onChange).
//   2. `run` MUST be a pure decision: it receives the typed text and returns { ok, note }. It must not
//      call setState of this hook (the hook does that).
//   3. If `run` returns ok:false the typed text is KEPT, so she can fix it instead of typing it again.
//
// WHAT IT SOLVES
//   Real life: Mama Njeri types "2 litres" in the amounts box and presses Add. The word is cleaned and
//   added, the box empties, and she reads "We wrote 2 litres as 2 L for you." Types nothing and presses
//   Add: the box stays, she reads "Type a name first."
//
// SYSTEM DESIGN
//   Layer: custom hook (web). Component -> THIS HOOK (draft + note) -> run(text) -> lib decision + parent onChange.
//   In: run(text) => { ok, note }. Out: { draft, setDraft, note, submit }.
//   Must never: decide what a word means (that is lib/optionsBuilder.js), or save anything.
//   Scale: one small state pair per box on the screen.
//
// SYSTEM DESIGN PRINCIPLE
//   - Separation of concerns: the component draws, the lib decides, this hook remembers the typing.
//   - DRY: the typing-and-note behaviour exists once.
//
// RULES
//   1. submit() calls run(draft) and shows run's note.
//   2. The draft is cleared only when run says ok.
//   3. The note is replaced on every submit (never stacks up).
//
// WHY IT IS USED
//   Each KindBox (sizes, colours, patterns, other) and the "same number" helper. Without it each of the
//   five boxes would carry its own copy of this logic.
//
// PRACTICAL EXAMPLE
//   const word = useDraftAction((text) => {
//     const r = addValue(builder, 'colour', text);
//     if (r.added) onBuilder(r.builder);
//     return { ok: r.added, note: r.note };
//   });
//   <input value={word.draft} onChange={(e) => word.setDraft(e.target.value)} />
//   <button onClick={word.submit}>Add</button> <span>{word.note}</span>
//
// DECISIONS (and what we rejected)
//   - The hook takes a function instead of knowing about stock or colours, so it works for any
//     "type, press, read the note" box. Rejected: one hook per kind (five copies).
//
// WHERE USED
//   components/owner/OptionsBuilder.js.
//
// TRADEOFFS
//   + Tiny, reusable, nothing to configure.   - It re-renders its component on each keystroke (normal for a typed box).
//
// HOW TO USE
//   1. Call the hook with your run function.  2. Bind draft/setDraft to the input.  3. Call submit on the button
//   (and on Enter).  4. Show note beside the box.
//
// REUSE IN FUTURE PROJECTS
//   1. A salon booking app: "add a stylist name" box with a note "Added Wanjiru." Same hook, run = addStylist.
//   2. A school fee tracker: "add a class" box. Same hook, run = addClass.
//   Copy only this file; no settings. First test: a component test that submits an empty box and sees the note.
//
// WHEN SOMETHING GOES WRONG
//   - The box does not clear after Add: run returned ok:false (read the note), or it returned nothing.
//   - The note never changes: run returns the same note every time; check its branches.
// =============================================================================
//
// EXPLAINED PIECE BY PIECE
//   draft/setDraft = THE SCRAP OF PAPER YOU ARE WRITING ON.
//   note           = THE SHOPKEEPER'S ANSWER WRITTEN BESIDE IT.
//   submit         = HANDING THE PAPER OVER: if accepted, the paper is cleared.
// =============================================================================

import { useCallback, useState } from 'react';

export function useDraftAction(run) {
  // What she is typing right now (not saved anywhere).
  const [draft, setDraft] = useState('');
  // The friendly line beside the box. Empty until the first press.
  const [note, setNote] = useState('');

  // Hand the draft to `run`. run decides; we only show its note and clear the box on success.
  const submit = useCallback(() => {
    const result = run(draft) ?? { ok: false, note: '' };
    setNote(result.note ?? '');
    if (result.ok) setDraft('');
  }, [run, draft]);

  return { draft, setDraft, note, submit };
}
