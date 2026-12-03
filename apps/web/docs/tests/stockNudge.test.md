# stockNudge.test.mjs: guide

**FILE:** `apps/web/tests/stockNudge.test.mjs`   **Added in:** Week 30 Day 5, Product form revamp
**RELATED FILES:** [stockNudge.test.mjs](../../tests/stockNudge.test.mjs) (the code) · [stockNudge.js](../../src/lib/stockNudge.js) · [stockNudge.md](../src/lib/stockNudge.md)

## 1. WHY THIS FILE EXISTS
Proves when the form asks 'Is this one really just one thing?'.

## 2. WHY IMPORTANT
Without the nudge a dress can be sold with no sizes by one wrong tap.

## 3. DANGER
Pure functions only: no network, no React. Imports end in .js so plain node --test can load them.

## 4. SYSTEM DESIGN
Test layer for a lib file (functional core). Plain node --test.

## 5. HOW TO USE
cd apps/web && node --test tests/stockNudge.test.mjs

## 6. REUSE IN FUTURE PROJECTS
Copy the shape: one input object in, one plain answer out, one REAL LIFE line above each test.

## 7. HOW TO USE THIS WHEN A TEST FAILS
Read the test name as a sentence. Find its row below. The REAL LIFE line says who is affected. Fix the lib file first, then re-run `cd apps/web && node --test tests/stockNudge.test.mjs`. Urgency: anything about saving a wrong value or hiding a warning is high; wording tests are low.

## 8. LINE BY LINE

```js
test('fashion words in the category or the name need the nudge' ...
```
Both the category name and the product name are searched, case-insensitively.

```js
test('non-sized products do not need the nudge' ...
```
Tote bag and shortbread must not be questioned (whole words only).

```js
test('nudge waits until the first question is answered' ...
```
Too early to nag before Question 1 is answered.

```js
test('nudge stops once she answers yes' ...
```
Yes ends the question for the rest of the form.

## 9. IF YOU ONLY READ THIS PART
Tests that the sizes question appears only for sized-looking products answered "One kind only", and goes away when answered.
