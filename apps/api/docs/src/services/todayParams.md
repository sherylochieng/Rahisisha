# **apps/api/src/services/todayParams.js**: the safe words behind Today's search, sort, pills, category and pages

*(Week 31 Day 1, Today page: search, sort, pills, category and pages, API part)*

**RELATED FILES**
- [apps/api/src/services/todayParams.js](../../../src/services/todayParams.js): the code this guide explains.
- [today.service.md](today.service.md): the service that turns these options into SQL.
- [today.controller.md](../controllers/today.controller.md): the controller that calls `parseTodayQuery(req.query)`.
- [todayParams.test.md](../../tests/todayParams.test.md): the test guide ([code](../../../tests/todayParams.test.js)).
- Web copy of the words: `apps/web/src/lib/todayView.js` (web test 33 compares both lists).

## WHY THIS FILE EXISTS
`GET /v1/today` now accepts `?filter=&q=&sort=&pill=&category=&page=`. Whatever is in an address bar is untrusted. This one pure file turns it into a small, safe set of options so the SQL only ever sees allowed words.

## WHY IMPORTANT
Sort words become part of an `ORDER BY`. If a visitor's own text reached that spot it would be an SQL injection. Here every sort and pill is picked from a fixed list, and the search word travels only as a bound query parameter.

## DANGER
Never place a raw query value inside SQL text. To add a new sort or pill: add the word to `SORTS` / `PILLS` here, then map it to SQL in `today.service.js`, then add it to the web lists. Forget the service map and the word silently does nothing; forget the web list and the website never offers it.

## WHAT IT SOLVES
`?filter=pack&sort=newest&pill=old&q=%25mary&page=2` becomes `{ filter:'pack', sort:'newest', pill:'old', q:'%mary', page:2, category:'' }`. A typo such as `sort=drop table` becomes the default sort. An old bookmark with a page number that no longer exists still opens.

## SYSTEM DESIGN
Layer: service helper (pure, no database, no clock). Flow: `Owner phone -> web page -> GET /v1/today?... -> controller -> [parseTodayQuery] -> options -> today.service SQL -> Postgres (RLS)`. In: `req.query` of any shape. Out: `{ filter, q, sort, pill, category, page }`. Never: throws, reads the clock, or touches the database. One shop or 10,000: it is a few string checks per request. Two requests at once cannot interfere: no shared state.

## SYSTEM DESIGN PRINCIPLE
Allow-list validation (only known words pass), lenient parsing (a bad word falls back instead of a 400), functional core, single source of truth (the lists are exported and reused by the service and tests).

## RULES
1. Unknown filter means `all`.
2. `q` is trimmed and cut to 60 characters.
3. `sort` and `pill` count only if they belong to the chosen kind, else the kind's default (first in its list) and `all`.
4. `category` counts only for orders to pack, low stock and missing costs (a chat has no product).
5. `page` counts only on a specific filter and must be a whole number from 1 to 1000; anything else is 1.
6. `filter=all` never pages: each kind shows its first 20.

## THE WORDS
| Kind | Sorts (first = default) | Pills |
|---|---|---|
| pack (orders to pack) | oldest, newest, name | all, today, old (2+ days), big (from KES 5,000) |
| reply (customers waiting) | oldest, newest, name | all, hour (over 1 hour), today, old (over 1 day) |
| low (stock) | emptiest, name | all, out, low (1 to 3 left), last (exactly 1) |
| cost (sales without cost) | units, name | all, many (3+ sold), week (last 7 days) |

## LINE BY LINE
```js
export const PAGE_SIZE = 20; export const MAX_Q = 60; export const MAX_PAGE = 1000;
```
Page size, longest search, highest page. Real life: nobody has 20,000 jobs; a page of 9999999 is a typo or an attack, so it becomes page 1.
```js
export const KINDS = ['pack','reply','low','cost']; export const FILTERS = ['all', ...KINDS];
```
The four kinds of job plus the "all" tile. The service loops over `KINDS`.
```js
export const SORTS = {...}; export const PILLS = {...}; export const CATEGORY_KINDS = ['pack','low','cost'];
```
The allow-lists. The FIRST sort is the default. Real life: low stock shows the emptiest first so the most urgent restock is on top.
```js
const first = (value) => (Array.isArray(value) ? value[0] : value);
const text = (value) => (typeof first(value) === 'string' ? first(value).trim() : '');
```
Express gives an array when a word repeats (`?q=a&q=b`), and an object for `?q[x]=1`. `first` takes the first; `text` accepts only strings and trims them, so an object becomes `''`.
```js
export function parseTodayQuery(query = {}) { ... }
```
Reads the filter, then the search word (cut to 60). For `all` it returns early with defaults. For a kind it checks sort and pill against that kind's lists, keeps the category only for `CATEGORY_KINDS`, and accepts the page only as a whole number 1 to 1000. It never throws, so the route cannot 500 on a bad address.
```js
export function likePattern(word) { return `%${String(word).replace(/[\\%_]/g, '\\$&')}%`; }
```
Wraps the search word for `ILIKE`. A typed `%`, `_` or `\` is escaped so it means the letter itself. Real life: searching "50%" finds "50% off sale dress", not everything.

## HOW TO USE
```js
import { parseTodayQuery, likePattern } from './todayParams.js';
const options = parseTodayQuery(req.query);        // always safe
const pattern = likePattern(options.q);            // pass as a bound parameter, never in SQL text
```

## REUSE IN FUTURE PROJECTS
- Salon booking app: kinds = bookings, clients; sorts = soonest, newest, name; pills = today, this week, no-shows. Copy the tables and `parseTodayQuery`, change the words, run the test.
- School fee tracker: kinds = overdue, partial, new; pills = over 30 days, over 60 days.
- Specific to Rahisisha: the kinds and words. General: the pattern and `likePattern`.
- Checklist: copy this file and its test, write the service that maps each word to SQL, mirror the words in the website, run `node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/todayParams.test.js`.

## WHEN SOMETHING GOES WRONG
| Symptom | Likely cause | Where to look | Fix |
|---|---|---|---|
| A sort has no effect | its word is missing from `SORTS` for that kind, or from the service's map | `SORTS`, then `today.service.js` | add the word in both |
| Page is always 1 | filter is `all`, or page is not a whole number | rule 5 | use a tile |
| Category ignored on chats | by design | rule 4 | none |
| Searching `_` matches everything | `likePattern` lost its escape | test 11 | restore the escape |

## IF YOU ONLY READ THIS PART
Untrusted address in, safe options out. Sorts and pills come from fixed lists, the search word is only ever a bound parameter, and nothing here throws.

---

## UPDATE (Week 31 Day 1, All tile): sort and pills on All
*Added, nothing above was removed. Rule 6 still holds: All never pages, and category and page are still ignored on All.*
- New lists `ALL_SORTS = ['kind','newest','oldest']` (first = default) and `ALL_PILLS = ['all','today','overdue','big']`.
- On `filter=all`, `sort` and `pill` are now kept when they are in those lists, otherwise `kind` and `all`. A kind's own word (such as `name` or `old`) falls back. The old result `sort: ''` on All is now `sort: 'kind'`.
| All pill | Orders to pack | Customers waiting | Low stock | Missing costs |
|---|---|---|---|---|
| today | paid today | wrote today | hidden | hidden |
| overdue | waiting 2+ days | over 1 day | sold out only | hidden |
| big | KES 5,000 and up | hidden | hidden | hidden |
Real life: stock and costs have no date or amount, so they cannot match "today" or "big".
**Goes wrong:** All sort ignored -> the word is not in `ALL_SORTS`; a pill hides everything -> the kind's mapping in `ALL_PILL_FOR_KIND` (today.service.js).
