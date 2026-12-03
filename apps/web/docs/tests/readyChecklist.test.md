# readyChecklist.test.mjs: guide

**FILE:** `apps/web/tests/readyChecklist.test.mjs`   **Added in:** Week 30 Day 5, Product form revamp
**RELATED FILES:** [readyChecklist.test.mjs](../../tests/readyChecklist.test.mjs) (the code) · [readyChecklist.js](../../src/lib/readyChecklist.js) · [readyChecklist.md](../src/lib/readyChecklist.md)

## 1. WHY THIS FILE EXISTS
Proves the Ready to add? list: ticks, warnings, the step to jump to and the marketplace words.

## 2. WHY IMPORTANT
A missing photo or category is only learnt about later if this list is wrong.

## 3. DANGER
Pure functions only: no network, no React. Imports end in .js so plain node --test can load them.

## 4. SYSTEM DESIGN
Test layer for a lib file (functional core). Plain node --test.

## 5. HOW TO USE
cd apps/web && node --test tests/readyChecklist.test.mjs

## 6. REUSE IN FUTURE PROJECTS
Copy the shape: one input object in, one plain answer out, one REAL LIFE line above each test.

## 7. HOW TO USE THIS WHEN A TEST FAILS
Read the test name as a sentence. Find its row below. The REAL LIFE line says who is affected. Fix the lib file first, then re-run `cd apps/web && node --test tests/readyChecklist.test.mjs`. Urgency: anything about saving a wrong value or hiding a warning is high; wording tests are low.

## 8. LINE BY LINE

```js
const full = { photosCount: 2, ... marketplaceOn: true };
```
A complete product. Each test breaks one thing.

```js
test('missing photo warns and points at step 1' ...
```
Note text exact and fixStep 1 so the Fix button opens Photos.

```js
test('uncounted stock is a warning, not an error' ...
```
Not counted is allowed but shown as something to look at.

```js
test('marketplace on with missing needs explains what is missing' ...
```
The visibility row says "Marketplace still needs a photo".

```js
test('the line counts things to look at' ...
```
Singular "thing" for one, plural "things" for two. marketplaceOn is false in these cases so only the intended item is counted.

## 9. IF YOU ONLY READ THIS PART
Tests the five lines, the warnings and the jump targets of the Ready to add? list.
