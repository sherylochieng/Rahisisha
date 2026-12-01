**FILE: apps/api/tests/storefront.search.test.js**

## RELATED FILES

- [apps/api/tests/storefront.search.test.js](../../src/services/storefrontList.service.js) the file itself
- [apps/api/src/services/storefrontList.service.js](../../src/services/storefrontList.service.js) under test

## WHY THIS FILE EXISTS

Proves the shop page's search and sort on the real public route.

## WHY IMPORTANT / DANGER

A wrong order or leak hurts sales and trust. New shops come with sample products, so the ordering tests add `q` with this run's number to see only their own.

## SYSTEM DESIGN

Plain jest + supertest through the public door.

## HOW TO USE (worked example)

```
npm test -- tests/storefront.search.test.js
```

## REUSE IN FUTURE PROJECTS

Copy and change the table.

## LINE BY LINE

9 checks, in the order of the table above.

## WHEN SOMETHING GOES WRONG

**How to use this when a test fails:** read the name as a sentence, find its row, see who is hurt.

| Test | Who is hurt | Urgency |
|---|---|---|
| 1 q finds by name, ignoring capitals | shoppers cannot find items | high |
| 2 % and _ are plain letters | a search for 50% returns everything | medium |
| 3 no match gives empty list | page shows an error | medium |
| 4 price_asc and price_desc order | cheapest-first is wrong | high |
| 5 price paging neither repeats nor skips | products missing or doubled | high |
| 6 newest sort keeps its old bookmark | shared links break | medium |
| 7 bookmark refused for another sort | confusing results | low |
| 8 bad sort or search is 400 | server crash or SQL injection | high |
| 9 public card has About text, never numbers | phone numbers leak to strangers | high |

## IF YOU ONLY READ THIS PART

Open storefrontList.service.js or storefront.controller.js and fix the named behaviour.

## ADDED (public contacts)

Test 9 now saves with `showContacts: false` and proves the numbers stay out of the public card while the switch is off (the rule changed: with the switch on, numbers are public in `shop.contacts`, tested in storefront.featured.test.js).
