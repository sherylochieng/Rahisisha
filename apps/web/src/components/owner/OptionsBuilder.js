'use client';

// =============================================================================
// FILE: apps/web/src/components/owner/OptionsBuilder.js   (Week 30 Day 3, Batch 4c-4)
// =============================================================================
//
// RELATED FILES
//   - apps/web/docs/src/components/owner/OptionsBuilder.md ... this file's guide
//   - apps/web/src/lib/optionsBuilder.js ...................... ALL the rules and ALL the words (taps, rows, saving shape, decode)
//   - apps/web/src/hooks/useOptionsBuilder.js ................. wires the rules to the form's `sizes` state (ticks, rebuild, edit a row)
//   - apps/web/src/hooks/useDraftAction.js .................... the "type a word, press Add, read the note" behaviour
//   - apps/web/src/components/owner/optionParts.js ............ the shared tap box, step heading and status chip
//   - apps/web/src/lib/sizesTable.js .......................... the state shape, rowStatus, sizesTotal, MAX_ROWS
//   - apps/web/src/components/owner/SizesTable.js ............. the card that decides when to show this screen
//   - apps/web/src/components/shared/formParts.js ............. inputClass and FieldError (the shared box look)
//   - apps/web/src/components/owner/ProductForm.js ............ owns the `sizes` state this screen edits
//   - apps/web/tests/optionsBuilder.test.mjs .................. proves the rules this screen only draws
//
// WHY THIS FILE EXISTS
//   The inside of card 3 when a product comes in different choices. Instead of a blank table, the
//   owner is walked through short numbered steps:
//     2  What do buyers choose between?   (tap Size or amount, Colour, Pattern, Something else)
//     3+ One box for each thing she tapped (tap S, M, L, or 1 kg, 5 L, or Red, Blue, or type her own)
//     last  How many do you have of each?  (one row for every choice, with the price shown clearly)
//   She never has to name a column or type a combination herself.
//
// WHY IMPORTANT
//   If this card is confusing, owners will not enter sizes and stock, and the shop pages stay
//   without choices. Every sentence is plain words, and the price part says out loud: "this
//   product costs KES 160; if one choice costs more, type its price in that row; if you leave it
//   empty, the product price is used".
//
// DANGER
//   1. It draws and edits ONLY. Every rule (cleaning "2 litres", building rows, joining two kinds
//      into the second column, remembering numbers) lives in lib/optionsBuilder.js. Never copy a
//      rule here: the form and the tests would disagree.
//   2. It holds NO copy of the table. The words she is typing and the friendly note live in the
//      useDraftAction hook; the ticks and rebuilt rows live in useOptionsBuilder (which only reads and
//      writes the parent's `sizes`). Everything that gets saved comes through onChange(sizes).
//   3. Rows are keyed by `row.key`, never by position, so typing does not jump when a row is removed.
//   4. Stock numbers count PACKS of a choice (20 next to "1 L" = twenty 1-litre bottles). The screen
//      says this out loud when amounts are used. Never show shoppers the exact number (owner only).
//   5. Colour is never the only signal: every status chip has words, every tick has a tick mark.
//
// WHAT IT SOLVES
//   Real life: Mama Njeri taps Size, Colour, Pattern; taps S, M, L; Blue, Red; Floral, Plain. Twelve
//   rows appear. She types 4 in S Blue Floral, 180 as the price of every L, removes "L Red Plain"
//   because she does not stock it, and presses Add product on the form.
//
// SYSTEM DESIGN
//   Layer: component (web, owner area), a controlled "dumb view".
//   Owner taps -> THIS FILE -> lib/optionsBuilder.js (applyBuilder) -> onChange(sizes)
//   -> ProductForm.js state -> lib/sizesTable.js (validateSizes, sizesToBody) -> API -> Postgres.
//   In: sizes, errors, disabled, productPrice (text, KES). Out: onChange(nextSizes).
//   Must never: call the API, save, or change what sizesToBody sends.
//   Depended on by: SizesTable.js only. A change to its props must be mirrored there.
//   Scale: it runs in one owner's browser; 30 rows is the most it ever draws.
//   Where in Rahisisha: card 3 of the product form, the owner side of "safe stock" (ADR-0004).
//
// SYSTEM DESIGN PRINCIPLE
//   - Dumb view, smart logic (functional core in lib, thin shell here).
//   - Single source of truth: `sizes.rows`; the ticks are always derivable from them.
//   - DRY: the box look comes from formParts, the status words from rowStatus (the SAME words buyers see).
//   - Accessibility first: every input has a real label, ticks are buttons with aria-pressed.
//
// RULES
//   1. Size or amount is switched on to start with; she can switch any kind on or off.
//   2. A kind that is on but has nothing ticked adds nothing to the rows.
//   3. "Something else" needs a name before values can be added; she can tap a quick name or type one.
//   4. More than 30 rows shows a clear message (the form also blocks saving).
//   5. The "Same number for every row" helper only accepts whole numbers.
//   6. Each row shows: the choice, How many, Different price, Buyers pay, what buyers will see, Remove.
//
// WHY IT IS USED
//   SizesTable.js renders it when the product has options and the saved names can be shown as taps
//   (builderFromSizes is not null). Otherwise SizesTable.js keeps the old typed table.
//
// PRACTICAL EXAMPLE
//   <OptionsBuilder sizes={sizes} onChange={setSizes} errors={sizeErrors} productPrice="160" disabled={loading} />
//
// DECISIONS (and what we rejected)
//   - Tap-boxes with the meaning under them (S = Small) instead of dropdowns: faster on a phone and
//     the owner sees every choice at once. She can still type any word that is not in the list.
//   - One row per combination (the table she asked for), not a nested "group by size" layout, because
//     she wants to type a price on any row. Rejected: size groups with one price per size.
//   - The price rule is written out in a bordered box above the rows, not hidden in a tooltip.
//
// WHERE USED
//   components/owner/SizesTable.js (card 3 of components/owner/ProductForm.js).
//
// TRADEOFFS
//   + Very guided, almost no typing, almost no way to make a structural mistake.
//   - Longer than the old table for a product with a single choice. The old "switch + one column"
//     feel is still one tap away (tap only Size).
//
// HOW TO USE
//   1. Keep `sizes` in state in the parent (see ProductForm.js).
//   2. Render <OptionsBuilder sizes={sizes} onChange={setSizes} errors={errors} productPrice={price} disabled={saving} />.
//   3. Save with sizesToBody(sizes) as before. This component does not save.
//
// REUSE IN FUTURE PROJECTS
//   1. A salon booking app: tap "Service length" and "Stylist", tick 30 / 60 min and the stylists, and
//      get one row per (length, stylist) to price. Swap the kind names in lib/optionsBuilder.js; this
//      file barely changes.
//   2. A school fee tracker: tap "Class" and "Term", tick the classes and terms, and get a fee row for
//      each pair. Copy both files and the test; change the vocabulary arrays.
//   Rahisisha-specific: the KES wording and the stock chip words. General: the tap -> rows pattern.
//   Copy checklist: this file, lib/optionsBuilder.js, formParts.js, its test; run `node --test`.
//
// WHEN SOMETHING GOES WRONG
//   - Rows do not appear: check the ticks (a kind with nothing ticked adds nothing) and that
//     "Something else" has a name.
//   - A number jumps to another row: a row key is missing or duplicated (rule 3 of DANGER).
//   - "Buyers pay" is empty: the product price is empty or not a price yet (pass productPrice).
//   - The save is blocked with "You can add up to 30 rows": untick a value (the screen counts for you).
// =============================================================================
//
// EXPLAINED PIECE BY PIECE
//   KindBox        = ONE SHELF: its own taps, a "type your own" box and a friendly note.
//   RowCard        = ONE LINE OF THE ORDER FORM: the choice, how many, price and what buyers see.
//   OptionsBuilder = THE SHOPKEEPER WHO DRAWS ALL OF IT AND PASSES EVERY CHANGE BACK.
//   (Tap, StepTitle, StatusChip, the four questions' words and the shelf wording are NOT here any more:
//    they come from optionParts.js and lib/optionsBuilder.js so each is written once.)
// =============================================================================

// =============================================================================
// UPDATE (Week 30 Day 7, Batch C2): every RowCard has a "Different cost (KES)" box next to "Different price". Empty = the product's Cost price
// box is used (its value shows as the grey hint). Typing goes through setRow -> setRowField, which marks costs as touched. See costPrice.js.
// =============================================================================

import { FieldError, inputClass } from '../shared/formParts';
import { MAX_ROWS, rowStatus, sizesTotal } from '../../lib/sizesTable';
import {
  COLOUR_DOTS, KIND_CARDS, MAX_OTHER_NAME, OTHER_NAMES,
  activeKinds, addValue, builderRowCount, kindName, rowParts, rowPrice, setMode, setOtherName,
  shelfFor, toggleKind, toggleValue,
} from '../../lib/optionsBuilder';
// (Day 5) The one-first-question layout: the kind boxes are drawn by SizesTable, so this screen starts at the shelves.
// `merged` = true hides its own "What do buyers choose between?" boxes and numbers the next steps from 2 (not 3).
import { useOptionsBuilder } from '../../hooks/useOptionsBuilder';
import { useDraftAction } from '../../hooks/useDraftAction';
import { ChoiceCard, StatusChip, StepTitle, Tap } from './optionParts';

// -----------------------------------------------------------------------------
// KindBox: one shelf (Sizes, Colours, Patterns, or the "something else" kind).
//   Taps, plus a box to type a word that is not in the list. The words on the shelf (title, prompt,
//   quick values) come from shelfFor() in the lib, so nothing is written twice.
// -----------------------------------------------------------------------------
function KindBox({ n, kind, builder, disabled, onBuilder }) {
  const shelf = shelfFor(builder, kind);
  const picked = builder.sel[kind];

  // Words she typed that are not in the quick list still show as ticked taps, so she can untick them.
  const own = picked.filter((p) => !shelf.vocab.some(([label]) => label === p));
  const taps = [
    ...shelf.vocab.map(([label, meaning]) => ({ label, meaning })),
    ...own.map((label) => ({ label, meaning: 'Your own' })),
  ];

  // "Type it and press Add": the lib decides (cleaning, duplicates), the hook remembers the typing.
  const typed = useDraftAction((text) => {
    const result = addValue(builder, kind, text);
    if (result.added) onBuilder(result.builder);
    return { ok: result.added, note: result.note };
  });
  const inputId = `add-${kind}`;

  return (
    <div className="flex flex-col gap-3">
      <StepTitle n={n}>{shelf.title}</StepTitle>

      {/* Size only: clothing sizes or amounts? (the two lists never mix) */}
      {kind === 'size' && (
        <div className="flex flex-col gap-2">
          <span className="text-sm font-semibold text-gray-800">What kind of size?</span>
          <div className="flex flex-wrap gap-2">
            <Tap wide on={builder.mode === 'clothing'} disabled={disabled} title="Clothing sizes" sub="S, M, L, 38, 40"
              onClick={() => onBuilder(setMode(builder, 'clothing'))} />
            <Tap wide on={builder.mode === 'amount'} disabled={disabled} title="Amounts" sub="kg, g, litres, ml"
              onClick={() => onBuilder(setMode(builder, 'amount'))} />
          </div>
        </div>
      )}

      {/* Something else only: what is it called? */}
      {kind === 'other' && (
        <div className="flex flex-col gap-2">
          <label htmlFor="other-name" className="text-sm font-semibold text-gray-800">
            What is it called? Tap one or type your own name.
          </label>
          <div className="flex flex-wrap gap-2">
            {OTHER_NAMES.map((name) => (
              <Tap key={name} on={builder.otherName === name} disabled={disabled} title={name}
                onClick={() => onBuilder(setOtherName(builder, name))} />
            ))}
          </div>
          <input
            id="other-name"
            value={builder.otherName}
            onChange={(e) => onBuilder(setOtherName(builder, e.target.value))}
            disabled={disabled}
            maxLength={MAX_OTHER_NAME}
            placeholder="For example Flavour"
            className={`${inputClass(false)} max-w-xs`}
          />
        </div>
      )}

      <p className="text-sm font-semibold text-gray-800">{shelf.prompt}</p>
      <div className="flex flex-wrap gap-2">
        {taps.map((t) => (
          <Tap
            key={t.label}
            on={picked.includes(t.label)}
            disabled={disabled}
            title={t.label}
            sub={t.meaning}
            dot={kind === 'colour' ? COLOUR_DOTS[t.label] ?? '#E2E8F0' : undefined}
            onClick={() => onBuilder(toggleValue(builder, kind, t.label))}
          />
        ))}
      </div>

      {/* Type your own */}
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor={inputId} className="text-sm text-gray-600">Not in the list? Type it:</label>
        <input
          id={inputId}
          value={typed.draft}
          onChange={(e) => typed.setDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); typed.submit(); } }}
          disabled={disabled}
          placeholder={shelf.placeholder}
          className={`${inputClass(false)} max-w-[14rem]`}
        />
        <button
          type="button"
          onClick={typed.submit}
          disabled={disabled}
          className="min-h-[38px] rounded-lg border border-brand-navy bg-white px-4 text-sm font-bold text-brand-navy hover:bg-gray-50 disabled:opacity-60"
        >
          Add
        </button>
        <span className="text-sm font-semibold text-gray-800" aria-live="polite">{typed.note}</span>
      </div>
    </div>
  );
}

// -----------------------------------------------------------------------------
// RowCard: one choice she can sell (for example "L  Blue  Floral"): how many, price, what buyers see.
// -----------------------------------------------------------------------------
function RowCard({ row, parts, errors, productPrice, productCost = '', disabled, onRow, onRemove }) {
  const price = rowPrice(row, productPrice);
  const title = parts[0];
  const rest = parts.slice(1);
  const label = parts.join(' ');
  const base = `row-${row.key}`;
  // The messages validateSizes / the server put on this row's choice (stock and price show under their own boxes).
  const choiceError = errors.option1Value || errors.option2Value;

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-gray-300 bg-white p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-base font-bold text-gray-900">{title}</span>
        {rest.map((p) => (
          <span key={p} className="rounded-full bg-gray-200 px-2.5 py-0.5 text-xs font-semibold text-gray-900">{p}</span>
        ))}
        <button
          type="button"
          onClick={onRemove}
          disabled={disabled}
          aria-label={`Remove ${label}`}
          className="ml-auto min-h-[40px] px-2 text-sm font-semibold text-red-700 underline"
        >
          Remove row
        </button>
      </div>
      {choiceError ? <p className="text-xs text-red-600">{choiceError}</p> : null}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-[110px_160px_160px_150px_1fr]">
        <div>
          <label htmlFor={`${base}-stock`} className="mb-1 block text-xs font-semibold text-gray-700">How many</label>
          <input
            id={`${base}-stock`}
            value={row.stock}
            onChange={(e) => onRow({ stock: e.target.value })}
            disabled={disabled}
            inputMode="numeric"
            placeholder="0"
            aria-label={`How many ${label}`}
            aria-invalid={errors.stock ? 'true' : 'false'}
            aria-describedby={errors.stock ? `${base}-stock-error` : undefined}
            className={`${inputClass(errors.stock)} min-h-[44px]`}
          />
          <FieldError id={`${base}-stock-error`} message={errors.stock} />
        </div>
        <div>
          <label htmlFor={`${base}-price`} className="mb-1 block text-xs font-semibold text-gray-700">Different price (KES)</label>
          <input
            id={`${base}-price`}
            value={row.price}
            onChange={(e) => onRow({ price: e.target.value })}
            disabled={disabled}
            inputMode="decimal"
            placeholder={productPrice || 'Same'}
            aria-label={`Different price for ${label}`}
            aria-invalid={errors.price ? 'true' : 'false'}
            aria-describedby={errors.price ? `${base}-price-error` : undefined}
            className={`${inputClass(errors.price)} min-h-[44px]`}
          />
          <FieldError id={`${base}-price-error`} message={errors.price} />
        </div>
        {/* (Week 30 Day 7, Batch C2) DIFFERENT COST: empty = the product's Cost price box is used for this choice. */}
        <div>
          <label htmlFor={`${base}-cost`} className="mb-1 block text-xs font-semibold text-gray-700">Different cost (KES)</label>
          <input
            id={`${base}-cost`}
            value={row.cost}
            onChange={(e) => onRow({ cost: e.target.value })}
            disabled={disabled}
            inputMode="decimal"
            placeholder={productCost || 'Same'}
            aria-label={`Different cost for ${label}`}
            aria-invalid={errors.cost ? 'true' : 'false'}
            aria-describedby={errors.cost ? `${base}-cost-error` : undefined}
            className={`${inputClass(errors.cost)} min-h-[44px]`}
          />
          <FieldError id={`${base}-cost-error`} message={errors.cost} />
        </div>
        <div>
          <span className="mb-1 block text-xs font-semibold text-gray-700">Buyers pay</span>
          <span className={`block text-sm font-bold ${price.different ? 'text-orange-800' : 'text-gray-900'}`}>
            {price.text ? `KES ${price.text}` : 'KES ?'}
          </span>
          <span className="block text-xs text-gray-600">
            {price.different ? 'different price' : price.text ? 'same as product' : 'add the product price'}
          </span>
        </div>
        <div className="flex items-end">
          <StatusChip status={rowStatus(row)} />
        </div>
      </div>

      {price.sameAsProduct && (
        <p className="text-xs text-gray-600">This is the same as the product price, so you can leave it empty.</p>
      )}
      {price.suspicious && (
        <p className="text-xs font-semibold text-orange-800">
          KES {price.text} is very different from KES {productPrice}. Is that right? Check for an extra zero.
        </p>
      )}
    </div>
  );
}

// -----------------------------------------------------------------------------
// OptionsBuilder: the whole card body. Controlled: it keeps no copy of the table.
// SizesTable only renders it when builderFromSizes(sizes) is not null, so `builder` is set here.
// -----------------------------------------------------------------------------
export default function OptionsBuilder({ sizes, onChange, errors = { rows: {} }, productPrice = '', disabled = false, merged = false }) {
  const rowErrors = errors.rows ?? {};
  const { builder, change, setRow, removeRow, fillAll } = useOptionsBuilder(sizes, onChange);

  // "Same number for every row": the hook remembers the typing, the lib decides what is a valid number.
  const same = useDraftAction((text) => {
    if (!/^\d{1,6}$/.test(text.trim())) return { ok: false, note: 'Type a whole number first.' };
    fillAll(text);
    return { ok: true, note: 'Done.' };
  });

  const used = KIND_CARDS.map(([kind]) => kind).filter((k) => builder.use[k]);
  const count = builderRowCount(builder);
  const amountsOn = builder.use.size && builder.mode === 'amount' && builder.sel.size.length > 0;

  return (
    <div className="flex flex-col gap-6">
      {/* STEP 2: what do buyers choose between? (hidden when SizesTable already asked it as Question 1) */}
      {!merged && (
      <div className="flex flex-col gap-3">
        <StepTitle n={2}>What do buyers choose between?</StepTitle>
        <p className="text-sm leading-relaxed text-gray-700">
          <strong>Tap everything that fits this product.</strong> A dress: Size, Colour, Pattern. A bottle of
          oil: Size or amount (1 L, 5 L). A soap: Something else (Scent). Tap only what fits.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          {KIND_CARDS.map(([kind, title, example]) => (
            <ChoiceCard
              key={kind}
              on={builder.use[kind]}
              disabled={disabled}
              title={title}
              example={example}
              onClick={() => change(toggleKind(builder, kind))}
            />
          ))}
        </div>
      </div>
      )}

      {/* STEPS 3...: one shelf for each kind that is switched on */}
      {used.map((kind, i) => (
        <KindBox key={kind} n={(merged ? 2 : 3) + i} kind={kind} builder={builder} disabled={disabled} onBuilder={change} />
      ))}

      {/* LAST STEP: how many of each, and the price */}
      <div className="flex flex-col gap-3 border-t border-gray-200 pt-5">
        <StepTitle n={(merged ? 2 : 3) + used.length}>How many do you have of each?</StepTitle>

        {/* (Day 5) Short line first; the long price explanation is one tap away so the card is not crowded. */}
        <p className="text-sm text-gray-700">
          Buyers pay <strong>{productPrice ? `KES ${productPrice}` : 'the price you typed above'}</strong> for each. One choice
          costs different? Type its price in its row.
        </p>
        <details className="text-sm">
          <summary className="cursor-pointer py-1 font-semibold text-orange-800 underline">About the price: show more</summary>
        {/* THE PRICE EXPLAINER: said out loud, in the same words every time */}
        <div className="mt-2 rounded-xl border border-brand-navy p-3 text-sm leading-relaxed text-gray-900">
          <p className="font-extrabold">About the price</p>
          <p>This product costs <strong>{productPrice ? `KES ${productPrice}` : 'the price you typed above'}</strong>.</p>
          <p><strong>Same price for every choice?</strong> Leave &quot;Different price&quot; empty. The product price is used for everything.</p>
          <p>
            <strong>One choice costs more or less?</strong> Type its price in that row only. For example, if Large
            costs KES 180, type 180 in the Large row. &quot;Buyers pay&quot; shows what the buyer will be charged.
          </p>
        </div>
        </details>

        {amountsOn && (
          <p className="rounded-xl border border-orange-300 bg-orange-50 p-3 text-sm text-gray-900">
            <strong>&quot;How many&quot; counts packs, not the total.</strong> If the row says 1 L and you type 20,
            that means 20 bottles of 1 L, not 20 litres.
          </p>
        )}

        {count > MAX_ROWS && (
          <p className="text-sm font-bold text-orange-800">
            That makes {count} rows. The most one product can have is {MAX_ROWS}. Take away a few choices.
          </p>
        )}

        {sizes.rows.length > 0 ? (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="fill-all" className="text-sm text-gray-600">Same number for every row:</label>
              <input
                id="fill-all"
                value={same.draft}
                onChange={(e) => same.setDraft(e.target.value.replace(/[^0-9]/g, ''))}
                disabled={disabled}
                inputMode="numeric"
                placeholder="e.g. 5"
                className={`${inputClass(false)} w-24`}
              />
              <button
                type="button"
                onClick={same.submit}
                disabled={disabled}
                className="min-h-[38px] rounded-lg border border-brand-navy bg-white px-4 text-sm font-bold text-brand-navy hover:bg-gray-50 disabled:opacity-60"
              >
                Fill all rows
              </button>
              <span className="text-sm font-semibold text-gray-800" aria-live="polite">{same.note}</span>
            </div>

            <div className="flex flex-col gap-3">
              {sizes.rows.map((row) => (
                <RowCard
                  key={row.key}
                  row={row}
                  parts={rowParts(sizes, row)}
                  errors={rowErrors[row.key] ?? {}}
                  productPrice={productPrice}
                  productCost={sizes.productCost}
                  disabled={disabled}
                  onRow={(patch) => setRow(row.key, patch)}
                  onRemove={() => removeRow(row.key)}
                />
              ))}
            </div>
          </>
        ) : (
          <div className="rounded-xl border border-dashed border-gray-300 p-5 text-center text-sm text-gray-600">
            Nothing here yet. Tap what the product comes in above, choose some, and the rows appear here.
          </div>
        )}

        <FieldError id="sizes-general-error" message={errors.general} />
        <FieldError id="option1-name-error" message={errors.option1Name} />
        <FieldError id="option2-name-error" message={errors.option2Name} />

        <p className="text-sm font-bold text-gray-900" aria-live="polite">
          {sizesTotal(sizes)} in stock across {sizes.rows.length} {sizes.rows.length === 1 ? 'row' : 'rows'}.
        </p>
        <p className="text-sm leading-relaxed text-gray-600">
          Buyers see &quot;In stock&quot;, &quot;Only 2 left&quot; or &quot;Sold out&quot;. They never see your exact numbers.
          For now, you update the numbers yourself. Updating them automatically after M-Pesa payments is coming soon.
        </p>
        {activeKinds(builder).length > 0 && (
          <p className="text-xs text-gray-500">
            Buyers pick: {activeKinds(builder).map((k) => kindName(builder, k)).join(', then ')}.
          </p>
        )}
      </div>
    </div>
  );
}
