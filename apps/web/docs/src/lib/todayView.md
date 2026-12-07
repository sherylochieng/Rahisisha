# **apps/web/src/lib/todayView.js**: the words, tiles, rows and links of the Today page

*(Week 31 Day 1, the "Needs you today" page, web part)*

**RELATED FILES**
- [apps/web/src/lib/todayView.js](../../../src/lib/todayView.js): the code this guide explains.
- [apps/web/tests/todayView.test.mjs](../../../tests/todayView.test.mjs) and its guide [todayView.test.md](../../tests/todayView.test.md): the 18 checks.
- [apps/web/src/app/(authed)/today/page.js](../../../src/app/%28authed%29/today/page.js) (guide [today.page.md](../app/today.page.md)): the page that uses it.
- [TodayRow.js](../../../src/components/owner/TodayRow.js) and [NavBadge.js](../../../src/components/owner/NavBadge.js): draw what it builds.
- [apps/api/src/services/today.service.js](../../../../api/src/services/today.service.js) (guide [today.service.md](../../../../api/docs/src/services/today.service.md)): the API answer it turns into words.
- [salesView.js](../../../src/lib/salesView.js) (`kes`, `bestSellerHref`) and [stockView.js](../../../src/lib/stockView.js) (`stockHref`): reused, not rewritten.

## WHY THIS FILE EXISTS
The API sends facts (ids, numbers, names). Every word, colour and link on the Today page is a rule, so it lives here (pure, tested) and the page stays a thin shell.

## WHY IMPORTANT
The words tell the owner what to do and the links take her to the right place. A wrong link opens the wrong order; a wrong sidebar badge makes her ignore the menu.

## DANGER
1. Never read the clock or fetch here. 2. Row links go to pages that exist: `/orders/<id>`, `/inbox`, `/stock?q=`, `/products?q=`. If a page is renamed, change the link here and in test 4, 6, 7 or 8. 3. Never show a phone number: the API does not send one.

## WHAT IT SOLVES
"Mary, KES 3,200 · 2 items, [Open]" opens her order. "Floral dress, 2 left, [Restock]" opens Stock searched for that dress.

## SYSTEM DESIGN
Layer: lib (pure). `GET /v1/today -> page.js -> todayView -> tiles and rows -> StatTile / TodayRow`. In: the API answer and the address filter. Out: plain objects. Never: React, fetch, clock. One shop or 10,000: no cost.

## SYSTEM DESIGN PRINCIPLE
Functional core, thin shell. Single source of truth for words and links. DRY: `kes`, `stockHref` and `bestSellerHref` are reused.

## RULES
1. Filters: all, pack, reply, low, cost; anything else (or a repeated `?filter=`) becomes all. 2. Tile values are the exact API counts; rows are the capped list. 3. Zero shows no badge and no Overview line. 4. 100 or more reads "99+". 5. Rows keep the API order (pack, reply, low, cost); this file never re-sorts. 6. An unknown kind from a newer API is skipped.

## DECISIONS
Reply rows all open `/inbox` (no page per chat yet). Cost rows open Products searched for the name, like Best sellers, because sales are saved by name only.

## WHERE USED / TRADEOFFS
Today page, layout (badge), Overview (line). Wording lives in one file, which makes a later Swahili version cheap.

## HOW TO USE
```js
const filter = parseFilter((await searchParams).filter);
const tiles = todayTiles(today.counts, filter);  // [{ key, label, value, active, href }]
const rows  = todayRows(today.items, filter);    // [{ key, kind, tag, title, detail, button, href }]
```

## REUSE IN FUTURE PROJECTS
1. **Salon app:** change the five labels and the builders (booking to confirm links to `/bookings/<id>`). 2. **School fee tracker:** "Overdue fee" rows linking to `/fees/<id>`. Rahisisha-specific: the words and links. General: the tiles-and-rows shape. Checklist: this file, its test, the page, `TodayRow.js`, the API service.

## LINE BY LINE
```js
export const FILTERS = ['all','pack','reply','low','cost'];  export const LABELS = {...};
```
The tiles in order and what each says. Real life: "Orders to pack" tells her the job.
```js
export function parseFilter(value) { const first = Array.isArray(value) ? value[0] : value; return FILTERS.includes(first) ? first : 'all'; }
```
Next.js gives an array when the address repeats a word (`?filter=a&filter=b`); take the first. Unknown words mean all, so a typo never breaks the page.
```js
export function todayHref(filter) { return filter === 'all' ? '/today' : `/today?filter=${filter}`; }
```
The address a tile opens; all is the clean `/today`.
```js
export function todayTiles(counts, filter) { return FILTERS.map(key => ({ key, label, value: Number(c[key]) || 0, active: key === filter, href })); }
```
Five tiles with the exact counts (a missing count is 0) and the chosen one lit.
```js
const BUILDERS = { pack: (i) => ({ tag, title, detail, button, href }), reply: ..., low: ..., cost: ... };
```
One builder per kind. pack: amber "Pack", name, `kes(totalCents) · n item(s)`, button Open, `/orders/<id>`. reply: blue "Reply", the message in quotes, `/inbox`. low: red "Sold out" (Nothing left) or amber "Low" (n left), button Restock, `stockHref({ q: name })`. cost: indigo "Cost", "n sold, profit unknown", button Add cost, `bestSellerHref(name)`.
```js
export function todayRows(items, filter) { for (const item of items ?? []) { const build = BUILDERS[item.kind]; if (!build) continue; if (filter !== 'all' && item.kind !== filter) continue; rows.push({ key: `${item.kind}-${item.id ?? item.name}`, kind, ...build(item) }); } }
```
Skips unknown kinds, keeps only the chosen kind, and makes a steady React key (cost rows have no id, so the name is used).
```js
todaySubtitle, todayEmpty, shownNote, needYouLine, navBadge
```
Small word helpers: the line under the title; the calm "You are all caught up" or a specific empty message; "Showing the first 20 of 50." when the API capped the list; the Overview's blue line text; the sidebar badge (null for zero, "99+" from 100).

## WHEN SOMETHING GOES WRONG
| Symptom | Likely cause | Where to look | Fix |
|---|---|---|---|
| A tile does nothing | a filter not in `FILTERS` | tests 1, 2 | add it to `FILTERS` and `LABELS` |
| Wrong page opens | a link builder | tests 4, 6, 7, 8 | fix the builder |
| Grey tag | tone not in `TONES` | test 17 | use a real tone |
| Count 9 on the menu but 7 rows | the API cap or a rule drift | API happy-path test 5 | see the API guide |

## IF YOU ONLY READ THIS PART
Pure rules: five tiles with exact counts, one row builder per kind with its tag, words and link, plus the Overview line and the sidebar badge. Run `node --test tests/todayView.test.mjs`.

---

## UPDATE (Week 31 Day 1): address words, pills, sort and toolbar rules
*Added, nothing removed.*
- `parseTodayParams(raw)`: the address words become safe options (same rules as the API's `todayParams.js`; web test 33 keeps the lists in step). Numbers count as text so `page: 2` from our own code works.
- `todayHref(filterOrOptions)`: a word opens a tile; an options object keeps search, sort, pill, category and page. Defaults are left out so links stay short. `todayApiPath(params)` is the API address.
- `todayTiles(counts, filter, q)`: tiles keep your search word but start each tile fresh.
- `SORT_CHOICES`, `PILL_CHOICES`, `todaySortChoices`, `todayPills` (links back to page 1), `todayToolbar` (which controls show), `todayPlaceholder`, `hasNarrowing`, `allCappedNote`, and `todayEmpty(filter, counts, narrowed)` which says "No matches" when filters hide real jobs.
- **Goes wrong:** a pill shows nothing -> its word differs from the API list (test 33); search lost when changing tile -> `todayTiles` was called without `q`.

---

## UPDATE (Week 31 Day 1, All tile)
*Added, nothing removed.* `SORT_CHOICES.all` (By kind, Newest first, Waiting longest) and `PILL_CHOICES.all` (All, New today, Overdue, Big orders). `parseTodayParams` keeps those words on All (default `kind` / `all`). `todayToolbar` now shows sort and pills on every tile. `todayHref` leaves the default sort `kind` out. Web test 33 keeps these lists equal to the API's `ALL_SORTS` and `ALL_PILLS`.

## UPDATE (Week 31 Day 2, Add costs)
The Missing costs row now opens `/costs` (the Add costs quick list, see [costsView.md](costsView.md)) instead of Products searched by name, because costs are now typed for many products at once and can also fill past sales. The import of `bestSellerHref` was dropped because nothing here uses it any more. If a cost row opens Products, check the `cost` entry of the row builders.
