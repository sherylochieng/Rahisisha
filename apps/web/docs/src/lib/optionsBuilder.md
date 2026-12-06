# optionsBuilder.js: the brain of the "tap what it comes in" card

**FILE:** `apps/web/src/lib/optionsBuilder.js`   **Added in:** Week 30 Day 3, Batch 4c-4
**Guide:** `apps/web/docs/src/lib/optionsBuilder.md` (this file)

**RELATED FILES**
- [optionsBuilder.js](../../../src/lib/optionsBuilder.js): the code this guide explains.
- [sizesTable.js](../../../src/lib/sizesTable.js) ([guide](sizesTable.md)): the state shape, `validateSizes` and `sizesToBody`. This file only BUILDS that shape.
- [useOptionsBuilder.js](../../../src/hooks/useOptionsBuilder.js) ([guide](../hooks/useOptionsBuilder.md)): wires these functions to React.
- [useDraftAction.js](../../../src/hooks/useDraftAction.js) ([guide](../hooks/useDraftAction.md)): the "type a word, press Add" behaviour that calls `addValue`.
- [OptionsBuilder.js](../../../src/components/owner/OptionsBuilder.js) ([guide](../components/owner/OptionsBuilder.md)): the screen.
- [optionParts.js](../../../src/components/owner/optionParts.js) ([guide](../components/owner/optionParts.md)): the shared drawing parts.
- [SizesTable.js](../../../src/components/owner/SizesTable.js) ([guide](../components/owner/SizesTable.md)): the card that hosts it.
- [optionsBuilder.test.mjs](../../../tests/optionsBuilder.test.mjs) ([guide](../../tests/optionsBuilder.test.md)): 52 tests for every rule.

---

## 1. WHY THIS FILE EXISTS
The old card made the owner name two columns and type every combination by hand. This file lets her TAP what a product comes in (Size or amount, Colour, Pattern, Something else), TAP the values she has, and gets the rows written for her. Every decision is a plain function with no React.

## 2. WHY IMPORTANT
The database has exactly two option columns and the API accepts only those. Hundreds of shop pages already depend on that shape. This file is the single translator between the friendly screen (up to four kinds) and that fixed shape (two columns). A wrong translation saves two real choices as one, or opens a saved product in the wrong boxes.

## 3. DANGER
1. No API or database change may depend on this file. It produces the same `sizes` object `lib/sizesTable.js` already understands.
2. The first tapped kind is option 1. All other tapped kinds are joined into option 2 with `" / "` (`"Colour / Pattern"`, `"Blue / Floral"`). The shop page shows `Blue / Floral` as ONE second choice. Therefore no value may contain `/`.
3. Row `id` and `updatedAt` must survive every rebuild, or each save becomes delete-and-create and the server's "stale screen" 409 stops working.
4. Stock counts PACKS of a choice (20 next to `1 L` = twenty bottles). No unit is converted: `1000 g` and `1 kg` are different labels.
5. The API is still the authority (30 rows, lengths, stock range).

## 4. WHAT IT SOLVES
A dress in S/M/L, blue/red, floral/plain: she taps and gets 12 rows. Cooking oil in 1 L and 5 L: two rows named by amount. Soap in 3 scents: three rows. See the real-life examples in section 7.

## 5. SYSTEM DESIGN
**Architecture:** functional core, imperative shell, in the web `lib` layer.
```
Owner taps -> OptionsBuilder.js -> useOptionsBuilder (hook) -> THIS FILE (applyBuilder)
-> `sizes` state in ProductForm.js -> lib/sizesTable.js (validateSizes, sizesToBody)
-> PUT /v1/products/:id/variants -> variants.controller.js -> Postgres product_variants
```
**In:** the current `sizes` and the owner's tap. **Out:** a NEW `sizes`. **Never:** call the API, touch React, change the database shape, or mutate its input.
**Depended on by:** the hook, SizesTable and OptionsBuilder; a change to the `builder` object touches all three.
**Scale:** runs in one owner's browser, so 1 shop or 10,000 shops make no difference. Bad input is refused here with a friendly note, then by `validateSizes`, then by the API. Two taps in a row are safe because every function returns a new object.
**Place in Rahisisha:** owner side of "safe stock" (ADR-0004). The rows feed the shop page, basket, holds and checkout (all keyed on variant id).

## 6. SYSTEM DESIGN PRINCIPLE
Functional core / imperative shell; single source of truth (`sizes.rows` is the truth, the ticks can always be rebuilt from it); DRY (one vocabulary, one clean-up); backwards compatible (old products fall back to the old table); defence in depth (friendly checks, `validateSizes`, API).

## 7. RULES AND PRACTICAL EXAMPLES
1. Four kinds in this fixed order: `size`, `colour`, `pattern`, `other`. A kind is ACTIVE only when it is on AND has a ticked value (other also needs a name).
2. Rows = every combination of the active kinds' values, minus ones she removed. *Example:* S,M x Blue,Red = 4 rows.
3. Names: first active kind = option 1; the rest joined by `" / "` = option 2. *Example:* Size + Colour + Pattern -> `option1Name "Size"`, `option2Name "Colour / Pattern"`.
4. A value may not be empty, longer than 30 letters, or contain `/`.
5. Typed words are tidied: `small` -> `S`, `extra large` -> `XL`, `2 litres` -> `2 L`, `500ML` -> `500 ml`, `1 kilo` -> `1 kg`; colours/patterns/other get a capital first letter.
6. A saved product is decoded only if names are in canonical order, none repeated, at most one custom name, and every row has exactly one part per name. Otherwise `builderFromSizes` returns `null` and the card keeps the OLD typed table.
7. Typed numbers are remembered by kind-names + values (`memory`), so switching a kind off and on again brings them back.
8. 31 or more rows are still built so she SEES why saving is refused.

## 8. DECISIONS
- Joined second column vs new database columns: no migration, no API change, live shop pages keep working. Rejected: `option3`/`option4` (migration + API + basket/hold/order rewrite).
- Rows from ticks vs free typing: fewer mistakes, she sees every choice. Rejected: the old blank table alone.
- Removed combinations are remembered (`builder.removed`) so they do not return on the next tap.
- No unit conversion (shop owners write both 1000 g and 1 kg).
- Words and wording (`KIND_CARDS`, `shelfFor`) live here, not in the component, so they are written once and tested.

## 9. WHERE USED
`useOptionsBuilder.js`, `useDraftAction`'s callers (through `addValue`), `OptionsBuilder.js`, `SizesTable.js`, `optionsBuilder.test.mjs`.

## 10. TRADEOFFS
+ No backend work, fully testable, old products still open. - The shop page shows `Blue / Floral` as one second choice. If shoppers later need two separate pickers, add real option columns (a migration + API batch).

## 11. HOW TO USE
```js
let sizes = emptySizes();                        // lib/sizesTable.js
let b = builderFromSizes(sizes);                 // null means: use the old table
b = addValue(b, 'size', 'small').builder;        // -> S
b = toggleKind(b, 'colour');
b = addValue(b, 'colour', 'blue').builder;
sizes = applyBuilder(sizes, b);                  // names + rows are ready
const body = sizesToBody(sizes);                 // same body the API always got
```

## 12. REUSE IN FUTURE PROJECTS
1. **Salon booking app:** Size-or-amount becomes "service length (30 / 60 min)", other becomes "stylist". Copy the file, rename the kinds and vocab, keep `applyBuilder`, `builderFromSizes` and the memory.
2. **Farm produce marketplace:** pack size (1 kg, 5 kg crate) + grade (A, B). `normalizeAmount` is already what a produce seller needs.
*Rahisisha-specific:* Kenyan size words, KES, the `" / "` join into two columns. *General:* the cartesian build, decode-from-rows, memory of typed numbers.
**Copy checklist:** this file + `sizesTable.js` (for `newRow` and the limits) + `kesToCents.js` + `centsToKes.js` + the test file. No settings. First test: `node --test tests/optionsBuilder.test.mjs`.

## 13. WHEN SOMETHING GOES WRONG
| Symptom | Likely cause | Where to look | Fix |
|---|---|---|---|
| A saved product opens in the OLD typed table | `builderFromSizes` returned null: names out of order, a second custom name, or a row with the wrong number of `" / "` parts | the product's `option1_name` / `option2_name` in the database | Safe fallback. To get the tap screen, rename to Size / Colour / Pattern order |
| Shop page shows "Blue / Floral" as one choice | By design (TRADEOFFS) | - | Later batch with real option columns |
| A row's numbers vanished after a tap | Memory is keyed by kind names + values; renaming the kind starts those rows empty | `applyBuilder`, `choiceKey` | Re-type or rename back |
| `1000g` shows `1000 g` not `1 kg` | No conversion on purpose | `normalizeAmount` | Pick one way of writing it |
| Save refused: "You can add up to 30 rows" | Too many ticked values | the count line on the screen | Untick some values |

---

## LINE BY LINE (piece by piece)

**Imports**
```js
import { newRow, MAX_NAME_LENGTH, DEFAULT_OPTION1 } from './sizesTable.js';
import { kesToCents } from './kesToCents.js';
import { centsToKes } from './centsToKes.js';
```
We reuse `newRow` (a blank row with a fresh React key) and the limits from `sizesTable.js` so the numbers (30 letters) are written once. `kesToCents`/`centsToKes` are the ONLY way money is converted anywhere (never with decimals). Imports end in `.js` so `node --test` can load them. *Real life:* if `MAX_NAME_LENGTH` changes to 40 in `sizesTable.js`, this file follows by itself.

**Constants**
```js
export const SEP = ' / ';
export const KINDS = ['size', 'colour', 'pattern', 'other'];
export const MAX_OTHER_NAME = 14;
```
`SEP` is the glue between kinds that share the second column. Never change it after products are saved (decode splits on it). `KINDS` is the one stored order. `MAX_OTHER_NAME` (11) keeps `"Colour / Pattern / <name>"` inside the API's 30-letter name limit: `"Colour / Pattern / "` is 19 letters, so her own name may use 11. (Values are checked by `validateSizes`: a joined value such as `"Blue / Floral / Rose"` must also be 30 letters or fewer.)

**Vocabulary** (`SIZE_VOCAB`, `AMOUNT_VOCAB`, `COLOUR_VOCAB`, `PATTERN_VOCAB`, `OTHER_NAMES`, `OTHER_SUGGESTIONS`, `COLOUR_DOTS`)
Each tap is `[label, meaning]`. The owner can always type a word that is not here. `COLOUR_DOTS` are the swatch colours drawn next to colour taps. *Real life:* to add "Maroon" as a tap for everyone, add one entry to `COLOUR_VOCAB` (and a dot), and every screen shows it.

**`emptyBuilder()`**
Returns `{ use, mode, otherName, sel, removed, memory }`. `use` says which kinds are on (Size starts on). `mode` is `clothing` or `amount`. `sel` holds the ticked values per kind in tick order. `removed` holds combinations she crossed out. `memory` holds rows she typed numbers into. *Real life:* a clean order slip with only the Size box ticked.

**`kindName(builder, kind)`**
`size` -> `Size` or `Amount` (by mode); `colour` -> `Colour`; `pattern` -> `Pattern`; `other` -> her own trimmed name (`''` until she names it). This is both what she reads and what is saved as the column name.

**`activeKinds(builder)`**
`KINDS.filter(on && has ticked values && has a name)`. A kind switched on but empty makes no column. *Real life:* she taps Colour by mistake, ticks nothing: the product stays Size-only.

**`choiceKey(names, parts)` (private)**
Lower-cases the names and the values so `Blue` and `blue` are the same row, and includes the NAMES so `Rose` the colour and `Rose` the scent never share numbers.

**`cartesian(lists)` (private) and `combosOf(builder)`**
`cartesian([[S,M],[Blue]])` -> `[[S,Blue],[M,Blue]]`. `combosOf` builds it from the active kinds' ticks and drops combinations in `builder.removed`. `builderRowCount` is its length (the screen warns above 30).

**`normalizeSize(raw)`**
Looks the lower-cased word up in `SIZE_WORDS` (`small` -> `S`, `extra large` -> `XL`, `free size` -> `One size`). Otherwise 3 letters or fewer are upper-cased (`xl` -> `XL`, `38` stays `38`); longer words stay as typed (`Kids 6`).

**`normalizeAmount(raw)`**
One regular expression: a number (optionally with a decimal), optional space, then kg/kilo/kilogram, g/gram, ml/millilitre, l/litre in any spelling. It returns `"<number> <unit>"` with the unit written `kg`, `g`, `ml` or `L`. Anything it does not understand (`half kilo`) returns `null` so the caller keeps her words. No conversion.

**`normalizeValue(kind, mode, raw)`**
Size: amounts mode -> `normalizeAmount` (or her words), clothing mode -> `normalizeSize`. Other kinds: capital first letter.

**`toggleKind`, `setMode`, `setOtherName`, `toggleValue`**
Each returns a NEW builder. `setMode` clears the ticked sizes (S and 1 kg must never mix). `setOtherName` cuts to `MAX_OTHER_NAME` and clears that kind's values (a new name is a new meaning). `toggleValue` ticks/unticks one value.

**`addValue(builder, kind, raw)`**
Returns `{ builder, note, added }`. It refuses: empty, `other` without a name, text containing `/`, longer than 30, or a duplicate (case-insensitive). On success the note says `Added X.` or `We wrote "2 litres" as 2 L for you.` The note is what the hook shows beside the box.

**`rowParts(sizes, row)` and `namesOf(sizes)`**
Split a saved row back into its choices: `option1Value`, then `option2Value.split(' / ')` when a second name exists. `namesOf` does the same for the column names.

**`applyBuilder(sizes, builder)`** (the heart)
1. `kinds`/`names` = active kinds and their names.
2. `memory` = old memory + every current row (under the names it was typed with).
3. `rows` = for each combination, reuse the remembered row (keeps `id`, `updatedAt`, `key`, `stock`, `price`) or make a `newRow()`; then set the two values from the combination.
4. Returns `sizes` with `hasOptions: true`, `option1Name` (first kind or `Size`), `option2Name` (the rest joined), `rows`, and the builder (with the new memory).
*Real life:* she types 5 in S, then ticks M. S keeps its 5 and its server id; M is a new blank row.

**`removeRowFromBuilder(sizes, key)`**
Takes the row out, adds its combination to `removed` (so it does not return), and unticks any value no remaining row uses. *Real life:* she removes the only "Red" row, so Red unticks itself.

**`fillAllStock(sizes, text)`**
If `text` is 1 to 6 digits, every row's `stock` becomes it; otherwise the SAME object comes back (no change, no re-render).

**`builderFromSizes(sizes)`**
- Already has a builder: use it. - No rows: a clean builder. - Otherwise decode: names -> kinds (`size`/`amount` -> size, `colour`/`color` -> colour, `pattern`, anything else -> other); the order must be strictly canonical; every row must have one part per name; each kind's ticked values are the distinct values in that position, in first-seen order; `removed` = combinations in the full product that are NOT saved rows. Any failure returns `null` (old table).

**`rowPrice(row, productPriceText)`**
Her own price wins; empty means the product price (same rule the shop and server use). Returns `{ text, different, sameAsProduct, suspicious, invalid }`. `suspicious` means more than 3x or less than a third of the product price (an extra zero), a hint only.

**`KIND_CARDS`, `shelfFor(builder, kind)`**
The four questions' words and each shelf's title, quick values, prompt and placeholder. They live here (not in a component) so every screen says the same words and the tests pin them.

**`switchOptions(sizes, want)`**
The two big step-1 boxes. Same state -> same object. Off -> flag only (rows stay). On with rows -> flag only. On with none -> `applyBuilder` (no blank row). `null` when the product must stay on the old table, so the caller can use its old switch.

**`setRowField(sizes, key, patch)`**
Changes one row's typed fields by its `key` (never its position) and leaves the rest alone.

---

## If you only read this part
- Four kinds, tapped, become rows (every combination). The first kind is column 1; the others are joined with ` / ` into column 2. The API and database do not change.
- Typed words are tidied (`2 litres` -> `2 L`); nothing is converted.
- `builderFromSizes` returning `null` means "show the old typed table"; that is safe, not a bug.
- Typed numbers survive taps (memory), row ids survive rebuilds.
- Test it: `cd apps/web && node --test tests/optionsBuilder.test.mjs`.


---

## UPDATE (Week 30 Day 5, batch 2): one first question

Added to [optionsBuilder.js](../../../src/lib/optionsBuilder.js), nothing removed:
- `MERGED_CARDS`: the four kind boxes (Size or amount, Colour, Pattern, Something else) with short examples.
- `ONE_KIND_CARD`: "Only one kind" (One size, one colour. Nothing to choose. Like a tote bag.).
- `tapKindCard(sizes, kind)`: if choices are off, a tap switches them on with ONLY that kind (so "no size, different colours" works). If on, a tap turns that kind on or off; turning the last one off switches choices off. Returns `null` for old typed tables (the screen then keeps the old two boxes).
- `normalizeValue` now lowercases the rest of a typed word ("bLUE" -> "Blue"); sizes like XL are still handled by the size modes.

Real life: Amina sells plain tote bags in 3 colours. She taps only Colour and is asked for the 3 colours, never for sizes. Tests: [optionsBuilderMerged.test.md](../../tests/optionsBuilderMerged.test.md).

## UPDATE (Week 30 Day 7, Batch C2)
`setRowField` now also sets `costTouched: true` when the patch contains `cost`, and leaves it alone for stock or price. That is how typing in a size row's "Different cost" box makes the save send costs. Rows remembered by `applyBuilder` keep their cost because the whole row is remembered. See [costPrice.md](costPrice.md).
