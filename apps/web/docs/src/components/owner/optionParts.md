# optionParts.js: the shared drawing parts for the stock card

**FILE:** `apps/web/src/components/owner/optionParts.js`   **Added in:** Week 30 Day 3, Batch 4c-4

**RELATED FILES**
- [optionParts.js](../../../../src/components/owner/optionParts.js): the code this guide explains.
- [OptionsBuilder.js](../../../../src/components/owner/OptionsBuilder.js) ([guide](OptionsBuilder.md)): uses every part.
- [SizesTable.js](../../../../src/components/owner/SizesTable.js) ([guide](SizesTable.md)): uses `StepTitle`, `ChoiceCard`, `StatusChip`.
- [sizesTable.js](../../../../src/lib/sizesTable.js) ([guide](../../lib/sizesTable.md)): `rowStatus` gives the chip its words and tone.

## 1. WHY THIS FILE EXISTS
The card and the tap screen both need a numbered step heading, a big tick card, a small tap box and a status chip. They are written here once so the look changes in one place.

## 2. WHY IMPORTANT
A step heading that looks different in two places makes the form feel unfinished, and the chip colours must match what buyers see.

## 3. DANGER
1. Drawing only: no rules, no state, no saving.
2. Colour is never the only signal: every part also has words or a tick.
3. A change here changes every screen that uses it. Look at the card and the tap screen after editing.

## 4. WHAT IT SOLVES
You decide the step circles should be orange: change one line in `StepTitle` and every numbered step changes.

## 5. SYSTEM DESIGN
**Layer:** shared presentational components (owner area).
```
SizesTable / OptionsBuilder -> optionParts (draws) ; rules live in lib/ ; wiring lives in hooks/
```
**In:** props. **Out:** markup. **Never:** hold state or decide anything. **Scale:** four tiny pure components.

## 6. SYSTEM DESIGN PRINCIPLE
DRY and a single source of truth for the look; separation of concerns; accessibility (`aria-pressed`, real headings).

## 7. RULES
`Tap` and `ChoiceCard` are buttons with `aria-pressed`. `StatusChip` takes what `rowStatus()` returns (`{ tone, text }`) and draws nothing for `null`. Tones are only `ok`, `low`, `out`.

## 8. PRACTICAL EXAMPLE
```jsx
<StepTitle n={2}>What do buyers choose between?</StepTitle>
<Tap on={picked} title="S" sub="Small" onClick={...} />
<ChoiceCard tagged on={on} title="One kind only" text="..." example="a tote bag" onClick={...} />
<StatusChip status={rowStatus(row)} />
```

## 9. DECISIONS
One file for four tiny parts that change together. Rejected: a UI library for four parts.

## 10. WHERE USED / TRADEOFFS
`OptionsBuilder.js`, `SizesTable.js`. + One look. - Edits touch several screens at once.

## 11. HOW TO USE
`import { StepTitle, Tap, ChoiceCard, StatusChip } from './optionParts';`

## 12. REUSE IN FUTURE PROJECTS
- **Salon booking app:** `Tap` = a service-length box, `StatusChip` = "Fully booked".
- **Farm marketplace:** `ChoiceCard` = "Fresh produce / Dried goods", `StatusChip` = "Few crates left".
Copy the file and change the Tailwind names `brand-orange` / `brand-navy`.

## 13. WHEN SOMETHING GOES WRONG
- A box looks ticked but is not: check `on` and `aria-pressed`.
- A chip has no colour: the tone is not `ok`, `low` or `out`. A blank stock gives `null` and the chip is correctly missing.

---

## LINE BY LINE
```js
const CHIP_TONES = { ok: 'bg-green-100 text-green-800', low: 'bg-amber-100 text-amber-800', out: 'bg-red-100 text-red-800' };
```
The three colours of the status chip. This used to be copied in SizesTable; now it lives only here.

```jsx
export function StepTitle({ n, children }) { ... }
```
An `<h3>` with a navy circle holding the number and then the words. Real `h3` so screen readers list the steps.

```jsx
export function Tap({ on, onClick, disabled, title, sub, dot, wide }) { ... }
```
A button with `aria-pressed={on}`. Ticked = orange border and a leading tick mark; not ticked = grey border. `sub` is the meaning under it (`Small` under `S`); `dot` draws a small colour swatch for colours; `wide` makes it a little wider (used for "Clothing sizes" / "Amounts").

```jsx
export function ChoiceCard({ on, onClick, disabled, title, text, example, tagged }) { ... }
```
A big card button. With `tagged` (step 1) it shows `Example:` and a tag that reads `Tap here if this is your product` or `✓ Chosen`; without it (the four kinds) it shows a tick in the title when on.

```jsx
export function StatusChip({ status }) { if (!status) return null; ... }
```
The word buyers will see. No status (stock still blank) draws nothing.

## If you only read this part
Four small drawing parts used by both screens. Change a look here once, it changes everywhere. No logic lives here.

---

## UPDATE (Week 30 Day 5, Product form revamp): restyle only

`StepTitle` now shows a peach "Question n" tag instead of a navy number circle. `ChoiceCard` uses a lighter 2px grey outline (orange when chosen). No logic changed. If a heading looks wrong, look at `StepTitle`; the `n` prop is still the question number.


---

## UPDATE (Week 30 Day 5, smaller sizes)

The page looked too large, so sizes were reduced in this file only (colours, logic and layout unchanged): titles `text-lg` to `text-base`, extra-bold to bold, 2px borders to 1px, card padding `p-5` to `p-4`, and buttons `min-h` 44/48 down to 38/40 (bottom bar buttons are `text-sm`). If something looks too small again, raise it back in this one file; nothing else depends on these numbers.
