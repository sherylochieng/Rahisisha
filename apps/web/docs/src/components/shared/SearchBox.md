**FILE: apps/web/src/components/shared/SearchBox.js** (Week 30 Day 5, Batch C1b)

## RELATED FILES
- [apps/web/src/components/shared/SearchBox.js](../../../../src/components/shared/SearchBox.js) (the code)
- [StockToolbar.md](../owner/StockToolbar.md) (uses it)

## WHY THIS FILE EXISTS
The Stock search must look and work like the Orders search: a box with a visible orange **Search** button, an x to clear, and it searches when you tap the button OR press Enter. Before, it searched only by itself after a pause, so it felt like nothing happened.

## WHY IMPORTANT / DANGER
Some people never press Enter; they look for a button. If the x only emptied the text but did not search again, the list would stay filtered while the box looked empty, so the x calls `onClear` and the toolbar also resets the address.

## WHAT IT SOLVES
Type shirt, tap Search, see 2 products; tap x, see all products again.

## SYSTEM DESIGN
A real `<form>`, controlled by the parent: submit calls `onSearch()`, the x calls `onClear()`. It never touches the address; [StockToolbar.md](../owner/StockToolbar.md) does.

## RULES
44 px high; navy border; an orange block on the right (magnifier and the word Search); x only when there is text; 100 characters at most (the API's limit). Copies the shape of `OrdersFilterBar`.

## LINE BY LINE
```js
<form role="search" onSubmit={(event) => { event.preventDefault(); onSearch(); }} ...>
```
A form makes Enter and the button the same event. `preventDefault` stops the browser reloading the page.
```js
<input value={value} onChange={(event) => onChange(event.target.value)} maxLength={100} .../>
```
The text belongs to the parent; every keystroke goes up. `rounded-l-xl border-r-0` joins it to the orange block.
```js
{value !== '' && (<button type="button" onClick={onClear} ...>&times;</button>)}
```
The clear button, only when there is something to clear, placed inside the box left of the orange block.
```js
<button type="submit" aria-label="Search" ...><svg .../> <span>Search</span></button>
```
The orange Search button, with a magnifier drawn as a small SVG so no icon font is needed.

## HOW TO USE
`<SearchBox value={text} onChange={setText} onSearch={() => go({ q: text.trim() })} onClear={clear} placeholder="Search" label="Search the stock" />`

## REUSE IN FUTURE PROJECTS
Customers, orders, bookings: same props. Copy the file, keep the form.

## WHEN SOMETHING GOES WRONG
Button does nothing: the parent's `onSearch` does not change the address. x does nothing: `onClear` was ignored. Button hidden on a phone: its text hides below the small breakpoint, the icon stays.

## IF YOU ONLY READ THIS PART
A form with an input, an x and an orange Search button.

---

## UPDATE (6 Dec, shared UI kit v1): moved to shared

This file moved from `components/owner/` to `components/shared/` (with `git mv`, so its history is kept) because other pages will use it. Its code did not change. The Stock page and `StockToolbar` import it from the new place.
