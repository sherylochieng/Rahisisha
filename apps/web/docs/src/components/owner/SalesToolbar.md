# **apps/web/src/components/owner/SalesToolbar.js**: search, category and sort for the Sales table

*(Week 31 Day 1)*

**RELATED FILES**
- [apps/web/src/components/owner/SalesToolbar.js](../../../../src/components/owner/SalesToolbar.js): the code this guide explains.
- [TodayToolbar.md](TodayToolbar.md) and [StockToolbar.md](StockToolbar.md): the toolbars this follows.
- [salesProductsView.md](../../lib/salesProductsView.md): `salesPageHref` and the sort words. [sales.page.md](../../app/sales.page.md): the page that draws it.
- Test: [salesLayout.test.md](../../../tests/salesLayout.test.md) (tests 5 and 6).

## WHY THIS FILE EXISTS
Searching, sorting and picking a category all change the address of the Sales page; one client component does all three.

## WHY IMPORTANT
The address is the single source of truth, so refresh, Back and a shared link keep the same table, and the API searches and pages every product.

## DANGER
Not returning to page 1 leaves you on page 3 of a table that now has one page. Fetching from here would split the truth in two.

## WHAT IT SOLVES
"Which shoes made me the most profit this month?": pick the period tab, pick Shoes, choose Most profit.

## SYSTEM DESIGN
Layer: client component. Flow: `Controls -> [SalesToolbar] -> router.replace(salesPageHref(...)) -> server page -> serverGet -> API -> Postgres`. In: `params`, `categories`. Out: a new address. Never fetches. Search runs on tap or Enter, so 10,000 shops typing send no request per letter.

## SYSTEM DESIGN PRINCIPLE
URL as state; DRY (shared controls, the lib's address builder); thin shell over a pure lib.

## RULES
Every change goes back to page 1. `replace`, not `push`. `scroll: false`. The category menu shows only when the API sent categories (products sold in this period).

## LINE BY LINE
```js
const [text, setText] = useState(params.q);  const latest = useRef(params); latest.current = params;
```
What is in the box now, and always the newest options so a click never builds an address from an old period or sort.
```js
function go(change) { router.replace(salesPageHref({ ...latest.current, ...change, page: 1 }), { scroll: false }); }
```
Merge one change, force page 1, rewrite the address without jumping the scroll.
```js
useEffect(() => { setText(params.q); }, [params.q]);
```
If the address changes from outside (a period tab, Back), the box shows that word.
The JSX: a full-width search line on a phone, then the category picker (only with categories) and the sort select.

## HOW TO USE
`<SalesToolbar params={params} categories={categories} />` with `params = parseSalesPageParams(await searchParams)`.

## REUSE IN FUTURE PROJECTS
- Salon app "Services sold": swap `salesPageHref` and the sort choices. - School fee app: classes instead of categories.
- Checklist: this file, the lib's builder and choices, the three shared controls. First test: `node --test tests/salesLayout.test.mjs`.

## WHEN SOMETHING GOES WRONG
| Symptom | Cause | Where | Fix |
|---|---|---|---|
| Tapping Search does nothing | the page did not re-read the address | the page awaits `searchParams`? | await it |
| No category menu | no products sold in this period | API `categories` | none, normal |
| Stuck on page 3 after a search | `page: 1` removed from `go` | layout test 5 | restore it |

## IF YOU ONLY READ THIS PART
Controls change the address; the server page does the rest. Every change returns to page 1.
