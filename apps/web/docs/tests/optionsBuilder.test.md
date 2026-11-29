# optionsBuilder.test.mjs: proving the tap screen's rules

**FILE:** `apps/web/tests/optionsBuilder.test.mjs`   **Added in:** Week 30 Day 3, Batch 4c-4

**RELATED FILES**
- [optionsBuilder.test.mjs](../../tests/optionsBuilder.test.mjs): the tests this guide explains.
- [optionsBuilder.js](../../src/lib/optionsBuilder.js) ([guide](../src/lib/optionsBuilder.md)): the code under test.
- [sizesTable.js](../../src/lib/sizesTable.js) ([guide](../src/lib/sizesTable.md)): `sizesToBody`, `validateSizes`, `sizesFromApi` are used to prove the saved shape.
- [sizesTable.test.mjs](../../tests/sizesTable.test.mjs) ([guide](sizesTable.test.md)): the older tests for the rules these sit on.
- [useOptionsBuilder.js](../../src/hooks/useOptionsBuilder.js) ([guide](../src/hooks/useOptionsBuilder.md)): the hook is a thin wrapper over what these tests cover.

## 1. WHY THIS FILE EXISTS
The tap screen has no browser test yet, so every decision behind it is pinned with Node's built-in runner (`node --test`, no new packages).

## 2. WHY IMPORTANT
A tap that builds the wrong rows saves the wrong stock for a real product; buyers then see (or cannot buy) the wrong choices. The suite runs in about a second.

## 3. DANGER
Pure functions only: it does not prove how the screen LOOKS. The API still re-checks everything. Do not fix a failing test by editing its expected value until you know which rule changed.

## 4. WHAT IT SOLVES
Pins the clean-up of typed words, rows built from taps, the two-column saving shape, kept numbers and ids, removed rows staying removed, reading a saved product back, the safe fallback to the old table, the price the buyer pays, the screen's words, the step-1 switch and row edits.

## 5. SYSTEM DESIGN
**Layer:** test (web). `node --test` -> this file -> `lib/optionsBuilder.js` (+ `lib/sizesTable.js`). It must never touch React, the network or other files. Scale: 52 tests in about 0.2 seconds.

## 6. SYSTEM DESIGN PRINCIPLE
One rule per test, hand-made small states (a `build()` helper made through the real taps), no shared mutable fixtures.

## 7. RULES
No React, no network; imports end in `.js`; run from `apps/web` with `npm test`.

## 8. PRACTICAL EXAMPLE
Sizes S, M and colours Blue, Red give 4 rows; the saved body has `option1Name "Size"` and `option2Name "Colour"`.

## 9. DECISIONS
Real taps (`toggleKind`, `toggleValue`, `setOtherName`) build the test states instead of hand-written objects, so the tests also prove the taps. Each test carries a "REAL LIFE" line naming who is hurt if it fails.

## 10. WHERE USED / TRADEOFFS
`npm test` inside `apps/web`. + Fast and precise. - It cannot see layout; look at the card by eye or add a browser test later.

## 11. HOW TO USE
```
cd apps/web
node --test tests/optionsBuilder.test.mjs      # just this file
npm test                                       # the whole web suite (this file adds 52)
```

## 12. REUSE IN FUTURE PROJECTS
- **Salon booking app:** keep the test names as a checklist for "service length x stylist" rows.
- **School fee tracker:** reuse the "numbers survive a re-tap" and "removed rows stay removed" tests for class x term fees.
Copy this file with `optionsBuilder.js`; run it first.

## 13. WHEN SOMETHING GOES WRONG / How to use this when a test fails
1. Read the failing test's name as a sentence.
2. Find its row below and read "who is affected".
3. Decide urgency: anything about **saving, ids, numbers, removed rows or the old-table fallback** can lose or corrupt real stock: fix before anything else. Anything about **wording** is lower urgency.
4. Fix the lib file, not the test, unless the rule changed on purpose.

| # | Test (read it as a sentence) | Who is affected if it fails |
|---|---|---|
| 1 | normalizeSize turns words into the usual letters | an owner types "small" and the buyer should see the tidy S, same as the other sizes. |
| 2 | normalizeAmount writes kg, g, ml and L the same way | a shop selling oil types "2 litres" and "500ML"; the buyer must see one tidy style. |
| 3 | normalizeAmount gives null for things it does not understand | "half a kilo" is not a number we understand; we must not guess, only keep her words. |
| 4 | normalizeAmount does not convert units | no conversion: an owner who writes 1000 g means that label, not "1 kg". |
| 5 | normalizeValue capitalises colours, patterns and other values | colours and patterns look the same on the shop page whatever she typed. |
| 6 | normalizeValue uses the mode for the size kind | the same typed "2 litres" is a size in amounts mode, but means nothing special in clothing mode. |
| 7 | emptyBuilder starts with Size on and nothing ticked | a new owner opens the card; Size is ready, nothing else is on. |
| 8 | kindName says Size or Amount depending on the mode, and uses her own name for other | the column heading saved to the database must say Amount for kg/litres products. |
| 9 | a kind with no values is not active | a kind switched on but with nothing ticked must not add an empty column to the product. |
| 10 | other is not active until it has a name | "Something else" with no name is a half-finished idea; it must not make a nameless column. |
| 11 | setMode clears the ticked sizes, and does nothing if the mode is the same | switching Size to amounts must not leave "S" and "M" in a product sold by the litre. |
| 12 | setOtherName clears the other values when the name changes and cuts long names | renaming "Scent" to "Flavour" changes the meaning, so Rose must not stay ticked. |
| 13 | toggleValue ticks and unticks, and never changes the old builder | tapping S twice should add then remove S, as a light switch would. |
| 14 | addValue cleans the word and says what it did | she types "2 litres" and sees a friendly line that we wrote 2 L for her. |
| 15 | addValue refuses an empty word, a duplicate and a word with a slash | nothing typed must not add a blank choice buyers could tap. |
| 16 | addValue refuses words that are too long | the saved text is joined with " / ", so a slash typed by the owner would split one choice in two. |
| 17 | addValue for other needs a name first | she tries to add "Rose" before naming the kind; we ask for the name instead of saving a nameless column. |
| 18 | sizes only: one row per size and no second column | S, M, L with no colours: three rows, one column, nothing in the second column. |
| 19 | size x colour x pattern makes every combination | the dress case: 3 sizes x 2 colours x 2 patterns is 12 rows the owner can see at once. |
| 20 | amounts are saved under the name Amount | oil sold as 1 L and 5 L is saved under the column name Amount. |
| 21 | without a size, the first active kind becomes the first column | a soap sold in three scents (no sizes at all) puts Scent in the first column. |
| 22 | more than 30 rows are still built, and validateSizes refuses them | 4 sizes x 4 colours x 3 patterns = 48 rows: we still show them so she sees why saving is refused. |
| 23 | no values at all gives zero rows and the default first name | with nothing ticked we still need a valid first name so "add a row" is the only message. |
| 24 | the saved body has two names and joined second values | the API must receive exactly two names and one value per column; nothing new for the server. |
| 25 | adding a value keeps the numbers, ids and keys of rows that already exist | she types 5 in S, then taps M; the 5 in S must still be there (and the row id kept). |
| 26 | switching a kind off and on again brings the numbers back | she unticks Colour by mistake and ticks it again; the numbers she typed must come back. |
| 27 | numbers are remembered per kind name, not just per word | the same value ("Rose") under two different kinds must not share numbers. |
| 28 | a removed combination stays removed on later taps | she does not stock Large Red; removing it must not bring it back when she taps Pink. |
| 29 | removing the last row that uses a value unticks that value | removing the only Red row means she has no Red; the Red tap should untick itself. |
| 30 | builderFromSizes reads a saved Size + Colour / Pattern product back into ticks | she opens an old product to change a number; her ticks must be exactly what she had. |
| 31 | decode then applyBuilder gives the same body back | opening and saving WITHOUT touching anything must not change the body (no pointless save). |
| 32 | an old custom name is read as the single other kind | a product saved with the old typed table ("Size" and "Colour or print") still opens, as Size + other. |
| 33 | builderFromSizes returns null when it cannot decode safely | odd old products must fall back to the typed table so nothing is lost or rewritten wrongly. |
| 34 | builderFromSizes gives a clean builder for plain and empty products | a plain product (one stock number) or a new empty form must give a clean builder, never null. |
| 35 | builderFromSizes returns the builder that is already in the state | once she uses the tap screen the builder is kept in state and used as is (no re-decoding). |
| 36 | fillAllStock sets every row for a whole number and ignores anything else | "same number in every row" saves typing 12 fives; letters must be refused, not saved. |
| 37 | rowParts splits a saved row into its separate choices | the screen writes a title like "Large  Blue  Floral" from these parts. |
| 38 | rowPrice uses the product price when the row has none | an empty price box means the product price, so the buyer is never charged "nothing". |
| 39 | rowPrice says when the row has its own different price | Large costs 180, the owner must see "different price" so she knows it was noticed. |
| 40 | rowPrice notices the same price as the product | typing the same price as the product is harmless, but we can tell her she may leave it empty. |
| 41 | rowPrice flags a far-off price as suspicious but not invalid | 900 instead of 90 is the classic extra zero; we warn, but the owner decides. |
| 42 | rowPrice is empty and quiet when no price can be worked out | while the product price is still being typed the screen must not show a wrong number. |
| 43 | rowPrice reports text that is not a price as invalid | letters in the price box are not a price; validateSizes shows the message, this only reports it. |
| 44 | KIND_CARDS lists the four kinds in saving order | the four questions must be in the order the stock is saved (size first), whatever the screen does. |
| 45 | shelfFor gives amounts or sizes depending on the mode | the shelf for kg and litres must not offer S, M, L (and the other way round). |
| 46 | shelfFor other uses her name and starts with its quick values | "Something else" asks for a name first, then speaks in her own word ("each scent"). |
| 47 | switchOptions on with nothing typed makes no blank row | tapping "Different choices" on a new product must not leave a blank row to type into. |
| 48 | switchOptions off keeps the rows, and on again brings them back | tapping "One kind only" by mistake must not throw her rows away. |
| 49 | switchOptions to the state it is already in returns the same object | tapping the box that is already chosen does nothing at all. |
| 50 | switchOptions returns null for a product that cannot be shown as taps | an older product with odd column names must keep its old table: no rewriting, no lost rows. |
| 51 | setRowField changes one row by key and leaves the rest alone | typing 5 in one row must change only that row (found by its key), never its neighbour. |
| 52 | the longest allowed second column name still fits 30 letters | Colour + Pattern + a long custom name must still fit the 30-letter column name the API allows. |

## LINE BY LINE
```js
function build({ size = [], colour = [], pattern = [], other = [], otherName = '', mode = 'clothing' } = {}) { ... }
```
Makes a builder by pressing the real taps: set the mode, switch each kind on only if values were given, name "Something else", then tick each value. *Real life:* `build({ size: ['S','M'], colour: ['Blue'] })` is what Mama Njeri has after tapping.
```js
const s = applyBuilder(emptySizes(), build({ size: ['S'], colour: ['Blue'], pattern: ['Floral'] }));
```
Starts from the empty form (`emptySizes`) and writes names and rows, the same call the screen makes.
```js
assert.deepEqual(body.variants[0], { option1Value: 'S', option2Value: 'Blue / Floral', stock: 2, priceCents: 18000 });
```
Proves what the API would receive: no new fields, the joined second value, cents not shillings.
```js
s = { ...s, rows: [{ ...s.rows[0], id: 'abc', updatedAt: 'T1', stock: '5', price: '170' }] };
```
Pretends the row is already saved (it has the server's id and updatedAt) so we can prove a later tap keeps them.
Every other test follows the same shape: build a state with taps, call one function, assert one rule.

## If you only read this part
Run `node --test tests/optionsBuilder.test.mjs`. If a test fails, read its name as a sentence, find its row above, fix the lib rule it names.
