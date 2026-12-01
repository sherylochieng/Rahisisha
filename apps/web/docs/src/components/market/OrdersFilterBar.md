# **OrdersFilterBar.js**

**FILE:** `apps/web/src/components/market/OrdersFilterBar.js`

## RELATED FILES

- [src/components/market/OrdersFilterBar.js](../../../../src/components/market/OrdersFilterBar.js) : the code itself
- [src/lib/orderFilters.js](../../../../src/lib/orderFilters.js) : the rules
- [src/components/market/MyOrdersView.js](../../../../src/components/market/MyOrdersView.js) : owns the chosen filter
- [tests/orderFilters.test.mjs](../../../../tests/orderFilters.test.mjs) : tests the rules

## IF YOU ONLY READ THIS PART

A row of filter buttons with counts. It holds no state: the page passes the active key and gets the tapped key back.

## THE HEADER, EXPLAINED

Everything below is the header comment of the file, in the same words, so this guide can be used alone.

FILE: apps/web/src/components/market/OrdersFilterBar.js   (Shopper orders: the filter buttons)


### RELATED FILES

  apps/web/docs/src/components/market/OrdersFilterBar.md  (its guide, line by line)
  apps/web/src/lib/orderFilters.js  (FILTERS and filterCounts: which buttons exist and what each holds)
  apps/web/src/components/market/MyOrdersView.js  (owns the chosen filter and passes it here)
  apps/web/tests/orderFilters.test.mjs  (tests the rules behind the buttons)


### WHY THIS FILE EXISTS

  The orders page has buttons: All, Payment pending, Details needed, Awaiting delivery, Delivered, each with a count. This
  draws that row of buttons. It holds no state: the page owns the choice.


### WHY IMPORTANT

  The buttons are the shopper's to-do list. "Details needed (1)" says exactly what to do next.


### DANGER

  1. The counts must come from filterCounts, never be typed here, or a button can promise orders that are not there.
  2. Colour must not be the only signal: the active button also sets aria-pressed for screen readers.


### WHAT IT SOLVES

  Wanjiru has many orders. One tap on "Delivered (3)" shows only those.


### SYSTEM DESIGN

  Architecture: controlled presentational component. Layer: component.
  Flow: MyOrdersView -> OrdersFilterBar (props: active, counts, onChange) -> tap -> onChange(key) -> page re-filters.
  In: active key, counts, onChange. Out: buttons. Must never filter rows itself.


### SYSTEM DESIGN PRINCIPLE

  Separation of concerns (rules in a lib, drawing here), controlled component, DRY (FILTERS is the one list).


### RULES

  1. Buttons follow the order of FILTERS.
  2. Active button is navy with white words; others are white with a hairline border.
  3. The row scrolls sideways on a narrow phone instead of wrapping.


### DECISIONS

  Buttons, not a dropdown: one tap, and the counts stay visible.


### WHERE USED

  MyOrdersView.js.


### TRADEOFFS

  Gain: quick triage. Cost: five buttons need horizontal scrolling on very small screens.


### HOW TO USE

  <OrdersFilterBar active={filter} counts={filterCounts(rows)} onChange={setFilter} />


### REUSE IN FUTURE PROJECTS

  1. Salon app: All / Unpaid / Upcoming / Done on a bookings page.
  2. School fee tracker: All / Unpaid / Part paid / Paid.
  Checklist: copy file + orderFilters.js + test, rename the keys and words.


### WHEN SOMETHING GOES WRONG

  - Symptom: count says 2 but the list is empty. Cause: counts and rows came from different row lists. Fix: pass the same rows to both.
  - Symptom: buttons wrap onto two lines. Cause: the scroll classes were removed. Fix: keep overflow-x-auto and whitespace-nowrap.


### EXPLAINED PIECE BY PIECE

  FILTERS.map: one button per filter. The count sits in a lighter number next to the words. Tapping calls onChange with the key.

## LINE BY LINE

Each block is a piece of the file, followed by what it does, why it is there and a real-life picture.

```js
import { FILTERS } from '../../lib/orderFilters';
```

In plain words: Part of the piece above: it continues the same job, line by line as written.

```js
export default function OrdersFilterBar({ active, counts, onChange }) {
  return (
    <div role="group" aria-label="Filter your orders" className="-mx-1 mb-3 flex gap-1.5 overflow-x-auto px-1 pb-1">
      {FILTERS.map((f) => {
        const on = f.key === active;
        return (
          <button
            key={f.key}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(f.key)}
            className={`shrink-0 whitespace-nowrap rounded-full border px-3 py-1 text-xs ${
              on ? 'border-brand-navy bg-brand-navy text-white' : 'border-slate-300 bg-white text-brand-navy hover:bg-slate-50'
            }`}
          >
            {f.label}
            <span className={`ml-1 font-semibold ${on ? 'text-white/80' : 'text-slate-500'}`}>{counts && counts[f.key] != null ? counts[f.key] : 0}</span>
          </button>
        );
      })}
    </div>
  );
}
```

In plain words: OrdersFilterBar({ active, counts, onChange }): see HOW TO USE above.

## WHEN SOMETHING GOES WRONG

- Symptom: count says 2 but the list is empty. Cause: counts and rows came from different lists. Fix: pass the same rows to both.
- Symptom: buttons wrap. Cause: scroll classes removed. Fix: keep overflow-x-auto and whitespace-nowrap.
