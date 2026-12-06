**FILE: apps/web/src/components/shared/CategoryPicker.js** (Week 30 Day 5, Batch C1b)

## RELATED FILES
- [apps/web/src/components/shared/CategoryPicker.js](../../../../src/components/shared/CategoryPicker.js) (the code)
- [categoryPicker.md](../../lib/categoryPicker.md) (the rules)
- [StockToolbar.md](../owner/StockToolbar.md) (uses it)
- [categoryPicker.test.md](../../../tests/categoryPicker.test.md) (tests of the rules)

## WHY THIS FILE EXISTS
You asked for a category dropdown you can type in, showing how many products each category has.

## WHY IMPORTANT / DANGER
With many categories a plain list is slow. If Escape or an outside click did not close the list it would cover the rows.

## WHAT IT SOLVES
Type sho, see Shoes with its count, pick it, and the list shows only shoes.

## SYSTEM DESIGN
Client shell around pure rules: `categoryOptions` (what to list) and `categoryLabel` (what the closed button says). The chosen slug goes up with `onPick`.

## RULES
44 px high and 150 px wide, the same height as the search and sort boxes. All categories first; No category last; Enter picks the first match; Escape and outside click close; the picked option is bold orange.

## LINE BY LINE
```js
const [open, setOpen] = useState(false); const [text, setText] = useState('');
```
Is the list showing, and what you typed to filter it.
```js
useEffect(() => { ... document.addEventListener('mousedown', outside); return () => ...remove }, [open]);
```
Close on an outside click; removed again when closed so nothing leaks.
```js
const options = categoryOptions(categories, text);
```
The filtered list for what you typed.
```js
function choose(slug) { onPick(slug); setOpen(false); setText(''); }
```
Tell the parent, close, forget the typing.

## HOW TO USE
`<CategoryPicker categories={categories} value={category} onPick={(slug) => ...} />`

## REUSE IN FUTURE PROJECTS
A supplier filter or a branch filter: pass `[{ slug, name, count }]`.

## WHEN SOMETHING GOES WRONG
Only 'No category matches': the typed text matches nothing, or `categories` is empty (check the API answer).

## IF YOU ONLY READ THIS PART
A type-to-filter dropdown; the rules live in lib, tested.

---

## UPDATE (6 Dec, shared UI kit v1): moved to shared

This file moved from `components/owner/` to `components/shared/` (with `git mv`, so its history is kept) because other pages will use it. Its code did not change. The Stock page and `StockToolbar` import it from the new place.

## UPDATE (6 Dec, phone fix): phone width

The root is now `min-w-0 flex-1 sm:w-[150px] sm:flex-none` and the button is `w-full`: half a line on a phone, the same 150px from sm up. Reason: fixed 150px plus 170px do not fit side by side on a 360px phone.
