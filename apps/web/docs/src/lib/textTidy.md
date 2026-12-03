**FILE: apps/web/src/lib/textTidy.js**

RELATED FILES
- [textTidy.js](../../../src/lib/textTidy.js) the code
- [ProductForm.js](../../../src/components/owner/ProductForm.js) calls it on blur and on save
- [optionsBuilder.js](../../../src/lib/optionsBuilder.js) `normalizeValue` does the same for typed colours and patterns
- [textTidy.test.mjs](../../../tests/textTidy.test.mjs) tests, guide [textTidy.test.md](../../tests/textTidy.test.md)

## WHY THIS FILE EXISTS
Owners type "LADIES handbag", "nice bag. i love it", "sku-a1". Shop pages then look messy and uneven. Three tiny pure functions make every product read the same way.

## WHY IMPORTANT / DANGER
It changes what the owner typed. If it ever removed or reordered words the owner would lose text. So it only changes letter case and spaces. Danger sign: a brand like "iPhone" becomes "Iphone".

## WHAT IT SOLVES
Real life: Amina types "KITENGE DRESS" for one product and "kitenge dress" for another. Her shop list now shows "Kitenge dress" for both.

## SYSTEM DESIGN
Layer: lib (functional core, no React). Flow: `owner types -> input onBlur -> tidyName() -> state -> save body -> API`. Takes in text (or null), returns text. Never throws, never calls the network. Works the same for 1 shop or 10,000 (pure, no shared state). The API still validates length and uniqueness. It sits next to `normalizeValue` in the stock builder.

## RULES
- Only case and spaces change, never words.
- Empty or missing in gives empty out.
- Name: first letter capital, rest lower. Description: each sentence starts with a capital, a lone "i" becomes "I", new lines are kept. SKU: capitals.

## REUSE IN FUTURE PROJECTS
1. Salon booking app: `tidyName` for service names ("HAIRCUT and wash" -> "Haircut and wash"). Copy the file, no setup.
2. School fee tracker: `tidySku` for receipt codes. Rename it `tidyCode`.
Copy checklist: copy the file and its test, run `node --test tests/textTidy.test.mjs`. General code; nothing Kenya-specific.

## LINE BY LINE
```js
function squash(text) { return String(text ?? '').replace(/\s+/g, ' ').trim(); }
```
`??` turns null or undefined into an empty string. `\s+` finds any run of spaces or tabs and makes it one space. `trim` removes the ends. Used by name and SKU.
```js
export function tidyName(text) { ... t.charAt(0).toUpperCase() + t.slice(1).toLowerCase(); }
```
Empty returns `''`. Otherwise the first letter is capital and the rest lower: "LADIES handbag" -> "Ladies handbag".
```js
export function tidyDescription(text) { ... }
```
Spaces and tabs are squashed but new lines kept. Everything is lowered, `\bi\b` makes a lone i into I, then the regex capitalises the first letter of the text and after `.`, `!`, `?` or a new line: "nice bag. i love it" -> "Nice bag. I love it".
```js
export function tidySku(text) { return squash(text).toUpperCase(); }
```
Capitals so a search for the code always matches.

## WHEN SOMETHING GOES WRONG
- Brand name changed ("Iphone"): the rest is lowercased on purpose. Add a keep-list in `tidyName`.
- A name with all capitals you want to keep (e.g. "KCB bag"): same fix.
- A test fails: see [textTidy.test.md](../../tests/textTidy.test.md).

## IF YOU ONLY READ THIS PART
Three pure functions. Name, description, SKU. Only case and spaces change. Called on blur and again when saving.
