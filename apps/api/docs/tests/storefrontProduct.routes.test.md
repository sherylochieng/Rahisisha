# storefrontProduct.routes.test.js: the public product answer, end to end

**FILE:** `apps/api/tests/storefrontProduct.routes.test.js`   **Added in:** Week 30 Day 3, Feature 3b
**Tests:** 13 (run with `npm test -- storefrontProduct.routes`)

## 1. WHY THIS FILE EXISTS
To prove `GET /v1/storefront/:slug/products/:productId` works against the real database: the right product, only public fields, photos in the owner's order, sizes as words, and a plain 404 for everything that should not be seen.

## 2. WHY IMPORTANT
This is a door open to strangers. Each "no" is tested as hard as each "yes".

## 3. DANGER (what breaks without it)
A draft, deleted or badly addressed product could show up, or a stock number could leak, and nothing would warn you.

## 4. WHAT IT SOLVES
| # | What it proves |
|---|---|
| 1 | An active product is public: 200 with the shop card and product |
| 2 | Photos come out in the owner's order, front first |
| 3 | After "make cover" the new first photo leads |
| 4 | Sizes are words; `left` only for the low size |
| 5 | No raw stock number anywhere (a stock of 20 never appears) |
| 6 | Only public product fields |
| 7 | A product with no photos and no sizes is fine |
| 8 | Draft: 404 |
| 9 | Archived: 404 |
| 10 | Deleted: 404 |
| 11 | A made-up id is a 404, not a crash |
| 12 | An unknown shop address is a 404 |
| 13 | The shop card never carries a phone number |

## 5. SYSTEM DESIGN PRINCIPLE
Test through the same door a stranger uses (no cookie). Cookies are used only to set the shop up.

## 6. RULES
Fake `CLOUDINARY_*` values so the photo save accepts the test addresses (restored after). Close the database pool at the end.

## 7. PRACTICAL EXAMPLE
A shop makes an active "Ankara dress" with 2 photos and sizes M (2 left), L (20) and S (0). A stranger asks for it and sees the photos in order, the size words, and no stock number.

## 8. DECISIONS
One shop and a handful of products built once in `beforeAll`, so the tests stay fast.

## 9. WHERE USED
`npm test` and CI. The cross-shop checks are in `isolation/storefrontProduct.cross-tenant.test.js`.

## 10. TRADEOFFS
+ Real database and real guards. - A little slower than the service test.

## 11. HOW TO USE
`cd apps/api ; npm test -- storefrontProduct.routes`


## 12. PIECE BY PIECE (read the code with real life beside it)

The test file has the same explanations as comments right above each piece of code. Here they are in one place to read away from the code.

### The tools and ready-made data

| Piece | What it is, in simple words |
|---|---|
| `import request from 'supertest'` | supertest calls the real Express app in memory, like a browser would, with no server to start. |
| `const saved = {}` | Remembers the Cloudinary settings so the test can set fake ones and restore the real ones after. |
| `const photoOf` | Builds a photo address that passes the same safety check (isShopImageUrl) real uploads pass: this shop's own Cloudinary folder. |
| `const make = async` | Helper: the shop creates a product through the real API and we keep its id. |
| `const getPublic =` | Helper: what a shopper's phone does, a plain GET with no login. |
| `beforeAll(` | Builds a real shop: signup, then an active dress (two photos; sizes M=2, L=20, S=0), a plain mug and a draft. |
| `afterAll(` | Restores settings and closes the database pool so the test run can finish. |

### The checks, one by one

| Check | Real life |
|---|---|
| 1. an active product is public | A shopper opens the dress and gets 200, the product and the shop card. |
| 2. photos come out | Front photo first, then back, as the owner set them. |
| 3. after "make cover" | The owner swaps the order and the new first photo leads, so the cover change really reaches shoppers. |
| 4. sizes come out as words | M is low (2 left), L in stock, S sold out, and the option name 'Size' is returned. |
| 5. no raw stock number | The L size holds 20, but '20' and a stock field never appear in the JSON. |
| 6. only public product fields | The product has exactly the 7 public fields, nothing extra. |
| 7. a product with no photos and no sizes | The plain mug works: empty photos, in stock, no sizes. |
| 8. a draft product | A draft is a 404, so unfinished products stay hidden. |
| 9. an archived product | Archived means the owner took it off sale, so shoppers get 404. |
| 10. a deleted product | Visible, then deleted, then 404: the page follows the owner's actions at once. |
| 11. a made-up id | Junk ids ('abc', a SQL trick) get a calm 404, never a crash or a database error. |
| 12. an unknown shop address | A wrong shop slug is a 404. |
| 13. the shop card never carries a phone number | The shop's phone or WhatsApp number never appears on this public endpoint. |

### How to use this when a test fails

Read the failing test name as a sentence, then find its row above. The "Real life" column tells you which shopper or shop owner would have been hurt, so you know how urgent it is.
