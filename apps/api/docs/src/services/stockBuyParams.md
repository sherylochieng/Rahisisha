**FILE: apps/api/src/services/stockBuyParams.js** (Week 31 Day 2, Stock report tab C "What to buy")

RELATED FILES
- [stockBuyParams.js](../../../src/services/stockBuyParams.js) : the code.
- [stockBuy.service.md](stockBuy.service.md) : receives the safe options.
- [stockBuy.controller.md](../controllers/stockBuy.controller.md) : calls it.
- [stockBuyParams.test.md](../../tests/stockBuyParams.test.md) : the checks.
- Web twin: apps/web/src/lib/stockBuyView.js.

## WHY THIS FILE EXISTS
The What to buy tab can narrow the list to sold out or running low sizes. That one word is checked here, once.

## WHY IMPORTANT
It is the only input of the report, so it must never reach the database unchecked.

## DANGER
Add a filter word here without handling it in the service and the list silently shows everything.

## WHAT IT SOLVES
`?filter=out` gives `{ filter: 'out' }`; `?filter=zzz` gives `{ filter: 'all' }`.

## SYSTEM DESIGN
Layer: lib/params (pure functional core). `tab -> GET /v1/reports/stock/buy -> controller -> [parse] -> service -> Postgres`. In: req.query. Out: `{ filter }`. Never reads the database or throws.

## SYSTEM DESIGN PRINCIPLE
Validate at the edge; allow-list; functional core; single source of truth for the words.

## RULES
1. filter is all, out or low, else all. 2. The first of a repeated word wins.

## DECISIONS / TRADEOFFS
A bad word falls back instead of returning 400, like the other reports. A typo is silently ignored.

## HOW TO USE (worked example)
```js
parseStockBuyQuery({ filter: ['low', 'out'] }); // { filter: 'low' }
```

## REUSE IN FUTURE PROJECTS
1. Salon app "supplies to reorder". 2. Farm marketplace "seed to restock". Checklist: copy this file, its controller and test; change the words.

## LINE BY LINE
`STOCK_BUY_FILTERS = ['all','out','low']` the allowed words, first is the default. `first` takes the first of a repeated word; `text` trims and returns '' for non-text. `parseStockBuyQuery` returns `{ filter }` and never throws.

## WHEN SOMETHING GOES WRONG
A filter does nothing: the word is missing from STOCK_BUY_FILTERS or from the service.

## IF YOU ONLY READ THIS PART
One safe word: all, out or low.
