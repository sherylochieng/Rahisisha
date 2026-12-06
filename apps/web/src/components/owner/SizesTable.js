// =============================================================================
// FILE: apps/web/src/components/owner/SizesTable.js   (Week 30 Day 3, Batch 4c-3b)
// =============================================================================
//
// ADDED (Week 30 Day 3, Batch 4c-4): THE TAP SCREEN
//   RELATED FILES (added):
//     - apps/web/src/components/owner/OptionsBuilder.js ... the new tap screen this card now shows
//     - apps/web/src/lib/optionsBuilder.js ................. its rules (taps, rows, decode of saved products)
//     - apps/web/docs/src/components/owner/OptionsBuilder.md  its guide
//   What changed here, in plain words:
//     1. The first thing the owner sees is now a short orange guide box ("Add your stock here") and
//        step 1: two big boxes, "One kind only" or "Different choices". They do the job the small
//        on/off switch did (toggle() below).
//     2. When the product has choices AND they can be shown as taps (builderFromSizes is not null),
//        the card shows <OptionsBuilder/>. Otherwise it shows the OLD typed table, kept exactly as it
//        was, so an older product with unusual column names never loses a row.
//     3. New optional prop `productPrice` (KES text) so the screen can say what buyers will pay.
//   Nothing about the saved shape changes: sizesToBody, validateSizes and the API are untouched.
//
// WHY THIS FILE EXISTS
//   The inside of card 3, "Sizes, colours and stock". The owner switches on "This comes in
//   different sizes or colours", names the two choices (for example Size and Pattern), and
//   types one row for each combination with how many she has. If the product has nothing to
//   choose, she types one number instead.
//
// WHY IMPORTANT
//   This is the first time an owner can enter sizes and stock at all. If it is confusing,
//   she will not use it and every shop page stays without sizes. So it shows, next to every
//   row, the exact words BUYERS will see ("In stock", "Only 2 left", "Sold out"), and it
//   explains in plain sentences that buyers never see her exact numbers.
//
// DANGER
//   1. It is a CONTROLLED component: it holds NO state of its own. It receives `sizes` and
//      hands back a new object through onChange. Never keep a second copy of the rows here,
//      or the form and the table will disagree.
//   2. Rows are keyed by `row.key` (stable) and never by their position. Keying by position
//      makes React reuse the wrong input when a row in the middle is removed, so typed text
//      jumps to the wrong row.
//   3. The columns' names are real inputs. If the second name is empty, the second column is
//      switched off (its inputs vanish) and its values are not saved.
//   4. This file only draws and edits. Checking (validateSizes) and saving (sizesToBody) are in
//      lib/sizesTable.js, which has tests. Do not copy those rules here.
//
// WHAT IT SOLVES
//   Props:
//     sizes     the table state (see lib/sizesTable.js)
//     onChange  (nextSizes) => void
//     errors    { option1Name?, option2Name?, general?, plainStock?, rows: { [key]: {...} } }
//     disabled  true while the form is saving
//
// SYSTEM DESIGN PRINCIPLE
//   "Dumb view, smart logic": the view renders state and reports edits; the rules are elsewhere.
//   One layout for every screen: a header row and one grid per row on a computer; each row
//   becomes a small stacked block on a phone (the same inputs, no duplicates).
//
// RULES
//   1. Switching options ON for the first time adds one blank row.
//   2. Switching options OFF keeps the rows in memory (so switching back brings them back) but
//      they are not saved while it is off.
//   3. "Add another" stops at 30 rows (the API limit).
//   4. Every input has an accessible name ("Size, row 2"). On a phone the visible label is
//      shown above the input; on a computer the header row acts as the label.
//   5. The row's status chip uses words AND colour (colour is never the only signal).
//
// PRACTICAL EXAMPLE
//   Mama Njeri names the columns Size and Pattern, adds S Floral 3, S Kitenge 0, M Floral 6.
//   The chips say "Only 3 left", "Sold out", "In stock", and the footer says "9 items in total".
//
// DECISIONS (and what we rejected)
//   - The two column NAMES sit in a small block above the table, not inside the header cells
//     like the first mockup, because a header cell cannot hold an input on a narrow phone.
//   - Rejected: a real <table> plus a second phone layout. Two layouts would double every
//     change. One CSS grid that reshapes itself does the job.
//   - Rejected: dropdowns for size. Owners sell "3XL", "Free size", "Kids 6": free text fits.
//
// WHERE USED
//   components/owner/ProductForm.js (inside card 3).
//
// TRADEOFFS
//   + One layout, easy to test, fully keyboard friendly.
//   - On a phone each row takes more height than a spreadsheet row. Tapping is easier though.
//
// HOW TO USE
//   <SizesTable sizes={sizes} onChange={setSizes} errors={sizeErrors} disabled={loading} />
//
// =============================================================================
// PIECE BY PIECE
//   toggle()        = THE "DIFFERENT SIZES?" SWITCH ON THE COUNTER.
//   update(patch)   = CHANGE ONE THING ON THE TABLE (like a name) AND KEEP THE REST.
//   updateRow(...)  = CHANGE ONE LINE OF THE ORDER FORM, FOUND BY ITS KEY.
//   addRow/removeRow= ADD OR TEAR OFF A LINE.
//   GRID_WITH_2 / GRID_WITH_1 = THE COLUMN WIDTHS ON A COMPUTER (with or without the second choice).
//   Cell            = ONE LABELLED BOX: label, input, error. Used for every cell so they all behave alike.
//   chooseKind(want)= (4c-4) THE TWO BIG BOXES OF STEP 1: "One kind only" or "Different choices".
//   builder         = (4c-4) THE TICKS FOR THE TAP SCREEN, OR null = USE THE OLD TYPED TABLE.
// =============================================================================

'use client';

// =============================================================================
// UPDATED (Week 30 Day 5, Product form revamp): THE LOGIC IS UNCHANGED, ONLY THE FIRST QUESTION AND THE LOOK
//   RELATED FILES (added): lib/stockNudge.js (when to ask the sizes question), SizeNudge.js (the question box),
//   ProductForm.js (passes the new props), optionParts.js (restyled step titles and choice cards).
//   WHAT CHANGED (all additive, the four questions, the tap screen and the typed table work exactly as before):
//   1. New prop `answered` (default true): while false, NEITHER big card is highlighted and nothing below them shows, so the
//      owner must tap one before she can go on. `onAnswer` tells the form she has answered.
//   2. New props `answerError`, `nudgeOpen`, `onNudgeYes`: the error under the two cards and the "Is this one really just
//      one thing?" box (SizeNudge) shown for fashion products answered "One kind only".
//   3. The orange guide box is now one short peach line (same meaning).
//   4. A small note under "Items in stock": leaving it empty means no Sold out and no low-stock warnings.
//   DANGER: `answered` must stay true by default or every existing caller would hide its stock card.
// =============================================================================
// =============================================================================
// UPDATE (Week 30 Day 7, Batch C2): the older typed table has a "Cost if different" column (empty = the product's Cost price box). Typing uses
// setRowCost from costPrice.js so costs are marked touched. The two column-width lists gained one 110px column. See costPrice.js.
// =============================================================================

import { FieldError, inputClass } from '../shared/formParts';
import SizeNudge from './SizeNudge';
import { MERGED_CARDS, ONE_KIND_CARD, tapKindCard } from '../../lib/optionsBuilder';
import OptionsBuilder from './OptionsBuilder';
import { useOptionsBuilder } from '../../hooks/useOptionsBuilder';
import { setRowCost } from '../../lib/costPrice';   // (Week 30 Day 7, Batch C2) typing a cost marks costs as touched
import { ChoiceCard, StatusChip, StepTitle } from './optionParts';
import {
  MAX_ROWS,
  newRow,
  rowStatus,
  sizesTotal,
} from '../../lib/sizesTable';

// Column widths from the `md` breakpoint up. With a second choice: 6 columns; without: 5.
// choice1 | choice2 | stock | price | buyers see | remove
const GRID_WITH_2 = 'md:grid-cols-[minmax(0,1.1fr)_minmax(0,1.1fr)_90px_110px_110px_140px_auto]';
const GRID_WITH_1 = 'md:grid-cols-[minmax(0,1.4fr)_90px_110px_110px_140px_auto]';

// (Batch 4c-4) The colour per status tone now lives in optionParts.js (StatusChip), so the old table
// and the tap screen show the same chip from ONE definition (it was a copy here before).

// One labelled input with its error. `labelText` is shown above the input on a phone and is
// visually hidden on a computer (the header row names the column there), but it is ALWAYS the
// input's accessible name.
function Cell({ id, labelText, value, onChange, disabled, error, placeholder, inputMode, width }) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1 block text-xs font-semibold text-gray-600 md:sr-only">
        {labelText}
      </label>
      <input
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        placeholder={placeholder}
        inputMode={inputMode}
        aria-invalid={error ? 'true' : 'false'}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`${inputClass(error)} min-h-[40px] py-2 ${width ?? ''}`}
      />
      <FieldError id={`${id}-error`} message={error} />
    </div>
  );
}

export default function SizesTable({
  sizes,
  onChange,
  errors = { rows: {} },
  productPrice = '',
  disabled = false,
  // (Day 5) First-question controls. Defaults keep every older caller working exactly as before.
  answered = true,
  onAnswer,
  answerError = '',
  nudgeOpen = false,
  onNudgeYes,
}) {
  const rowErrors = errors.rows ?? {};
  const name1 = sizes.option1Name.trim() || 'Choice';
  const name2 = sizes.option2Name.trim();     // '' = no second choice
  const hasSecond = name2 !== '';

  // Merge a small change into the table state and report it.
  function update(patch) {
    onChange({ ...sizes, ...patch });
  }

  // The switch. First time ON: start with one blank row so there is something to type into.
  function toggle() {
    if (sizes.hasOptions) {
      update({ hasOptions: false });
    } else {
      update({ hasOptions: true, rows: sizes.rows.length === 0 ? [newRow()] : sizes.rows });
    }
  }

  // (Batch 4c-4) The two big boxes of step 1. `want` is true for "Different choices".
  // - Turning choices ON with the tap screen: rows are built from the ticks (none yet = no rows, so
  //   no blank row to confuse her). If rows already exist they are kept.
  // - Turning choices OFF: only the flag changes, so the rows come back when she turns them on again.
  // - The old typed table (builder is null) keeps its original behaviour through toggle().
  function chooseKind(want) {
    // (Day 5) Any tap on one of the two boxes counts as answering Question 1, even if it is the box already on.
    if (onAnswer) onAnswer();
    if (want === sizes.hasOptions) return;
    if (!switchTo(want)) toggle();     // the hook says false for an old product: use the old switch
  }

  function updateRow(key, patch) {
    update({ rows: sizes.rows.map((r) => (r.key === key ? { ...r, ...patch } : r)) });
  }

  function addRow() {
    if (sizes.rows.length >= MAX_ROWS) return;
    update({ rows: [...sizes.rows, newRow()] });
  }

  function removeRow(key) {
    update({ rows: sizes.rows.filter((r) => r.key !== key) });
  }

  const on = sizes.hasOptions;

  // (Batch 4c-4) The ticks for the tap screen, or null when this product must use the old typed table.
  const { builder, switchTo } = useOptionsBuilder(sizes, onChange);

  // (Day 5) ONE FIRST QUESTION for products that use the tap screen. A tap on a kind box switches the choices on with
  // that kind (or switches the kind on or off); "Only one kind" is the old "One kind only" box. All the rules are in
  // lib/optionsBuilder.js (tapKindCard / switchOptions), tested in tests/optionsBuilderMerged.test.mjs.
  function tapKind(kind) {
    if (onAnswer) onAnswer();
    const next = tapKindCard(sizes, kind);
    if (next !== null) onChange(next);
  }
  // "No, add sizes" in the sizes question: tap the Size box.
  function addSizes() {
    const next = tapKindCard(sizes, 'size');
    if (next !== null) { if (onAnswer) onAnswer(); onChange(next); } else chooseKind(true);
  }

  return (
    <div className="flex flex-col gap-4">
      {/* (Batch 4c-4) THE ORANGE GUIDE BOX: tells her what this card is for, in one breath. */}
      {/* (Day 5) The orange box became one short peach line, same meaning, calmer look. */}
      <div className="rounded-xl border border-orange-200 bg-orange-50 px-4 py-3 text-sm text-orange-950">
        <p>
          <strong>Add stock:</strong> tell us how many you have and we do the counting. This decides whether buyers see{' '}
          <strong>Add to cart</strong> or <strong>Choose size</strong>, and they see &quot;Only 2 left&quot; or &quot;Sold out&quot;.
        </p>
      </div>

      {/* (Day 5) THE ONE FIRST QUESTION (modern products). Tap everything that fits, or "Only one kind". */}
      {builder !== null && (
        <div className="flex flex-col gap-3">
          <StepTitle n={1}>What do buyers choose from?</StepTitle>
          <p className="text-sm text-gray-700">Tap all that fit.</p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {MERGED_CARDS.map(([kind, title, example]) => (
              <ChoiceCard
                key={kind}
                on={answered && on && builder.use[kind]}
                disabled={disabled}
                title={title}
                example={example}
                onClick={() => tapKind(kind)}
              />
            ))}
            <div className="sm:col-span-2 lg:col-span-4">
              <ChoiceCard
                on={answered && !on}
                disabled={disabled}
                title={ONE_KIND_CARD.title}
                example={ONE_KIND_CARD.example}
                onClick={() => chooseKind(false)}
              />
            </div>
          </div>
        </div>
      )}

      {/* (Batch 4c-4) STEP 1: HOW DO YOU SELL THIS PRODUCT? Two big boxes replace the small on/off switch.
          (Day 5) Now only for an OLD product that must use the typed table (builder === null). */}
      {builder === null && (
      <div className="flex flex-col gap-3">
        <StepTitle n={1}>How do you sell this product?</StepTitle>
        <p className="text-sm text-gray-700"><strong>Tap ONE of the two boxes.</strong> Pick the one that sounds like this product.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {[
            [false, 'One kind only', 'Everyone who buys it gets the same thing. There is nothing to choose.', 'a tote bag, a pair of earrings.'],
            [true, 'Different choices', 'Buyers pick one choice before they buy.', 'a dress in S, M and L, a bottle of oil in 1 L and 5 L, a soap in 3 scents.'],
          ].map(([want, title, text, example]) => (
            <ChoiceCard
              key={title}
              tagged
              on={answered && on === want}
              disabled={disabled}
              title={title}
              text={text}
              example={example}
              onClick={() => chooseKind(want)}
            />
          ))}
        </div>
      </div>
      )}

      {/* (Day 5) The error and the sizes question sit right under the two big cards. */}
      {answerError && <FieldError id="stock-answer-error" message={answerError} />}
      {nudgeOpen && <SizeNudge onYes={onNudgeYes} onNo={addSizes} />}

      {!answered ? null : on && builder !== null ? (
        // (Batch 4c-4) THE TAP SCREEN: steps 2 and on. All its rules are in lib/optionsBuilder.js.
        <OptionsBuilder sizes={sizes} onChange={onChange} errors={errors} productPrice={productPrice} disabled={disabled} merged />
      ) : on ? (
        // THE OLD TYPED TABLE: kept for older products whose column names cannot be shown as taps.
        <div className="flex flex-col gap-4">
          <p className="text-sm leading-relaxed text-gray-600">
            Add one row for each choice a buyer can pick, and say how many you have. You can
            change the column names, for example to &quot;Pattern&quot;.
          </p>

          {/* THE TWO COLUMN NAMES */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="option1-name" className="mb-1 block text-sm font-semibold text-gray-800">
                Name of the first choice
              </label>
              <input
                id="option1-name"
                value={sizes.option1Name}
                onChange={(e) => update({ option1Name: e.target.value })}
                disabled={disabled}
                maxLength={30}
                aria-invalid={errors.option1Name ? 'true' : 'false'}
                aria-describedby={errors.option1Name ? 'option1-name-error' : undefined}
                className={inputClass(errors.option1Name)}
                placeholder="Size"
              />
              <FieldError id="option1-name-error" message={errors.option1Name} />
            </div>
            <div>
              <label htmlFor="option2-name" className="mb-1 block text-sm font-semibold text-gray-800">
                Name of the second choice <span className="font-normal text-gray-600">(optional)</span>
              </label>
              <input
                id="option2-name"
                value={sizes.option2Name}
                onChange={(e) => update({ option2Name: e.target.value })}
                disabled={disabled}
                maxLength={30}
                aria-invalid={errors.option2Name ? 'true' : 'false'}
                aria-describedby={errors.option2Name ? 'option2-name-error' : undefined}
                className={inputClass(errors.option2Name)}
                placeholder="Colour or print"
              />
              <FieldError id="option2-name-error" message={errors.option2Name} />
              <p className="mt-1 text-xs text-gray-500">Only sizes? Leave this empty.</p>
            </div>
          </div>

          {/* THE ROWS. The header row shows only on a computer (on a phone every cell has its own label). */}
          <div className="flex flex-col gap-3">
            <div
              className={`hidden gap-2 px-3 text-xs font-bold text-gray-700 md:grid ${
                hasSecond ? GRID_WITH_2 : GRID_WITH_1
              }`}
              aria-hidden="true"
            >
              <span>{name1}</span>
              {hasSecond && <span>{name2}</span>}
              <span>Stock</span>
              <span>Price if different</span>
              <span>Cost if different</span>
              <span>Buyers see</span>
              <span />
            </div>

            {sizes.rows.map((row, index) => {
              const e = rowErrors[row.key] ?? {};
              const status = rowStatus(row);
              const n = index + 1;
              const base = `row-${row.key}`;
              return (
                <div
                  key={row.key}
                  // Phone: a small bordered block with 2 columns. Computer: one aligned line.
                  className={`grid grid-cols-2 gap-2 rounded-lg border border-gray-200 p-3 md:items-start md:rounded-none md:border-0 md:border-t md:px-3 md:pt-3 ${
                    hasSecond ? GRID_WITH_2 : GRID_WITH_1
                  }`}
                >
                  <Cell
                    id={`${base}-o1`}
                    labelText={`${name1}, row ${n}`}
                    value={row.option1Value}
                    onChange={(v) => updateRow(row.key, { option1Value: v })}
                    disabled={disabled}
                    error={e.option1Value}
                    placeholder={name1 === 'Size' ? 'S' : ''}
                  />
                  {hasSecond && (
                    <Cell
                      id={`${base}-o2`}
                      labelText={`${name2}, row ${n}`}
                      value={row.option2Value}
                      onChange={(v) => updateRow(row.key, { option2Value: v })}
                      disabled={disabled}
                      error={e.option2Value}
                    />
                  )}
                  <Cell
                    id={`${base}-stock`}
                    labelText={`Stock, row ${n}`}
                    value={row.stock}
                    onChange={(v) => updateRow(row.key, { stock: v })}
                    disabled={disabled}
                    error={e.stock}
                    inputMode="numeric"
                    placeholder="0"
                  />
                  <Cell
                    id={`${base}-price`}
                    labelText={`Price if different, row ${n}`}
                    value={row.price}
                    onChange={(v) => updateRow(row.key, { price: v })}
                    disabled={disabled}
                    error={e.price}
                    inputMode="decimal"
                    placeholder="Same"
                  />

                  {/* (Week 30 Day 7, Batch C2) COST IF DIFFERENT: empty = the product's Cost price box is used. */}
                  <Cell
                    id={`${base}-cost`}
                    labelText={`Cost if different, row ${n}`}
                    value={row.cost}
                    onChange={(v) => onChange(setRowCost(sizes, row.key, v))}
                    disabled={disabled}
                    error={e.cost}
                    inputMode="decimal"
                    placeholder={sizes.productCost || 'Same'}
                  />

                  {/* WHAT BUYERS WILL SEE for this row */}
                  <div className="col-span-1 flex min-h-[40px] items-center md:min-h-[40px]">
                    <StatusChip status={status} />
                  </div>

                  <div className="col-span-1 flex items-center justify-end md:min-h-[40px]">
                    <button
                      type="button"
                      onClick={() => removeRow(row.key)}
                      disabled={disabled}
                      aria-label={`Remove row ${n}`}
                      className="min-h-[40px] px-2 text-sm font-medium text-red-700 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <FieldError id="sizes-general-error" message={errors.general} />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={addRow}
              disabled={disabled || sizes.rows.length >= MAX_ROWS}
              className="min-h-[44px] rounded-lg border border-brand-navy bg-white px-4 text-sm font-semibold text-brand-navy hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Add another
            </button>
            <span className="text-sm text-gray-600" aria-live="polite">
              {sizesTotal(sizes)} items in total
            </span>
          </div>

          <p className="text-sm leading-relaxed text-gray-600">
            Buyers see &quot;In stock&quot;, &quot;Only 2 left&quot; or &quot;Sold out&quot;. They never see your exact numbers.
            For now, you update the numbers yourself. Updating them automatically after M-Pesa payments is coming soon.
          </p>
        </div>
      ) : (
        // NO OPTIONS: one number is enough.
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <label htmlFor="plain-stock" className="mb-1 block text-sm font-semibold text-gray-800">
              Items in stock
            </label>
            <input
              id="plain-stock"
              value={sizes.plainStock}
              onChange={(e) => update({ plainStock: e.target.value })}
              disabled={disabled}
              inputMode="numeric"
              aria-invalid={errors.plainStock ? 'true' : 'false'}
              aria-describedby={errors.plainStock ? 'plain-stock-error' : undefined}
              className={`${inputClass(errors.plainStock)} w-32`}
              placeholder="12"
            />
            <FieldError id="plain-stock-error" message={errors.plainStock} />
          </div>
          <p className="max-w-md text-sm leading-relaxed text-gray-600">
            Nothing to choose, so one number is enough. For example a tote bag, a bottle of oil or a
            bag of cereal. Leave it empty if you do not want to count this product.
          </p>
          {/* (Day 5) The honest cost of "I will count later". */}
          <p className="basis-full text-sm text-gray-600">
            Not counting yet? You can leave it empty and count later. Until then buyers will not see Sold out and you will
            get no low-stock warnings.
          </p>
        </div>
      )}
    </div>
  );
}
