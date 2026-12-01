**FILE: apps/web/tests/myOrdersShop.test.mjs**

## RELATED FILES

- [apps/web/src/lib/myOrders.js](../../src/lib/myOrders.js) tested here

## WHY THIS FILE EXISTS

Pins the rules behind the shop's own orders page.

## WHY IMPORTANT / DANGER

A wrong filter shows another shop's order inside a shop.

## SYSTEM DESIGN

Plain `node --test`.

## HOW TO USE (worked example)

```js
cd apps/web ; npm test
```

## REUSE IN FUTURE PROJECTS

Copy and swap helpers.

## LINE BY LINE

4 checks of the three new functions in lib/myOrders.js.

## WHEN SOMETHING GOES WRONG

**How to use this when a test fails:** read the name as a sentence, find its row.

| Test | Who is hurt | Urgency |
|---|---|---|
| rowsForShop keeps only this shop's rows | shoppers see other shops' orders | high |
| rowsForShop copes with nothing | page crashes on first visit | high |
| defaultShopTab | shopper lands on the wrong tab | low |
| shopTabLabel | wrong count text | low |

## IF YOU ONLY READ THIS PART

Open lib/myOrders.js and fix the named function.
