# shareLinks.test.mjs: the WhatsApp links and sentences

**FILE:** `apps/web/tests/shareLinks.test.mjs`   **Added in:** Week 30 Day 3, Products page, step 2a   **Tests:** 7
**RELATED FILES:** [shareLinks.test.md](shareLinks.test.md) (its guide) · [shareLinks.js](../../src/lib/shareLinks.js) (the file under test) · [package.json](../../package.json) (npm test runs node --test)

## 1. WHY THIS FILE EXISTS
Pins down the address that buyers open from the owner's WhatsApp message, and the exact sentence the owner sends.

## 2. WHY IMPORTANT
This is how new buyers arrive. A broken link means the owner shares and nobody can open it.

## 3. DANGER
Without it, a double slash, a missing slug or an unencoded & in a product name would silently cut or break the message on some phones.

## 4. WHAT IT SOLVES
7 checks, one sentence each: the product link is the shop address plus the product page address; a shop address with a slash at the end does not give a double slash; missing pieces give null, never a broken link; odd characters in the product id are made safe ...

## 5. SYSTEM DESIGN PRINCIPLE
Pure functions tested on plain strings; one source of truth for share text (DRY).

## 6. RULES
Plain `node --test`; imports end in .js; each test has a REAL LIFE comment; fixtures have a WHAT THIS IS comment.

## 7. PRACTICAL EXAMPLE
productShareUrl({ shopUrl:'https://brio.rahisishabiashara.com', slug:'brio', productId }) ends with /shop/brio/p/<id>.

## 8. DECISIONS
Tests read like sentences so a failure explains itself. Pure data, no network.

## 9. WHERE USED
`npm test` in apps/web, and CI.

## 10. TRADEOFFS
+ Instant and exact. - Does not draw the screen (the page build does that).

## 11. HOW TO USE
cd apps/web ; node --test tests/shareLinks.test.mjs   (or npm test for the whole suite)

## 12. HOW TO USE THIS WHEN A TEST FAILS
1. Read the test name as a sentence. 2. Find its row below. 3. See who is affected and fix the rule in `lib/shareLinks.js` first. Read the failing sentence, then open shareLinks.js at the function it names.

| Test | Real life: who is hurt if it fails |
|---|---|
| 1. the product link is the shop address plus the product page address | the link the owner sends on WhatsApp must open THAT product for a buyer. |
| 2. a shop address with a slash at the end does not give a double slash | a double slash can break the link on some phones. |
| 3. missing pieces give null, never a broken link | while the shop address is unknown (a bad slug), sharing must switch off, not send a broken link. |
| 4. odd characters in the product id are made safe | odd characters in an id must not change where the link goes. |
| 5. the shop sentence is the one the dashboard always used | the dashboard card always said this sentence; moving it here must not change a word. |
| 6. the product sentence names the product, the shop and the link | this is what the owner would otherwise type by hand into WhatsApp. |
| 7. the WhatsApp link carries the whole message safely | & ? and accents in a product name must not cut the WhatsApp message short. |

## 13. LINE BY LINE (the tools)
- `import test` / `import assert`: the built-in Node test runner and strict equality. No extra tools to install.
- The imports from `../src/...js`: the file under test.
- Fixtures (`WHAT THIS IS` comments in the file): plain pretend data shaped like the real API answers.
- Each `test(...)`: one sentence, with the REAL LIFE comment right above it in the file (rows above).

## 14. IF YOU ONLY READ THIS PART
Run `node --test tests/shareLinks.test.mjs`. A red test names a rule; the table says who suffers. Fix `lib/shareLinks.js`, not the test.
