# productSteps.test.mjs: guide

**FILE:** `apps/web/tests/productSteps.test.mjs`   **Added in:** Week 30 Day 5, Product form revamp
**RELATED FILES:** [productSteps.test.mjs](../../tests/productSteps.test.mjs) (the code) · [productSteps.js](../../src/lib/productSteps.js) · [productSteps.md](../src/lib/productSteps.md)

## 1. WHY THIS FILE EXISTS
Proves the tracker colours, the red words and the folded-card summaries.

## 2. WHY IMPORTANT
A wrong dot tells the owner her form is fine when it is not.

## 3. DANGER
Pure functions only: no network, no React. Imports end in .js so plain node --test can load them.

## 4. SYSTEM DESIGN
Test layer for a lib file (functional core). Plain node --test.

## 5. HOW TO USE
cd apps/web && node --test tests/productSteps.test.mjs

## 6. REUSE IN FUTURE PROJECTS
Copy the shape: one input object in, one plain answer out, one REAL LIFE line above each test.

## 7. HOW TO USE THIS WHEN A TEST FAILS
Read the test name as a sentence. Find its row below. The REAL LIFE line says who is affected. Fix the lib file first, then re-run `cd apps/web && node --test tests/productSteps.test.mjs`. Urgency: anything about saving a wrong value or hiding a warning is high; wording tests are low.

## 8. LINE BY LINE

```js
const fine = { name: 'Dress', price: '1800', stockAnswered: true, nudgePending: false, sizesOk: true };
```
A healthy form. Every test spreads it and changes one field, so each test is about exactly one thing.

```js
test('stepProblems says "price missing" for an empty price' ...
```
Empty price gives the word "missing" (not "not valid").

```js
test('stepStates: the current step is "current" even with a problem' ...
```
The dot she is on is never red.

```js
test('stepStates: a step left behind with a problem is "problem" with a note' ...
```
Left behind with a problem: red with the words "About: price missing".

```js
test('stepStates: going back keeps later steps as visited' ...
```
furthest stays at 5 after going back to step 2, so ticks stay.

```js
test('summaryFor step 2 repeats name, price and category' ...
```
The folded card text is trimmed and joined with a middle dot.

## 9. IF YOU ONLY READ THIS PART
Tests the tracker rules: red only after leaving, current never red, words exact, summaries trimmed.
