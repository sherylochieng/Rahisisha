**FILE: apps/api/tests/dashboard.overview.test.js**

RELATED FILES: [dashboard.overview.test.js](../../tests/dashboard.overview.test.js); code [dashboard.controller.js](../../src/controllers/dashboard.controller.js), [salesStats.service.js](../../src/services/salesStats.service.js); world [salesKit.md](helpers/salesKit.md)

## WHAT THE TESTS DO
Six tests, one per card of the Overview page, on `GET /v1/dashboard`. Run: `npm test -- dashboard.overview`.

## HOW TO USE THIS WHEN A TEST FAILS
| Test read as a sentence | Card affected | Fix first |
|---|---|---|
| sales today and yesterday | Sales today | `readSales('today')` |
| orders waiting are the paid, not yet packed ones | Orders waiting for you | `readOrdersWaiting` |
| customers: total, new this week, bought again | Customers | `readCustomers` |
| chats waiting for a reply | Messages | `readWaitingReplies` |
| the week bars and best sellers are there | Sales this week, Best sellers | `readOverview` |
| the old fields are still there, and the shop flag is a boolean | Wallet, Needs you, latest products | the added fields in `dashboard.controller.js` |

## IF YOU ONLY READ THIS PART
Each test is one card. The last one proves nothing old broke.
