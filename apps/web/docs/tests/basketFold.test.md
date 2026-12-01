**FILE: apps/web/tests/basketFold.test.mjs**

## RELATED FILES

- [apps/web/tests/basketFold.test.mjs](../../src/lib/basketPanel.js) the code itself
- [apps/web/src/lib/basketPanel.js](../../src/lib/basketPanel.js) tested here

## WHY THIS FILE EXISTS

Pins the fold ("Show N more items"), the add-pulse rule and the product count note.

## WHY IMPORTANT / DANGER

A wrong fold hides items before the shopper pays; a wrong pulse flashes on page load.

## SYSTEM DESIGN

Plain `node --test`, imports end in `.js`, no browser.

## HOW TO USE (worked example)

```js
cd apps/web ; npm test
```

## REUSE IN FUTURE PROJECTS

Copy the file and swap in your own list helpers.

## LINE BY LINE

8 checks in the same order as the table above. Each has a REAL LIFE comment above it in the test file.

## WHEN SOMETHING GOES WRONG

**How to use this when a test fails:** read the test name as a sentence, find its row below, see who is hurt.

| Test | Who is hurt if it fails | Urgency |
|---|---|---|
| folded list shows only the first three lines | shopper sees a long list; Pay button pushed down | medium |
| expanded list shows every line | shopper cannot edit hidden items | high |
| a short list never folds | pointless button | low |
| a null limit means never fold | pop-up would hide items | high |
| hiddenCount counts the tucked-away lines | button shows the wrong number | medium |
| foldLabel words | "1 more items" typo | low |
| pulse only when the count goes up | bar flashes on page load | medium |
| productCountNote | wrong text under the buttons | low |

## IF YOU ONLY READ THIS PART

Read the failing name, open lib/basketPanel.js, fix the one function.
