# **apps/web/src/app/(authed)/today/page.js**: the "Needs you today" page (and its loading.js)

*(Week 31 Day 1, the "Needs you today" page, web part; mockup Option B)*

**RELATED FILES**
- [apps/web/src/app/(authed)/today/page.js](../../../src/app/%28authed%29/today/page.js) and [loading.js](../../../src/app/%28authed%29/today/loading.js): the code this guide explains.
- [todayView.md](../lib/todayView.md): every word, tile, row and link. [TodayRow.md](../components/owner/TodayRow.md): one row. [NavBadge.md](../components/owner/NavBadge.md): the menu count.
- Shared kit: [PageHeader](../components/shared/PageHeader.md), [StatTile](../components/shared/StatTile.md), [SectionCard](../components/shared/SectionCard.md), [ColumnHeaderBar](../components/shared/ColumnHeaderBar.md), [EmptyState](../components/shared/EmptyState.md).
- API: [today.service.md](../../../../api/docs/src/services/today.service.md), [today.routes.md](../../../../api/docs/src/routes/today.routes.md).
- Tests: [todayLayout.test.md](../../tests/todayLayout.test.md), [todayView.test.md](../../tests/todayView.test.md).

## WHY THIS FILE EXISTS
The owner's morning to-do list on one page: orders to pack, customers waiting for a reply, products running out, and sales with no cost price. Five tiles filter it (like Stock); every row opens the page where the job is done.

## WHY IMPORTANT
It is the first place she looks each day. It must be right and it must be loud if the API fails.

## DANGER
Server Component: no `'use client'`. It never touches the database; it asks the API, which returns only this shop's rows. It does NOT catch a failed request on purpose: a calm empty page would hide real work. (The menu badge and the Overview line DO catch, because they are only conveniences.)

## WHAT IT SOLVES
"What do I need to do today?" in one glance.

## SYSTEM DESIGN
Layer: page (server). `Owner phone -> [today/page.js] -> serverGet('/today') -> API -> Postgres (RLS)`. In: `?filter=`. Out: HTML. The address is the state, so refresh and share work. One request per visit; the API caps each list at 20.

## SYSTEM DESIGN PRINCIPLE
Thin shell over a pure lib; URL as state; DRY shared kit.

## RULES
Unknown filters mean all. Tiles show exact counts. Rows are capped by the API and the page says "Showing the first N of M" on a filtered list. A note explains that adding a cost price helps FUTURE sales, not ones already made.

## DECISIONS
Option B (tiles that filter) was chosen from mockups. Five tiles, because the cost jobs also needed a place. Tapping a row opens the right page, not an in-place action (a later step).

## WHERE USED / TRADEOFFS
Sidebar "Today", the phone menu, and the Overview's blue line. Counts are fixed at page load.

## HOW TO USE
Open `/today` or `/today?filter=pack|reply|low|cost`.

## REUSE IN FUTURE PROJECTS
Any "needs you" page: swap the API path and the lib. Checklist: page, `loading.js`, lib, row component, API route.

## LINE BY LINE
```js
const filter = parseFilter((await searchParams).filter);
```
`searchParams` is a Promise in this Next.js version, so await it; an unknown word becomes `all`.
```js
const today = await serverGet(TODAY_API_PATH);
const counts = today?.counts ?? {...zeros};
```
One call; zeros are only a safety default for an odd answer, not a hiding place (a failed request throws).
```js
const tiles = todayTiles(counts, filter); const rows = todayRows(today?.items, filter); const note = shownNote(filter, counts, rows.length);
```
All words come from the lib.
```jsx
<PageHeader title="Needs you today" subtitle={todaySubtitle(counts)} />
<section className="grid grid-cols-2 gap-3 lg:grid-cols-5"> ...StatTile active href... </section>
<SectionCard title={filter === 'all' ? 'Everything waiting' : LABELS[filter]}> ... </SectionCard>
```
Title, five tiles (2 per row on a phone, 5 on a computer), then the list in the shared box: the grey bar "WHAT ... ACTION" and one `TodayRow` per row, or the calm `EmptyState`.
`loading.js` shows grey shapes (title, five tiles, a list box) while the API answers, so there is never a blank screen.

## WHEN SOMETHING GOES WRONG
Error page: the API call failed; check the API log. A tile shows 0 but rows exist (or the reverse): the API counts and items disagree (API happy-path test 5). A tile does nothing: see `todayView.md`.

## IF YOU ONLY READ THIS PART
`/today`: five filter tiles with exact counts and a list of jobs, each row opening the right page. Loud on failure.

---

## UPDATE (Week 31 Day 1): search, sort, pills, category and pages
*Added, nothing removed.* The page reads `parseTodayParams(await searchParams)`, asks `serverGet(todayApiPath(params))`, and draws [TodayToolbar](../components/owner/TodayToolbar.md), `FilterPills` (links) and the shared `Pagination` (word "jobs") for a tile. The tiles still show exact counts. On All, a small note says each kind shows its first 20. Empty list with filters on says "No matches". The badge and Overview line are unchanged. **Goes wrong:** page numbers missing -> `list.total` is 0 or the filter is All.

---

## UPDATE (Week 31 Day 1, All tile)
*Added.* The toolbar and pills now also show on the All tile (sort: By kind, Newest first, Waiting longest; pills: All, New today, Overdue, Big orders). Page numbers still show only on a specific tile.

## UPDATE (Week 31 Day 2, Add costs)
The grey footnote under the Missing costs rows no longer says costs only help future sales. It now says profit shows for next sales and, if you choose, past ones too, and it carries an orange "Add costs" link to `/costs` (see [costs.page.md](costs.page.md)). The page imports `Link` for it. Test 12 in todayLayout.test.mjs guards both the words and the link.
