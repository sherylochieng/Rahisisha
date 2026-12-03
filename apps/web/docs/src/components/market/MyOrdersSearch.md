# **MyOrdersSearch.js**

**FILE:** `apps/web/src/components/market/MyOrdersSearch.js`

## RELATED FILES

- [apps/web/src/components/market/MyOrdersSearch.js](../../../../src/components/market/MyOrdersSearch.js) : the code itself
- [apps/web/src/lib/myOrderInfo.js](../../../../src/lib/myOrderInfo.js) : searchRows and showSearch: what the box searches and when it appears
- [apps/web/src/components/market/MyOrdersView.js](../../../../src/components/market/MyOrdersView.js) : owns the typed text and draws this box above the orders

## WHY THIS FILE EXISTS

a shopper with many orders needs to find one quickly by shop, item, order number or the M-Pesa code from her M-Pesa message.

## WHY IMPORTANT

without it she scrolls a long list and may pay or message about the wrong order.

## DANGER

- It filters only the orders already on this phone and never calls the network, so it needs no debounce.
- It is drawn only from 5 orders (showSearch); with fewer it would be clutter.
- The typed text can contain anything; searchRows treats it as plain text.

## WHAT IT SOLVES

Real life: Wanjiru has six orders. She types UL36I4MJ5P from her M-Pesa SMS and only that order stays on screen.

## SYSTEM DESIGN PRINCIPLE

lifting state up (the view owns the text and does the filtering), separation of concerns.

## SYSTEM DESIGN

web component layer, presentational: MyOrdersView -> MyOrdersSearch({ value, onChange }). No state of its own.

## RULES

- The label is hidden but present for screen readers.
- A clear button appears while there is text.
- The text is capped at 60 characters.

## HOW TO USE

<MyOrdersSearch value={text} onChange={setText} />

## REUSE IN FUTURE PROJECTS

any "my things" list kept on the phone (bookings, receipts): copy the box, change the placeholder.

## WHEN SOMETHING GOES WRONG

typing changes nothing -> MyOrdersView is not passing the typed text to searchRows. The box never shows -> fewer than 5 orders.

## EXPLAINED PIECE BY PIECE (simple words, real life)

- PIECE 1  the box      a navy outline with an orange search button, like the Explore pages.
- PIECE 2  the clear button  one tap empties the box.

## LINE BY LINE

Each block is the code, followed by what it does and why. Read it next to the file.

```js
'use client';
```

```js
export default function MyOrdersSearch({ value, onChange }) {
  return (
    <form role="search" onSubmit={(e) => e.preventDefault()} className="relative mb-3">
      <label htmlFor="my-orders-search" className="sr-only">Search your orders by shop, item, order number or M-Pesa code</label>
      {/* PIECE 1 */}
      <input
        id="my-orders-search"
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Search shop, item, order no. or M-Pesa code"
        autoComplete="off"
        maxLength={60}
        className="h-11 w-full rounded-xl border border-brand-navy bg-white pl-3 pr-20 text-base text-brand-navy outline-none placeholder:text-slate-500"
      />
      <span className="absolute right-0 top-0 flex h-11 w-12 items-center justify-center rounded-r-xl bg-brand-orange text-white" aria-hidden="true">
        <i className="ti ti-search text-lg" />
      </span>
      {/* PIECE 2 */}
      {value && (
        <button type="button" onClick={() => onChange('')} aria-label="Clear search" className="absolute right-14 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100">
          <i className="ti ti-x" aria-hidden="true" />
        </button>
      )}
    </form>
  );
}
```
- PIECE 1
- PIECE 2

## If you only read this part

- **What it is:** a shopper with many orders needs to find one quickly by shop, item, order number or the M-Pesa code from her M-Pesa message.
- **Real life:** Real life: Wanjiru has six orders. She types UL36I4MJ5P from her M-Pesa SMS and only that order stays on screen.
- **Use it like this:** <MyOrdersSearch value={text} onChange={setText} />
- **If it breaks:** typing changes nothing -> MyOrdersView is not passing the typed text to searchRows. The box never shows -> fewer than 5 orders.

---

*Written by AI at Sheryl's request, Week 30 Day 4 (owner Orders screen).*
