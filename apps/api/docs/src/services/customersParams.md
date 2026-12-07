**FILE: apps/api/src/services/customersParams.js** (Week 31 Day 2, Customers page)

RELATED FILES
- [customersParams.js](../../../src/services/customersParams.js) : the code.
- [customers.service.md](customers.service.md) : receives the safe options.
- [customers.controller.md](../controllers/customers.controller.md) : calls it.
- [customersParams.test.md](../../tests/customersParams.test.md) : the checks.
- Web twin: apps/web/src/lib/customersView.js.

## WHY THIS FILE EXISTS
The Customers page sends a filter, a search word, a sort word and a page. They are checked once here, and the two rules "new" and "gone quiet" are named once so the API and the web use the same numbers.

## WHY IMPORTANT
The sort word chooses ORDER BY text and the day limits go into SQL, so they must come only from fixed lists and constants.

## DANGER
Add a word here without handling it in the service and it silently falls back. Change a day limit here and the web twin must change with it (a web test fails if they differ).

## WHAT IT SOLVES
`?filter=quiet&sort=recent` gives `{ filter:'quiet', sort:'recent', ... }`; `?sort=zzz` becomes `spent`.

## SYSTEM DESIGN
Layer: lib/params (pure functional core). `Customers page -> GET /v1/customers -> controller -> [parse] -> service -> Postgres`. In: req.query. Out: `{ filter, q, sort, page }`. Never reads the database or throws.

## SYSTEM DESIGN PRINCIPLE
Validate at the edge; allow-lists; single source of truth for the words and day limits; functional core.

## RULES
1. filter: all, new, repeat or quiet, else all. 2. sort: spent, orders, recent or name, else spent. 3. q trimmed and cut to 60. 4. page 1 to 1000, else 1. 5. The first of a repeated word wins. 6. NEW = first paid order fewer than 30 days ago. GONE QUIET = last paid order 60 or more days ago.

## DECISIONS / TRADEOFFS
Bad words fall back instead of a 400 (a typo is silently ignored). The day limits are constants so a shop setting can replace them later.

## HOW TO USE (worked example)
```js
parseCustomersQuery({ filter: 'quiet', page: '2' }); // { filter:'quiet', q:'', sort:'spent', page:2 }
isCustomerId('not-a-uuid'); // false, so the controller answers 404
```

## REUSE IN FUTURE PROJECTS
1. Salon app: clients who have not booked in 60 days. 2. Farm marketplace: buyers who stopped ordering. Checklist: copy this file, its controller and test; change the words and the day limits.

## LINE BY LINE
`CUSTOMERS_PAGE_SIZE = 20`, `MAX_Q = 60`, `MAX_PAGE = 1000` the limits. `CUSTOMER_NEW_DAYS = 30` and `CUSTOMER_QUIET_DAYS = 60` the two rules. `CUSTOMER_FILTERS` and `CUSTOMER_SORTS` the allow-lists (first = default). `first`/`text` take the first of a repeated word and trim. `parseCustomersQuery` returns the four safe values. `isCustomerId` is a strict uuid pattern so a bad id is a 404, never a database error.

## WHEN SOMETHING GOES WRONG
A sort does nothing: the word is here but not in ORDER_BY in the service.

## IF YOU ONLY READ THIS PART
Four safe words, plus the two day limits (30 and 60).
