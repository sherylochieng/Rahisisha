'use client';

/**
 * FILE: apps/web/src/components/owner/AddCostsForm.js   (Week 31 Day 2, "Add costs" quick list: the form)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/components/owner/AddCostsForm.md : the guide for this file.
 *  - apps/web/src/hooks/useAddCosts.js : all the state and the save.
 *  - apps/web/src/lib/costsView.js : costRows (the rows), BACKFILL_LABEL and BACKFILL_EXPLAIN (the switch words).
 *  - apps/web/src/components/shared/ToggleSwitch.js : the on/off switch.
 *  - apps/web/src/components/shared/formParts.js : inputClass, FieldError (same boxes as every form).
 *  - apps/web/src/components/owner/buttonStyles.js : BTN.primary for Save costs.
 *  - apps/web/src/app/(authed)/costs/page.js : the server page that draws it with the API rows.
 *  - apps/web/tests/costsLayout.test.mjs : layout rules.
 *
 * WHY THIS FILE EXISTS: the cost boxes, the switch and the Save button. It only draws; useAddCosts holds the state.
 * WHY IMPORTANT: it is the screen where profit gets fixed. It must show, before saving, exactly how many past sales will change.
 * DANGER: a row must not be a link (typing in a link is awkward on a phone). The switch needs its label connected (labelId) or a screen
 *      reader cannot name it. Do not add a second Save button: two buttons mean two ways to save twice.
 * WHAT IT SOLVES: Floral dress: type 1200, see "24 past sales will get a cost", tap Save costs.
 *
 * SYSTEM DESIGN: layer = component (client). Flow: costs page (server) -> [AddCostsForm] -> useAddCosts -> api.saveCosts. In: rows from costRows.
 *      Out: the form. Never: fetch directly or decide a rule. Scale: at most 20 rows. A phone: one column, boxes 128px wide.
 * SYSTEM DESIGN PRINCIPLE: thin component over a hook and a pure lib; DRY (shared box, switch, button styles); accessibility (labels, role status).
 * RULES: 1) switch default ON. 2) Save is disabled until something valid is typed. 3) errors sit under the box that has them.
 * HOW TO USE: <AddCostsForm rows={costRows(items)} />   (the page does this)
 * REUSE IN FUTURE PROJECTS: any "type a value per row, then save all" list (salon supply costs, school fees): swap the sentences and the hook.
 * WHEN SOMETHING GOES WRONG: Save never turns orange -> nothing typed or a red message is showing. Rows reappear after saving -> the order lines'
 *      name differs from the product name.
 *
 * EXPLAINED PIECE BY PIECE: one list item per product (name, detail, box), the switch card, the sentences, the Save row, the result box.
 */

import { useRouter } from 'next/navigation';
import Link from 'next/link';
import ToggleSwitch from '../shared/ToggleSwitch';
import { inputClass, FieldError } from '../shared/formParts';
import { BTN } from './buttonStyles';
import { useAddCosts } from '../../hooks/useAddCosts';
import { BACKFILL_LABEL, BACKFILL_EXPLAIN } from '../../lib/costsView';

export default function AddCostsForm({ rows }) {
  const router = useRouter();
  // onSaved: reload the server page so filled products leave the list.
  const c = useAddCosts({ rows, onSaved: () => router.refresh() });

  return (
    <div className="space-y-4">
      {/* THE LIST: one row per product. Name and detail on the left, the cost box on the right. */}
      <ul className="divide-y divide-gray-100">
        {rows.map((row, i) => {
          const id = `cost-${i}`;
          const err = c.errors[row.name] ?? '';
          return (
            <li key={row.name} className="flex flex-wrap items-start justify-between gap-3 py-3">
              <div className="min-w-0 flex-1">
                <label htmlFor={id} className="block truncate text-sm font-semibold text-brand-navy">{row.name}</label>
                <p className="mt-0.5 text-xs text-gray-500">{row.detail}</p>
              </div>
              <div className="w-32 shrink-0">
                <input
                  id={id}
                  type="text"
                  inputMode="decimal"
                  value={c.drafts[row.name] ?? ''}
                  onChange={(e) => c.setCost(row.name, e.target.value)}
                  placeholder="Cost, KES"
                  aria-invalid={err ? 'true' : 'false'}
                  aria-describedby={err ? `${id}-error` : undefined}
                  className={inputClass(err)}
                />
                <FieldError id={`${id}-error`} message={err} />
              </div>
            </li>
          );
        })}
      </ul>

      {/* THE SWITCH: past sales too? Default ON. The explanation sits right under it. */}
      <div className="rounded-xl border border-gray-200 bg-gray-50 p-3">
        <div className="flex items-center justify-between gap-3">
          <span id="backfill-label" className="text-sm font-semibold text-brand-navy">{BACKFILL_LABEL}</span>
          <ToggleSwitch on={c.backfill} labelId="backfill-label" onToggle={() => c.setBackfill((v) => !v)} />
        </div>
        <p className="mt-1 text-xs text-gray-600">{BACKFILL_EXPLAIN}</p>
        {c.lines.length > 0 && (
          <ul className="mt-2 space-y-0.5 text-xs font-medium text-brand-navy" aria-live="polite">
            {c.lines.map((line) => <li key={line}>{line}</li>)}
          </ul>
        )}
      </div>

      {/* SAVE ROW and the answer. Disabled until something valid is typed. */}
      {c.error && <p role="alert" className="text-sm text-red-600">{c.error}</p>}
      <button type="button" onClick={c.save} disabled={!c.canSave} className={c.canSave ? BTN.primary : BTN.off}>
        {c.phase === 'saving' ? 'Saving...' : 'Save costs'}
      </button>

      {c.summary && (
        <div role="status" className="rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-800">
          <p className="font-semibold">{c.summary.headline}</p>
          {c.summary.notes.map((n) => (
            <p key={n.text} className="mt-1 text-xs">
              {n.text}{' '}
              <Link href={n.href} className="font-semibold text-brand-orange hover:underline">{n.linkText}</Link>
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
