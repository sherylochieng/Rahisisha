# **OrdersFilterBar.js**

**FILE:** `apps/web/src/components/owner/orders/OrdersFilterBar.js`

## RELATED FILES

- [apps/web/src/components/owner/orders/OrdersFilterBar.js](../../../../../src/components/owner/orders/OrdersFilterBar.js) : the code itself
- [apps/web/src/lib/ownerOrdersView.js](../../../../../src/lib/ownerOrdersView.js) : OWNER_CHIPS, OWNER_FILTERS and filterCount: the chips, their words and their numbers
- [apps/web/src/components/owner/orders/OwnerOrdersScreen.js](../../../../../src/components/owner/orders/OwnerOrdersScreen.js) : the parent: owns the filter, search and sort state
- [apps/web/src/hooks/useDebouncedValue.js](../../../../../src/hooks/useDebouncedValue.js) : the parent waits briefly after the last key before asking the API

## WHY THIS FILE EXISTS

the search box, the status chips with their counts and the Newest/Oldest switch form one block that stays at the top of the list while the owner scrolls.

## WHY IMPORTANT

it is how the owner finds one order among hundreds. If the chips showed a count that disagreed with the list, she would stop trusting both.

## DANGER

- It is controlled: it keeps no state of its own, so the parent is the only source of truth.
- The search box must not submit a form (no page reload).
- The bar is sticky; keep its background solid so cards do not show through it.

## WHAT IT SOLVES

Real life: Amina types "wanj", taps Packed and picks Oldest first; the list follows each choice.

## SYSTEM DESIGN PRINCIPLE

controlled component, single source of truth, accessibility (labelled input, pressed chips).

## SYSTEM DESIGN

web component layer, presentational. Screen -> OrdersFilterBar({ search, onSearch, filter, onFilter, sort, onSort, overview }) -> inputs and buttons. No fetching.

## RULES

- Seven chips: All, New, Paid, Packed, Sent, Delivered, Cancelled.
- A count shows only when known.
- When the "Need fee message" card is active, a removable pill shows it (it has no chip).
- Sort is Newest first or Oldest first.

## HOW TO USE

<OrdersFilterBar search={text} onSearch={setText} filter={filter} onFilter={setFilter} sort={sort} onSort={setSort} overview={overview} />

## REUSE IN FUTURE PROJECTS

a salon booking app (search clients, chips by booking status), a school fee tracker (search pupils, chips by class). Copy the component, change the chip list in your lib file.

## WHEN SOMETHING GOES WRONG

a chip is missing -> OWNER_CHIPS in lib/ownerOrdersView.js. The bar scrolls away -> the sticky classes on the wrapper. Typing feels slow -> the parent must debounce; this component sends every key to onSearch on purpose.

## EXPLAINED PIECE BY PIECE (simple words, real life)

- PIECE 1  the search box with a clear button   type a name, phone or order number.
- PIECE 2  the chips                            one tap to see only New, Paid, Packed, and so on; each shows how many.
- PIECE 3  the card-filter pill                 shows "Need fee message" with a cross when that card is the active filter.
- PIECE 4  the sort switch                      Newest first or Oldest first.

## LINE BY LINE

Each block is the code, followed by what it does and why. Read it next to the file.

```js
'use client';
```

```js
import { OWNER_CHIPS, OWNER_FILTERS, filterCount } from '../../../lib/ownerOrdersView';
```

```js
export default function OrdersFilterBar({ search, onSearch, filter, onFilter, sort, onSort, overview }) {
  return (
    // Sticky and solid so the cards never show through it while scrolling.
    <div className="sticky top-0 z-10 -mx-1 bg-gray-50 px-1 pb-2 pt-1">
      {/* PIECE 1: the search box. type="search" gives a phone keyboard with a Search key; onSubmit is blocked so nothing reloads. */}
      <form role="search" onSubmit={(e) => e.preventDefault()} className="relative">
        <label htmlFor="orders-search" className="sr-only">Search orders by customer name, phone number or order number</label>
        <span className="absolute right-0 top-0 flex h-11 w-12 items-center justify-center rounded-r-xl bg-brand-orange text-white" aria-hidden="true"><i className="ti ti-search text-lg" /></span>
        <input
          id="orders-search"
          type="search"
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          placeholder="Name, phone or order no."
          autoComplete="off"
          maxLength={60}
          className="h-11 w-full rounded-xl border border-brand-navy bg-white pl-3 pr-20 text-base text-brand-navy outline-none placeholder:text-gray-500"
        />
        {search && (
          <button type="button" onClick={() => onSearch('')} aria-label="Clear search" className="absolute right-14 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-gray-500 hover:bg-gray-100">
            <i className="ti ti-x" aria-hidden="true" />
          </button>
        )}
      </form>
```
- Sticky and solid so the cards never show through it while scrolling.
- PIECE 1: the search box. type="search" gives a phone keyboard with a Search key; onSubmit is blocked so nothing reloads.

```js
      <div className="mt-2 flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Filter by status">
        {OWNER_CHIPS.map((key) => {
          const active = filter === key;
          const count = filterCount(key, overview);
          return (
            <button
              key={key}
              type="button"
              aria-pressed={active}
              onClick={() => onFilter(key)}
              className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium active:scale-95 ${
                active ? 'border-brand-orange bg-orange-100 text-orange-800' : 'border-gray-300 bg-white text-gray-700 hover:border-gray-400'
              }`}
            >
              {OWNER_FILTERS[key].label}
              {count !== null && <span className="ml-1 opacity-70">{count}</span>}
            </button>
          );
        })}
      </div>
```
**What it does, in plain words:** {/* PIECE 2: the chips. They scroll sideways on a narrow phone instead of wrapping into three rows. */}

```js
      {filter === 'needs_fee' && (
        <button type="button" onClick={() => onFilter('all')} className="mt-1 inline-flex items-center gap-1 rounded-full border border-brand-orange bg-orange-100 px-3 py-1 text-xs font-medium text-orange-800">
          {OWNER_FILTERS.needs_fee.label}
          <i className="ti ti-x" aria-hidden="true" />
          <span className="sr-only">Remove this filter</span>
        </button>
      )}
```
**What it does, in plain words:** {/* PIECE 3: the card filter has no chip, so show it as a pill that can be removed. */}

```js
      <div className="mt-1 flex gap-3 text-xs" role="group" aria-label="Sort orders">
        {[['newest', 'Newest first'], ['oldest', 'Oldest first']].map(([key, label]) => (
          <button
            key={key}
            type="button"
            aria-pressed={sort === key}
            onClick={() => onSort(key)}
            className={sort === key ? 'font-semibold text-brand-navy underline decoration-brand-orange underline-offset-4' : 'text-gray-500 hover:text-brand-orange'}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
```
**What it does, in plain words:** {/* PIECE 4: the sort switch. */}

## If you only read this part

- **What it is:** the search box, the status chips with their counts and the Newest/Oldest switch form one block that stays at the top of the list while the owner scrolls.
- **Real life:** Real life: Amina types "wanj", taps Packed and picks Oldest first; the list follows each choice.
- **Use it like this:** <OrdersFilterBar search={text} onSearch={setText} filter={filter} onFilter={setFilter} sort={sort} onSort={setSort} overview={overview} />
- **If it breaks:** a chip is missing -> OWNER_CHIPS in lib/ownerOrdersView.js. The bar scrolls away -> the sticky classes on the wrapper. Typing feels slow -> the parent must debounce; this component sends every key to onSearch on purpose.

---

*Written by AI at Sheryl's request, Week 30 Day 4 (owner Orders screen).*
