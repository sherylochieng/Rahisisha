// =============================================================================
// FILE: apps/web/src/lib/optionsBuilder.js   (Week 30 Day 3, Batch 4c-4)
// =============================================================================
//
// RELATED FILES
//   - apps/web/docs/src/lib/optionsBuilder.md ........... this file's guide (read it first)
//   - apps/web/src/lib/sizesTable.js ..................... the state shape, validation and the API body.
//                                                          This file only BUILDS that state; it never replaces it.
//   - apps/web/src/components/owner/OptionsBuilder.js .... the screen that draws and calls these functions
//   - apps/web/src/hooks/useOptionsBuilder.js ............ the hook that wires these functions to React state (used by two components)
//   - apps/web/src/hooks/useDraftAction.js ............... the hook for "type a word, press Add, read the note"
//   - apps/web/src/components/owner/optionParts.js ....... the shared drawing parts (tap box, step heading, status chip)
//   - apps/web/src/components/owner/SizesTable.js ........ the card that hosts the screen (and keeps the old typed table)
//   - apps/web/src/components/owner/ProductForm.js ....... passes the product price and saves through sizesToBody
//   - apps/web/tests/optionsBuilder.test.mjs ............. proves every rule below
//   - apps/api/src/controllers/variants.controller.js .... the API that finally stores the rows (unchanged)
//
// UPDATED (Week 30 Day 5, Product form revamp): ONE FIRST QUESTION
//   Question 1 ("One kind only" / "Different choices") and Question 2 (the four kinds) became ONE question with five
//   boxes: Size or amount, Colour, Pattern, Something else (tap all that fit) and "Only one kind" (clears the others).
//   NEW (all additive): MERGED_CARDS and ONE_KIND_CARD (the short words), tapKindCard() (what a tap on one of the four
//   kind boxes does to the whole form state). normalizeValue() now also lowercases the rest of a typed colour, pattern or
//   "other" word ("MAROON" -> "Maroon") so everything the owner types looks the same. Tests: tests/optionsBuilderMerged.test.mjs.
//   Nothing else changed: applyBuilder, builderFromSizes, switchOptions, the rows and the API body work exactly as before.
//
// WHY THIS FILE EXISTS
//   The owner's "Sizes, colours and stock" card used to be a blank table she had to name and type
//   cell by cell. The new card lets her TAP what the product comes in (Size or amount, Colour,
//   Pattern, or Something else she names), TAP the values she has (S, M, L, 1 kg, Red, Floral), and
//   then fills in the rows for her. This file holds every decision behind that, as plain functions
//   with no React:
//     - what the builder remembers (which kinds are on, which values are ticked),
//     - turning a tapped value or a typed word into a clean value ("2 litres" -> "2 L", "small" -> "S"),
//     - building the rows (every size x colour x pattern x other the owner can sell),
//     - squeezing up to FOUR kinds into the TWO columns the API and the database already have,
//     - reading a saved product back into taps when she edits it later.
//
// WHY IMPORTANT
//   The database has two option columns (option1 and option2) and the API only accepts those. Every
//   product ever saved, and every shop page already live, depends on that shape. This file is the
//   one place that translates between the friendly screen and that fixed shape. If it gets the
//   translation wrong, a saved product comes back in the wrong boxes, or two real choices are saved as one.
//
// DANGER
//   1. NO API OR DATABASE CHANGE is allowed to depend on this file. It only produces the same
//      `sizes` object that lib/sizesTable.js already understands. If you ever change the join
//      character (SEP), every product saved with the old one stops decoding (see rule 6).
//   2. The first tapped kind is stored as option 1. All the other tapped kinds are joined into
//      option 2 with " / " (for example the column name "Colour / Pattern" and the value
//      "Blue / Floral"). The shop page then shows "Blue / Floral" as ONE choice. This is why a value
//      may never contain "/" (rule 4).
//   3. Row `id` and `updatedAt` must survive every rebuild. The server uses them to UPDATE a row and
//      to refuse a save made from an out-of-date screen. A rebuild that loses them turns each save into
//      delete-and-create. `applyBuilder` keeps them by matching rows on their choices.
//   4. Stock is counted in PACKS of the choice (20 next to "1 L" = twenty 1-litre bottles). Nothing in
//      this file converts units: "1000 g" and "1 kg" are two different labels, on purpose.
//   5. The API is still the authority (30 rows, name lengths, stock range). Checks here only help.
//
// WHAT IT SOLVES
//   Real life: Mama Njeri sells a dress in S, M and L, in blue and red, floral and plain. She taps
//   Size, Colour and Pattern, taps S, M, L, Blue, Red, Floral, Plain, and gets 12 rows ready for her
//   numbers. Another owner sells cooking oil: she taps "Size or amount" > Amounts > 1 L and 5 L and
//   gets two rows. A third sells soap in three scents: Something else > Scent > Rose, Lavender, Fresh.
//
// SYSTEM DESIGN
//   Architecture: functional core / imperative shell, in the WEB app's lib layer.
//     Owner taps -> components/owner/OptionsBuilder.js -> THIS FILE (applyBuilder) -> `sizes` state
//     -> ProductForm.js -> lib/sizesTable.js (validateSizes, sizesToBody)
//     -> PUT /v1/products/:id/variants -> variants.controller.js -> Postgres (product_variants)
//   What goes in: the current `sizes` object and the owner's tap. What comes out: a new `sizes` object.
//   What it must never do: call the API, touch React, change the database shape, or mutate its input.
//   Depends on it: OptionsBuilder.js and SizesTable.js. A change to the shape of `builder` affects both.
//   Scale: 1 shop or 10,000 shops make no difference (it runs in the owner's browser). Bad input is
//   refused here with a friendly note and again by validateSizes and the API. Two taps in a row are
//   safe because every function returns a NEW object.
//   Where it sits in Rahisisha: the owner side of "safe stock" (ADR-0004). It feeds the same rows that
//   the shop page, the basket and the checkout read, so a clean value here is a clean button there.
//
// SYSTEM DESIGN PRINCIPLE
//   - Functional core, imperative shell: all decisions here, all drawing in OptionsBuilder.js.
//   - Single source of truth: `sizes.rows` is the truth. The builder (ticked values) is a convenient
//     way to edit them, and can always be REBUILT from the rows (builderFromSizes).
//   - DRY: one place knows the vocabulary (S, M, L, 1 kg, Red...) and the clean-up rules.
//   - Backwards compatible: the old shape is untouched, so products saved before this file exists
//     still open (in the old typed table when they cannot be decoded).
//   - Defence in depth: friendly checks here, validateSizes in sizesTable.js, the API last.
//
// RULES
//   1. Four kinds exist, always in this order: size (Size or Amount), colour, pattern, other.
//      A kind is ACTIVE only when it is switched on AND has at least one value (other also needs a name).
//   2. Rows are every combination of the active kinds' values (S x Blue x Floral...), minus the
//      combinations the owner removed by hand.
//   3. Column names: the first active kind's name is option 1; the rest joined with " / " are option 2.
//   4. A value may not be empty, longer than 30 letters, or contain "/" (it would break rule 3).
//   5. Typed words are cleaned: "small" -> S, "extra large" -> XL, "2 litres" -> 2 L, "500ML" -> 500 ml,
//      "1 kilo" -> 1 kg. Anything else is kept as typed (first letter capital for colours, patterns, other).
//   6. A saved product is read back only if its names are in the canonical order, each appears once,
//      at most one is a custom name, and every row has exactly one value per name. Otherwise
//      builderFromSizes returns null and the screen shows the old typed table, so nothing is lost.
//   7. Numbers typed in rows are remembered by choice (memory), so switching a kind off and on again
//      brings the numbers back.
//   8. At most 30 rows are allowed by the API; we still build them so the owner SEES the problem.
//
// WHY IT IS USED
//   Called by OptionsBuilder.js on every tap and by SizesTable.js when it opens. Without it the owner
//   would be back to typing every combination herself, which is exactly what confused her.
//
// PRACTICAL EXAMPLE
//   let sizes = emptySizes();                                   // from lib/sizesTable.js
//   let b = emptyBuilder();                                     // Size switched on, nothing ticked
//   b = addValue(b, 'size', 'small').builder;                   // -> S
//   b = toggleKind(b, 'colour');  b = addValue(b, 'colour', 'blue').builder;
//   sizes = applyBuilder(sizes, b);
//   // sizes.option1Name = 'Size', option2Name = 'Colour', rows = [{ option1Value:'S', option2Value:'Blue' }]
//
// DECISIONS (and what we rejected)
//   - Joined second column ("Blue / Floral") instead of a new database column: no migration, no API
//     change, the live shop pages keep working. Rejected: option3/option4 columns (a migration, a new
//     API shape, and a rewrite of the basket, hold and order code that all key on variant id).
//   - Rows built from ticked values, not typed one by one: fewer mistakes, and the owner sees every
//     choice a buyer will have. Rejected: free typing only (the old table), which hid the structure.
//   - Removed combinations are remembered (builder.removed) so a combination the owner does not stock
//     does not come back on the next tap.
//   - No unit conversion. Rejected: converting 1000 g to 1 kg (surprising, and shop owners write both).
//
// WHERE USED
//   components/owner/OptionsBuilder.js, components/owner/SizesTable.js, tests/optionsBuilder.test.mjs.
//
// TRADEOFFS
//   + No backend work, fully testable, old products still open.
//   - The buyer's shop page shows "Blue / Floral" as one second choice (not two separate pickers).
//     If shoppers need separate pickers later, add real option columns then (a migration and API batch).
//   - A custom kind name is capped (MAX_OTHER_NAME) so all joined names fit the 30-letter limit.
//
// HOW TO USE
//   1. Start:   const builder = builderFromSizes(sizes);            // null = use the old table
//   2. Tap:     const { builder: b2, note } = addValue(builder, 'colour', 'maroon');
//   3. Build:   onChange(applyBuilder(sizes, b2));                  // rows + names are now ready
//   4. Remove:  onChange(removeRowFromBuilder(sizes, row.key));
//   5. Save:    sizesToBody(sizes) as before (lib/sizesTable.js).
//
// REUSE IN FUTURE PROJECTS
//   1. A salon booking app: "service length" (30 min, 60 min) plays the part of Size or amount and
//      "stylist" plays "other". Copy this file, change VOCAB and the two kind names, keep applyBuilder.
//   2. A farm produce marketplace: "pack" (1 kg, 5 kg crate) and "grade" (A, B). The amount clean-up
//      (normalizeAmount) is already what a produce seller needs.
//   What is Rahisisha-specific: the Kenyan size words and the " / " join into two columns. What is
//   general: the cartesian build, the decode back from rows, the memory of typed numbers.
//   Copy checklist: this file + sizesTable.js (newRow, constants) + its test; then run `node --test`.
//
// WHEN SOMETHING GOES WRONG
//   - Symptom: a saved product opens in the OLD typed table. Cause: builderFromSizes returned null
//     (names not in order, a second custom name, or a row with the wrong number of " / " parts).
//     Look at: the product's option1_name / option2_name in the database. Fix: none needed, it is a
//     safe fallback; edit the names to Size / Colour / Pattern order to get the tap screen.
//   - Symptom: "Blue / Floral" shows as one choice on the shop. Cause: by design (see TRADEOFFS).
//   - Symptom: a row's numbers vanished after tapping a kind. Cause: memory is keyed by the kind names
//     AND values; renaming "Scent" to "Smell" starts those rows empty. Fix: re-type, or rename back.
//   - Symptom: typed "1000g" shows "1000 g" not "1 kg". Cause: no conversion on purpose (rule 5).
// =============================================================================
//
// EXPLAINED PIECE BY PIECE
//   emptyBuilder        = A CLEAN ORDER SLIP: Size ticked, nothing chosen yet.
//   kindName            = THE LABEL ON EACH TICK BOX ("Size", "Amount", "Colour", "Scent"...).
//   activeKinds         = WHICH TICK BOXES ARE REALLY IN USE (ticked and with something in them).
//   combosOf            = EVERY WAY A BUYER CAN PICK ONE OF EACH (S + Blue + Floral...).
//   normalizeSize/Amount/Value = THE SHOPKEEPER TIDYING YOUR HANDWRITING ("2 litres" -> "2 L").
//   addValue/toggleValue/toggleKind/setMode/setOtherName = WHAT HAPPENS WHEN SHE TAPS OR TYPES.
//   applyBuilder        = WRITING THE ORDER FORM: names, rows, and keeping the numbers already typed.
//   removeRowFromBuilder = CROSSING OUT ONE LINE AND REMEMBERING NOT TO WRITE IT AGAIN.
//   builderFromSizes    = READING A FILLED FORM BACK INTO TICKS WHEN SHE OPENS IT TO EDIT.
//   KIND_CARDS / shelfFor = THE WORDS ON EACH QUESTION AND SHELF (so no screen repeats them).
//   switchOptions / setRowField = THE "ONE KIND ONLY / DIFFERENT CHOICES" SWITCH AND EDITING ONE ROW.
//   rowParts / fillAllStock / builderRowCount / rowPrice = SMALL HELPERS THE SCREEN NEEDS
//                         (rowPrice = THE PRICE TAG: "Buyers pay KES 180").
// =============================================================================

// =============================================================================
// UPDATE (Week 30 Day 7, Batch C2): setRowField now marks costs as touched when a row's cost is typed (stock and price do not), so the save
// sends costs only when the owner really edited one. Rows remembered by applyBuilder keep their cost because the whole row is remembered.
// See costPrice.js and tests/costPrice.test.mjs.
// =============================================================================

import { newRow, MAX_NAME_LENGTH, DEFAULT_OPTION1 } from './sizesTable.js';
import { kesToCents } from './kesToCents.js';
import { centsToKes } from './centsToKes.js';

// The text put between the kinds that share the second column. "Blue / Floral".
// Never change it once products are saved: builderFromSizes splits on it.
export const SEP = ' / ';

// The four kinds, in the one order they are always stored in.
export const KINDS = ['size', 'colour', 'pattern', 'other'];

// How long the name of a "Something else" kind may be. Short on purpose: it is joined into the
// second column name with the others ("Colour / Pattern / Scent"), which must stay within 30 letters:
// "Colour / Pattern / " is 19 letters, so the custom name may use at most 11.
export const MAX_OTHER_NAME = 11;

// -----------------------------------------------------------------------------
// The words the screen offers as taps. [label, meaning shown under it].
// Real life: the owner can always type a word that is not here.
// -----------------------------------------------------------------------------
export const SIZE_VOCAB = [
  ['XS', 'Extra small'], ['S', 'Small'], ['M', 'Medium'], ['L', 'Large'],
  ['XL', 'Extra large'], ['XXL', 'Double extra large'], ['One size', 'Fits everyone'],
];
export const AMOUNT_VOCAB = [
  ['250 g', ''], ['500 g', ''], ['1 kg', ''], ['2 kg', ''], ['5 kg', ''], ['10 kg', ''],
  ['250 ml', ''], ['500 ml', ''], ['1 L', ''], ['2 L', ''], ['5 L', ''], ['20 L', ''],
];
export const COLOUR_VOCAB = [
  ['Red', ''], ['Blue', ''], ['Black', ''], ['White', ''], ['Green', ''], ['Yellow', ''], ['Pink', ''], ['Brown', ''],
];
export const PATTERN_VOCAB = [
  ['Floral', ''], ['Striped', ''], ['Plain', ''], ['Kitenge', ''], ['Checked', ''], ['Polka dots', ''],
];

// Quick names for "Something else", and a few starting values for each.
export const OTHER_NAMES = ['Flavour', 'Scent', 'Material', 'Type'];
export const OTHER_SUGGESTIONS = {
  Flavour: ['Original', 'Vanilla', 'Strawberry', 'Chocolate'],
  Scent: ['Lavender', 'Rose', 'Fresh'],
  Material: ['Cotton', 'Leather', 'Wood'],
  Type: ['Regular', 'Strong'],
};

// The swatch colours for the colour taps (a small dot beside the word).
export const COLOUR_DOTS = {
  Red: '#DC2626', Blue: '#2563EB', Black: '#111827', White: '#FFFFFF',
  Green: '#16A34A', Yellow: '#FACC15', Pink: '#EC4899', Brown: '#92400E',
};

// -----------------------------------------------------------------------------
// emptyBuilder(): what the builder looks like before the owner taps anything.
//   use      which kinds are switched on (Size starts on: most products have sizes)
//   mode     'clothing' (S, M, L) or 'amount' (kg, litres) for the Size-or-amount kind
//   otherName the name of "Something else" ("Scent"); '' until she gives one
//   sel      the ticked values for each kind, in the order she ticked them
//   removed  combinations she removed by hand (so they do not come back)
//   memory   rows she already typed numbers into, by choice (so numbers survive a re-tap)
// -----------------------------------------------------------------------------
export function emptyBuilder() {
  return {
    use: { size: true, colour: false, pattern: false, other: false },
    mode: 'clothing',
    otherName: '',
    sel: { size: [], colour: [], pattern: [], other: [] },
    removed: [],
    memory: {},
  };
}

// The label of a kind: what the owner reads, and what is saved as the column name.
export function kindName(builder, kind) {
  if (kind === 'size') return builder.mode === 'amount' ? 'Amount' : 'Size';
  if (kind === 'colour') return 'Colour';
  if (kind === 'pattern') return 'Pattern';
  return (builder.otherName || '').trim();
}

// The kinds that really make rows: switched on, with at least one value (and a name for "other").
export function activeKinds(builder) {
  return KINDS.filter((k) => builder.use[k] && builder.sel[k].length > 0 && kindName(builder, k) !== '');
}

// Lower-case key for a list of choices, so "Blue" and "blue" are the same row.
function choiceKey(names, parts) {
  return `${names.map((n) => n.toLowerCase()).join(SEP)}::${parts.map((p) => p.toLowerCase()).join('|')}`;
}

// Every combination of one value from each list. cartesian([[S,M],[Blue]]) -> [[S,Blue],[M,Blue]].
function cartesian(lists) {
  return lists.reduce((acc, list) => acc.flatMap((head) => list.map((v) => [...head, v])), [[]]);
}

// Every combination the builder says exists, minus the ones removed by hand.
export function combosOf(builder) {
  const kinds = activeKinds(builder);
  if (kinds.length === 0) return [];
  const names = kinds.map((k) => kindName(builder, k));
  return cartesian(kinds.map((k) => builder.sel[k]))
    .filter((parts) => !builder.removed.includes(choiceKey(names, parts)));
}

// How many rows the builder would make (the screen warns above 30).
export function builderRowCount(builder) {
  return combosOf(builder).length;
}

// -----------------------------------------------------------------------------
// Cleaning what the owner types.
// -----------------------------------------------------------------------------
const SIZE_WORDS = {
  small: 'S', medium: 'M', large: 'L',
  'extra small': 'XS', 'extra large': 'XL', xxl: 'XXL', 'double extra large': 'XXL',
  'one size': 'One size', 'free size': 'One size',
};

// "small" -> S; "extra large" -> XL; "xl" -> XL; "38" -> 38; "Kids 6" stays "Kids 6".
export function normalizeSize(raw) {
  const t = String(raw).trim();
  const word = SIZE_WORDS[t.toLowerCase()];
  if (word) return word;
  return t.length <= 3 ? t.toUpperCase() : t;
}

// "2 litres" -> "2 L"; "500ML" -> "500 ml"; "1 kilo" -> "1 kg"; "250g" -> "250 g"; else null.
export function normalizeAmount(raw) {
  const m = String(raw).trim().toLowerCase()
    .match(/^(\d+(?:\.\d+)?)\s*(kgs?|kilos?|kilograms?|g|grams?|ml|millilit(?:re|er)s?|l|lit(?:re|er)s?)$/);
  if (!m) return null;
  const u = m[2];
  const unit = u.startsWith('k') ? 'kg' : u.startsWith('g') ? 'g' : u.startsWith('m') ? 'ml' : 'L';
  return `${m[1]} ${unit}`;
}

// The clean value for any kind. Colours, patterns and "other" get a capital first letter.
export function normalizeValue(kind, mode, raw) {
  const t = String(raw).trim();
  if (kind === 'size') return mode === 'amount' ? (normalizeAmount(t) ?? t) : normalizeSize(t);
  // (Day 5) First letter capital, the rest lower case, so "MAROON" and "maroon" both become "Maroon".
  return t.charAt(0).toUpperCase() + t.slice(1).toLowerCase();
}

// -----------------------------------------------------------------------------
// The taps. Every function returns a NEW builder (never changes the one it was given).
// -----------------------------------------------------------------------------

// Switch a kind on or off. Its ticked values are kept, so switching it back on restores them.
export function toggleKind(builder, kind) {
  return { ...builder, use: { ...builder.use, [kind]: !builder.use[kind] } };
}

// Choose clothing sizes or amounts. The two lists do not mix, so the ticked sizes are cleared.
export function setMode(builder, mode) {
  if (builder.mode === mode) return builder;
  return { ...builder, mode, sel: { ...builder.sel, size: [] } };
}

// Name the "Something else" kind. A new name means new meaning, so its values are cleared.
export function setOtherName(builder, name) {
  const next = String(name).slice(0, MAX_OTHER_NAME);
  if (next === builder.otherName) return builder;
  return { ...builder, otherName: next, sel: { ...builder.sel, other: [] } };
}

// Tick or untick a value that is on screen as a tap.
export function toggleValue(builder, kind, value) {
  const list = builder.sel[kind];
  const next = list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
  return { ...builder, sel: { ...builder.sel, [kind]: next } };
}

// Add a word the owner TYPED. Returns { builder, note, added } where `note` is the friendly line
// shown beside the box ("We wrote "2 litres" as 2 L for you.").
export function addValue(builder, kind, raw) {
  const text = String(raw).trim();
  if (!text) return { builder, note: 'Type a name first.', added: false };
  if (kind === 'other' && !kindName(builder, 'other')) {
    return { builder, note: 'Give it a name above first.', added: false };
  }
  if (text.includes('/')) return { builder, note: 'Please do not use the / sign.', added: false };

  const label = normalizeValue(kind, builder.mode, text);
  if (label.length > MAX_NAME_LENGTH) {
    return { builder, note: `Use ${MAX_NAME_LENGTH} letters or fewer.`, added: false };
  }
  if (builder.sel[kind].some((v) => v.toLowerCase() === label.toLowerCase())) {
    return { builder, note: `${label} is already added.`, added: false };
  }

  const changed = label !== text;
  return {
    builder: { ...builder, sel: { ...builder.sel, [kind]: [...builder.sel[kind], label] } },
    note: changed ? `We wrote "${text}" as ${label} for you.` : `Added ${label}.`,
    added: true,
  };
}

// -----------------------------------------------------------------------------
// rowParts(sizes, row): the separate choices of one saved row.
//   names "Size" + "Colour / Pattern", values "S" + "Blue / Floral"  ->  ['S', 'Blue', 'Floral']
// -----------------------------------------------------------------------------
export function rowParts(sizes, row) {
  const second = sizes.option2Name.trim();
  const first = row.option1Value.trim();
  if (!second) return [first];
  return [first, ...row.option2Value.split(SEP).map((p) => p.trim())];
}

// The column names currently in `sizes`, as a list: ['Size', 'Colour', 'Pattern'].
function namesOf(sizes) {
  const second = sizes.option2Name.trim();
  return [sizes.option1Name.trim(), ...(second ? second.split(SEP).map((n) => n.trim()) : [])];
}

// -----------------------------------------------------------------------------
// applyBuilder(sizes, builder): the heart of the file. Writes the column names and the rows.
//   - Rows are the combinations in combosOf(builder).
//   - A row that already existed (same choices) keeps its id, updatedAt, key, stock and price.
//   - A row she typed numbers into earlier (even under another set of kinds) comes back from memory.
//   - The kinds' names become option1Name and option2Name.
// -----------------------------------------------------------------------------
export function applyBuilder(sizes, builder) {
  const kinds = activeKinds(builder);
  const names = kinds.map((k) => kindName(builder, k));

  // Remember every row as it is now, under the names it was typed with.
  const memory = { ...builder.memory };
  if (sizes.hasOptions) {
    const oldNames = namesOf(sizes);
    for (const row of sizes.rows) memory[choiceKey(oldNames, rowParts(sizes, row))] = row;
  }

  const rows = combosOf(builder).map((parts) => {
    const known = memory[choiceKey(names, parts)];
    const base = known ?? newRow();
    return { ...base, option1Value: parts[0], option2Value: parts.slice(1).join(SEP) };
  });

  return {
    ...sizes,
    hasOptions: true,
    option1Name: names[0] ?? DEFAULT_OPTION1,
    option2Name: names.slice(1).join(SEP),
    rows,
    builder: { ...builder, memory },
  };
}

// -----------------------------------------------------------------------------
// removeRowFromBuilder(sizes, key): the owner removes ONE combination she does not stock.
// It stays removed on later taps, and a value nobody uses any more is unticked.
// -----------------------------------------------------------------------------
export function removeRowFromBuilder(sizes, key) {
  const row = sizes.rows.find((r) => r.key === key);
  if (!row || !sizes.builder) return { ...sizes, rows: sizes.rows.filter((r) => r.key !== key) };

  const names = namesOf(sizes);
  const parts = rowParts(sizes, row);
  const rows = sizes.rows.filter((r) => r.key !== key);

  // Which kind sits at each position of `parts`: the active kinds, in order.
  const kinds = activeKinds(sizes.builder);
  const sel = { ...sizes.builder.sel };
  kinds.forEach((kind, i) => {
    const stillUsed = rows.some((r) => rowParts(sizes, r)[i]?.toLowerCase() === parts[i].toLowerCase());
    if (!stillUsed) sel[kind] = sel[kind].filter((v) => v.toLowerCase() !== parts[i].toLowerCase());
  });

  return {
    ...sizes,
    rows,
    builder: { ...sizes.builder, sel, removed: [...sizes.builder.removed, choiceKey(names, parts)] },
  };
}

// -----------------------------------------------------------------------------
// fillAllStock(sizes, text): the "same number for every row" helper. Digits only, else unchanged.
// -----------------------------------------------------------------------------
export function fillAllStock(sizes, text) {
  const t = String(text).trim();
  if (!/^\d{1,6}$/.test(t)) return sizes;
  return { ...sizes, rows: sizes.rows.map((r) => ({ ...r, stock: t })) };
}

// -----------------------------------------------------------------------------
// builderFromSizes(sizes): the builder for what is on screen, or null when it cannot be shown as taps.
//   - Already has a builder (the owner is using the tap screen): use it.
//   - No rows yet (new form, plain product): a clean builder.
//   - A saved product: decode its names and rows back into ticked values (rule 6 in the header).
// -----------------------------------------------------------------------------
const NAME_TO_KIND = { size: 'size', amount: 'size', colour: 'colour', color: 'colour', pattern: 'pattern' };

export function builderFromSizes(sizes) {
  if (sizes.builder) return sizes.builder;
  // No rows yet (a new form, a plain product, or options switched on with nothing typed): a clean builder.
  // Rows that exist are always decoded, even while options are switched off, so switching them back
  // on can never wipe an older product's rows.
  if (sizes.rows.length === 0) return emptyBuilder();

  const names = namesOf(sizes);
  if (names.some((n) => !n)) return null;

  // Each name -> a kind. Unknown names are the single "other".
  const kinds = names.map((n) => NAME_TO_KIND[n.toLowerCase()] ?? 'other');
  const order = kinds.map((k) => KINDS.indexOf(k));
  const strictlyUp = order.every((o, i) => i === 0 || o > order[i - 1]);
  if (!strictlyUp) return null;

  const rowsParts = sizes.rows.map((r) => rowParts(sizes, r));
  if (rowsParts.some((p) => p.length !== names.length || p.some((x) => !x))) return null;

  const builder = emptyBuilder();
  builder.use = { size: false, colour: false, pattern: false, other: false };
  kinds.forEach((kind, i) => {
    builder.use[kind] = true;
    if (kind === 'size') builder.mode = names[i].toLowerCase() === 'amount' ? 'amount' : 'clothing';
    if (kind === 'other') builder.otherName = names[i];
    // The ticked values: every different value in that position, in the order first seen.
    const seen = [];
    for (const p of rowsParts) if (!seen.some((v) => v.toLowerCase() === p[i].toLowerCase())) seen.push(p[i]);
    builder.sel[kind] = seen;
  });

  // Combinations that exist in the cartesian product but are not in the saved rows were removed by hand.
  const have = new Set(rowsParts.map((p) => choiceKey(names, p)));
  builder.removed = cartesian(kinds.map((k) => builder.sel[k]))
    .map((p) => choiceKey(names, p))
    .filter((key) => !have.has(key));

  return builder;
}

// -----------------------------------------------------------------------------
// rowPrice(row, productPriceText): what the buyer pays for ONE row, in words the screen can show.
//   The row's own price wins; an empty price box means "the product price" (the same rule the shop
//   page, the basket and the server use: size price if there is one, else the product price).
//   Returns { text, different, sameAsProduct, suspicious, invalid }
//     text           "180" (shillings, no KES), or '' when no price can be worked out yet
//     different      the row has its own price and it is not the product price
//     sameAsProduct  the row's price equals the product price (so the box could be left empty)
//     suspicious     the row's price is more than 3x or less than a third of the product price
//                    (a likely typo such as an extra zero); only a hint, never blocks saving
//     invalid        the row's price box has text that is not a price (validateSizes explains)
// -----------------------------------------------------------------------------
export function rowPrice(row, productPriceText) {
  const productCents = kesToCents(String(productPriceText ?? '').trim());
  const typed = String(row.price ?? '').trim();
  const own = typed === '' ? null : kesToCents(typed);
  const invalid = typed !== '' && own === null;
  const cents = own ?? productCents;
  const known = own !== null && productCents !== null;
  return {
    text: cents === null ? '' : centsToKes(cents),
    different: known && own !== productCents,
    sameAsProduct: known && own === productCents,
    suspicious: known && productCents > 0 && (own > productCents * 3 || own < productCents / 3),
    invalid,
  };
}

// -----------------------------------------------------------------------------
// KIND_CARDS: the four questions at the top of the tap screen: [kind, title, example].
// They live HERE (not in a component) so the words are written once and tested once.
// -----------------------------------------------------------------------------
export const KIND_CARDS = [
  ['size', 'Size or amount', 'for example S, M, L, or 1 kg, 5 L'],
  ['colour', 'Colour', 'for example red, blue, black'],
  ['pattern', 'Pattern', 'for example floral, striped'],
  ['other', 'Something else', 'for example flavour, scent, material, or your own'],
];

// -----------------------------------------------------------------------------
// shelfFor(builder, kind): everything a shelf (one numbered step) needs to say.
//   -> { title, vocab, prompt, placeholder }
// The wording depends on the mode (sizes or amounts) and on the name of "Something else".
// -----------------------------------------------------------------------------
export function shelfFor(builder, kind) {
  if (kind === 'size') {
    return builder.mode === 'amount'
      ? { title: 'Amounts', vocab: AMOUNT_VOCAB, prompt: 'Tap the amounts you sell, or type your own.', placeholder: 'For example 750 ml' }
      : { title: 'Sizes', vocab: SIZE_VOCAB, prompt: 'Tap the sizes you sell.', placeholder: 'For example 38 or small' };
  }
  if (kind === 'colour') {
    return { title: 'Colours', vocab: COLOUR_VOCAB, prompt: 'Tap the colours you have, or type your own.', placeholder: 'For example Maroon' };
  }
  if (kind === 'pattern') {
    return { title: 'Patterns', vocab: PATTERN_VOCAB, prompt: 'Tap the patterns you have, or type your own.', placeholder: 'For example Leopard' };
  }
  const name = kindName(builder, 'other');
  return {
    title: name || 'Something else',
    vocab: (OTHER_SUGGESTIONS[name] ?? []).map((v) => [v, '']),
    prompt: name ? `Tap or type each ${name.toLowerCase()} you have.` : 'First give it a name above, then add each one you have.',
    placeholder: name ? 'Type one and press Add' : 'Name it above first',
  };
}

// -----------------------------------------------------------------------------
// switchOptions(sizes, want): the two big boxes of step 1 ("One kind only" / "Different choices").
//   want = true means "Different choices". Returns the next `sizes`, or null when this product
//   has to stay on the old typed table (builderFromSizes is null), so the caller can use its old switch.
//   - already in that state: the same object back (no change)
//   - off: only the flag changes, so the rows come back if she turns it on again
//   - on with rows already there: only the flag changes
//   - on with no rows: build from the builder (no blank row to confuse her)
// -----------------------------------------------------------------------------
export function switchOptions(sizes, want) {
  if (want === sizes.hasOptions) return sizes;
  const builder = builderFromSizes(sizes);
  if (builder === null) return null;
  if (!want || sizes.rows.length > 0) return { ...sizes, hasOptions: want };
  return applyBuilder(sizes, builder);
}

// -----------------------------------------------------------------------------
// setRowField(sizes, key, patch): change one row's typed fields (stock, price) and keep the rest.
// Found by the row's own key, never by its position.
// -----------------------------------------------------------------------------
export function setRowField(sizes, key, patch) {
  // (Week 30 Day 7, Batch C2) Typing a COST marks costs as touched, so the save sends them (see costPrice.js).
  // Typing only stock or price leaves the flag alone, so a stock count never rewrites costs.
  const touched = Object.hasOwn(patch, 'cost') ? { costTouched: true } : {};
  return { ...sizes, ...touched, rows: sizes.rows.map((r) => (r.key === key ? { ...r, ...patch } : r)) };
}

// -----------------------------------------------------------------------------
// (Day 5) MERGED_CARDS: the four kind boxes of the ONE first question, with short everyday examples: [kind, title, example].
// ONE_KIND_CARD: the fifth box. Tapping it clears the four and means "nothing to choose".
// The words live here, written once and tested once (the screen only draws them).
// -----------------------------------------------------------------------------
export const MERGED_CARDS = [
  ['size', 'Size or amount', 'S, M, L or 1 kg, 5 L'],
  ['colour', 'Colour', 'Red, blue, black'],
  ['pattern', 'Pattern', 'Plain, striped'],
  ['other', 'Something else', 'Scent, flavour'],
];
export const ONE_KIND_CARD = { title: 'Only one kind', example: 'One size, one colour. Nothing to choose. Like a tote bag.' };

// -----------------------------------------------------------------------------
// (Day 5) tapKindCard(sizes, kind): what a tap on one of the four kind boxes does. Returns the next `sizes`, or null
// when this product must stay on the old typed table (the caller then uses its old switch).
//   - Coming from "Only one kind" or from nothing answered: choices switch on with ONLY this kind ticked (its older
//     ticked values and typed numbers come back from memory).
//   - Choices already on: that kind is switched on or off. Switching off the LAST kind means "nothing to choose", so
//     the product goes back to "Only one kind" (the rows are kept, so tapping a kind again brings them back).
// -----------------------------------------------------------------------------
export function tapKindCard(sizes, kind) {
  const builder = builderFromSizes(sizes);
  if (builder === null) return null;

  if (!sizes.hasOptions) {
    const only = { ...builder, use: { size: false, colour: false, pattern: false, other: false } };
    only.use[kind] = true;
    return applyBuilder(sizes, only);
  }

  const next = toggleKind(builder, kind);
  if (!KINDS.some((k) => next.use[k])) return switchOptions(sizes, false);
  return applyBuilder(sizes, next);
}
