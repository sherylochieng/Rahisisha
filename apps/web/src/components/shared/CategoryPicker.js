'use client';

/**
 * FILE: apps/web/src/components/shared/CategoryPicker.js   (Week 30 Day 5, Batch C1b)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/components/shared/CategoryPicker.md : guide.
 *  - apps/web/src/lib/categoryPicker.js : categoryOptions() and categoryLabel() hold the rules.
 *  - apps/web/src/components/owner/StockToolbar.js : uses it.
 *  - apps/web/src/components/owner/CategorySelect.js : the older picker used in the product form.
 *
 * (Same day: 44 px high and rounded-xl, the same height as the search box and the sort box, so the toolbar lines up.)
 *
 * WHY THIS FILE EXISTS: you asked for a category dropdown you can type in to find a category, showing how many products each has.
 * WHY IMPORTANT: with many categories a plain list is slow to scan.
 * DANGER: if Escape or an outside click did not close it, the list would cover the rows below.
 * WHAT IT SOLVES: type "sho" and see "Shoes (6)"; pick it; the list shows only shoes.
 * SYSTEM DESIGN: client component with its own open and typed text; the chosen slug goes up through onPick. Rules live in lib.
 * SYSTEM DESIGN PRINCIPLE: functional core in lib, thin shell here; controlled value.
 * RULES: first option is All categories; No category is last; Enter picks the first match; Escape or an outside click closes.
 * DECISIONS: a simple button plus list (not a native select) so typing filters.
 * TRADEOFFS: not a full ARIA combobox; keyboard users type, Enter, Escape.
 * HOW TO USE: <CategoryPicker categories={categories} value={category} onPick={(slug) => ...} />
 * REUSE IN FUTURE PROJECTS: any filter with many choices (suppliers, branches).
 * WHEN SOMETHING GOES WRONG: list empty -> categories prop is empty; shows "No match" text.
 */

import { useEffect, useRef, useState } from 'react';
import { categoryOptions, categoryLabel } from '../../lib/categoryPicker';

export default function CategoryPicker({ categories, value, onPick }) {
  // open: is the dropdown showing. text: what you typed to filter it.
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const box = useRef(null);

  // Close when you click anywhere outside. Real life: you open it, change your mind, tap the page.
  useEffect(() => {
    if (!open) return undefined;
    function outside(event) {
      if (box.current && !box.current.contains(event.target)) setOpen(false);
    }
    document.addEventListener('mousedown', outside);
    return () => document.removeEventListener('mousedown', outside);
  }, [open]);

  const options = categoryOptions(categories, text);

  // choose: tell the parent, then close and forget the typed text.
  function choose(slug) {
    onPick(slug);
    setOpen(false);
    setText('');
  }

  function onKeyDown(event) {
    if (event.key === 'Escape') setOpen(false);
    if (event.key === 'Enter' && options[0]) {
      event.preventDefault();
      choose(options[0].slug);
    }
  }

  // (6 Dec, phone fix) flex-1 + min-w-0 lets this picker share a phone line with the Sort box, half each; from sm up it is
  // the fixed 150px it always was (sm:w-[150px] sm:flex-none). The button inside fills the picker (w-full).
  return (
    <div ref={box} className="relative min-w-0 flex-1 sm:w-[150px] sm:flex-none">
      <button
        type="button"
        onClick={() => setOpen((was) => !was)}
        aria-expanded={open}
        aria-haspopup="listbox"
        className="flex h-11 w-full items-center justify-between gap-2 rounded-xl border border-gray-300 bg-white px-3 text-sm font-medium text-brand-navy hover:bg-gray-50"
      >
        <span className="truncate">{categoryLabel(categories, value)}</span>
        <span aria-hidden="true" className="text-xs">&#9662;</span>
      </button>

      {open && (
        <div className="absolute left-0 z-20 mt-1 w-64 rounded-xl border border-gray-200 bg-white p-2 shadow-lg">
          <input
            autoFocus
            value={text}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Type to find a category"
            aria-label="Find a category"
            className="mb-2 h-9 w-full rounded-lg border border-gray-300 px-3 text-sm text-brand-navy outline-none focus:border-brand-orange"
          />
          <ul role="listbox" className="max-h-60 overflow-y-auto">
            {options.map((o) => (
              <li key={o.slug || 'all'}>
                <button
                  type="button"
                  role="option"
                  aria-selected={o.slug === value}
                  onClick={() => choose(o.slug)}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm hover:bg-orange-50 ${
                    o.slug === value ? 'font-bold text-brand-orange-dark' : 'text-brand-navy'
                  }`}
                >
                  <span className="truncate">{o.name}</span>
                  {o.count !== null && <span className="ml-2 text-xs text-gray-500">{o.count}</span>}
                </button>
              </li>
            ))}
            {options.length === 0 && <li className="px-3 py-2 text-sm text-gray-500">No category matches.</li>}
          </ul>
        </div>
      )}
    </div>
  );
}
