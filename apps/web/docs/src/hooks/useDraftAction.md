# useDraftAction.js: "type a word, press Add, read the note"

**FILE:** `apps/web/src/hooks/useDraftAction.js`   **Added in:** Week 30 Day 3, Batch 4c-4

**RELATED FILES**
- [useDraftAction.js](../../../src/hooks/useDraftAction.js): the code this guide explains.
- [OptionsBuilder.js](../../../src/components/owner/OptionsBuilder.js) ([guide](../components/owner/OptionsBuilder.md)): uses it for every "type it" box and the "same number" box.
- [optionsBuilder.js](../../../src/lib/optionsBuilder.js) ([guide](../lib/optionsBuilder.md)): `addValue` and `fillAllStock` do the deciding.
- [formParts.js](../../../src/components/shared/formParts.js): the input look the typed box uses.
- [useOptionsBuilder.js](../../../src/hooks/useOptionsBuilder.js) ([guide](useOptionsBuilder.md)): the sibling hook that wires the rules to the form.

## 1. WHY THIS FILE EXISTS
Two boxes on the stock screen work the same way: you type, press a button, and a short note beside the box says what happened. The typed text, the note and "clear the box when it worked" are written here once instead of five times.

## 2. WHY IMPORTANT
If one copy forgot to clear the box, the owner would add the same word twice. One hook fixes the rule for every box.

## 3. DANGER
1. It holds only the words being typed and the note, never saved data.
2. `run` must be a pure decision returning `{ ok, note }` and must not touch this hook's state.
3. When `run` says `ok: false` the typed text is KEPT so she can fix it.

## 4. WHAT IT SOLVES
She types `2 litres`, presses Add: the word is cleaned and added, the box empties, the note says `We wrote "2 litres" as 2 L for you.` She presses Add on an empty box: the box stays, the note says `Type a name first.`

## 5. SYSTEM DESIGN
**Layer:** custom hook (web).
```
Component -> useDraftAction (draft + note) -> run(text) -> lib decision (addValue / fillAllStock) + parent onChange
```
**In:** `run(text) => { ok, note }`. **Out:** `{ draft, setDraft, note, submit }`. **Never:** decide what a word means (the lib does) or save anything.
**Scale:** one small state pair per box. **Place in Rahisisha:** the owner's stock card.

## 6. SYSTEM DESIGN PRINCIPLE
Separation of concerns (component draws, lib decides, hook remembers the typing). DRY (one behaviour for five boxes).

## 7. RULES
1. `submit()` calls `run(draft)` and shows its note. 2. The draft is cleared only when `ok`. 3. The note is replaced on every press, never stacked.

## 8. PRACTICAL EXAMPLE
```js
const word = useDraftAction((text) => {
  const r = addValue(builder, 'colour', text);
  if (r.added) onBuilder(r.builder);
  return { ok: r.added, note: r.note };
});
<input value={word.draft} onChange={(e) => word.setDraft(e.target.value)} />
<button onClick={word.submit}>Add</button> <span>{word.note}</span>
```

## 9. DECISIONS
It takes a function, so it works for any "type, press, read" box. Rejected: one hook per kind.

## 10. WHERE USED / TRADEOFFS
Used by every box in `OptionsBuilder.js`. + Tiny and reusable. - Re-renders its component on each keystroke (normal for a typed box).

## 11. HOW TO USE
1. Call the hook with your `run`. 2. Bind `draft`/`setDraft` to the input. 3. Call `submit` on the button and on Enter. 4. Show `note` beside the box.

## 12. REUSE IN FUTURE PROJECTS
- **Salon booking app:** "add a stylist" with note `Added Wanjiru.` (`run = addStylist`).
- **School fee tracker:** "add a class" box with its own note.
Copy only this file, no settings. First test: submit an empty box and read the note.

## 13. WHEN SOMETHING GOES WRONG
- The box does not clear: `run` returned `ok: false` (read the note) or returned nothing.
- The note never changes: `run` returns the same note in every branch.
- Enter submits the whole product form: the input must call `e.preventDefault()` on Enter (OptionsBuilder does).

---

## LINE BY LINE
```js
import { useCallback, useState } from 'react';
```
Two React tools: `useState` remembers text between renders, `useCallback` keeps `submit` stable so a child that receives it is not redrawn for nothing.

```js
export function useDraftAction(run) {
```
A named export (like the other hooks). `run` is the decision you supply. *Real life:* the colour box passes a function that calls `addValue`.

```js
const [draft, setDraft] = useState('');
const [note, setNote] = useState('');
```
`draft` is what she is typing now (starts empty); `note` is the friendly line (empty until the first press). Neither is ever saved.

```js
const submit = useCallback(() => {
  const result = run(draft) ?? { ok: false, note: '' };
  setNote(result.note ?? '');
  if (result.ok) setDraft('');
}, [run, draft]);
```
Calls your decision with the typed text. `?? { ok:false ... }` guards a `run` that forgot to return (nothing happens rather than a crash). The note is always replaced. The box clears only when the decision says it worked. The dependency list says: rebuild `submit` when `run` or `draft` changes, otherwise it would use an old draft.

```js
return { draft, setDraft, note, submit };
```
Everything the box needs, nothing more.

## If you only read this part
Pass a function that returns `{ ok, note }`; bind `draft`/`setDraft` to the input and `submit` to the button; the box clears only when `ok` is true.
