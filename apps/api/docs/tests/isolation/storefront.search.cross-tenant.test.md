**FILE: apps/api/tests/isolation/storefront.search.cross-tenant.test.js**

## RELATED FILES

- [apps/api/tests/isolation/storefront.search.cross-tenant.test.js](../../../src/services/storefrontList.service.js) the file itself
- [apps/api/src/services/storefrontList.service.js](../../../src/services/storefrontList.service.js) under test

## WHY THIS FILE EXISTS

Proves a search inside one shop never finds another shop's product.

## WHY IMPORTANT / DANGER

Treat a failure as URGENT: a cross-shop leak.

## SYSTEM DESIGN

Two real shops, public door, all three sorts.

## HOW TO USE (worked example)

```
npm test -- tests/isolation/storefront.search.cross-tenant.test.js
```

## REUSE IN FUTURE PROJECTS

Copy for any new public search.

## LINE BY LINE

3 checks.

## WHEN SOMETHING GOES WRONG

**How to use this when a test fails:** read the name as a sentence, find its row, see who is hurt.

| Test | Who is hurt | Urgency |
|---|---|---|
| 1 shop B cannot find shop A's product in any sort | one shop's stock shows in another | URGENT |
| 2 shop A finds its own product | search broken | high |
| 3 a price bookmark from one shop never shows rows of another | cross-shop leak | URGENT |

## IF YOU ONLY READ THIS PART

Check the shop lock (withTenant / RLS) and the storefront route.
