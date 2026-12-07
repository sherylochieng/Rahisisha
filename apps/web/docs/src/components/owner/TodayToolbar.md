# **apps/web/src/components/owner/TodayToolbar.js**: search, category and sort for the Today page

*(Week 31 Day 1)*

**RELATED FILES**
- [apps/web/src/components/owner/TodayToolbar.js](../../../../src/components/owner/TodayToolbar.js): the code this guide explains.
- [StockToolbar.md](StockToolbar.md): the toolbar this follows.
- [todayView.md](../../lib/todayView.md): `todayHref`, `todayToolbar`, `todaySortChoices`, `todayPlaceholder`.
- [today.page.md](../../app/today.page.md): the page that draws it.
- [todayLayout.test.md](../../../tests/todayLayout.test.md): tests 14 to 16 guard it.

## WHY THIS FILE EXISTS
Typing a search, picking a category and choosing a sort all change the address of the Today page. One client component does that for all three.

## WHY IMPORTANT
The address is the single source of truth. Refresh, Back and a link sent to a helper all keep the same view. The server page then re-asks the API, which searches every row, not only the 20 on screen.

## DANGER
- Not returning to page 1 on a change leaves you on page 3 of a list that now has one page.
- Using `router.push` would make Back step through every search.
- Fetching from here would split the truth in two. It only changes the address.

## WHAT IT SOLVES
"Find Mary's order" (type Mary, tap Search). "Show only the Dresses I must restock" (Stock tile, category Dresses). "Newest first".

## SYSTEM DESIGN
Layer: client component. Flow: `Controls -> [TodayToolbar] -> router.replace(todayHref(...)) -> server page -> serverGet -> API -> Postgres`. In: `params` (parsed address) and `categories`. Out: a new address. Never: fetch, or decide which controls exist (the lib does: `todayToolbar`). Search runs on tap or Enter, so 10,000 shops typing send no request per letter.

## SYSTEM DESIGN PRINCIPLE
URL as state; DRY (shared SearchBox, CategoryPicker, SortSelect and the lib's address builder); thin shell over a pure lib.

## RULES
Every change goes back to page 1. `replace`, not `push`. `scroll: false` keeps your place. The category menu only shows on Orders to pack, Low stock and Missing costs, and only when the API sent categories. The sort box shows only on a tile.

## LINE BY LINE
```js
const [text, setText] = useState(params.q);
```
What is in the box now, which may be ahead of the address while you type.
```js
const latest = useRef(params); latest.current = params;
```
Always the newest params, so a click never builds an address from an old sort or pill.
```js
const show = todayToolbar(params, categories);
```
The pure rule for which controls appear.
```js
function go(change) { router.replace(todayHref({ ...latest.current, ...change, page: 1 }), { scroll: false }); }
```
Merge the one change into the current options, force page 1, rewrite the address without jumping the scroll.
```js
useEffect(() => { setText(params.q); }, [params.q]);
```
If the address changes from outside (a tile tap, Back), the box shows that search word.
The JSX: a full-width search line on phones, then the category picker and sort select (each only when `show` says so).

## HOW TO USE
`<TodayToolbar params={params} categories={categories} />` where `params = parseTodayParams(await searchParams)`.

## REUSE IN FUTURE PROJECTS
- Salon app "Today's bookings": swap `todayHref` for `bookingsHref` and the sort choices.
- School fee tracker "Overdue": same, with a class instead of a category.
- Checklist: this file, the lib's address builder and choices, the three shared controls. First test: `node --test tests/todayLayout.test.mjs`.

## WHEN SOMETHING GOES WRONG
| Symptom | Cause | Where | Fix |
|---|---|---|---|
| Tapping Search changes nothing | address changed but page did not re-read | the page reads `searchParams`? | await it in the page |
| No category menu | API sent none (normal for Customers waiting) | todayToolbar | none |
| Stuck on page 3 after a search | `page: 1` removed from `go` | test 14 | restore it |

## IF YOU ONLY READ THIS PART
Controls change the address, the server page does the rest. Every change returns to page 1.

---

## UPDATE (Week 31 Day 1, All tile)
*Added.* The sort box now also shows on the All tile, because `todayToolbar` returns `showSort: true` everywhere. The component did not change.
