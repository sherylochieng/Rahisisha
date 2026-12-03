# productVisibility.test.mjs: guide

**FILE:** `apps/web/tests/productVisibility.test.mjs`   **Added in:** Week 30 Day 5, Product form revamp
**RELATED FILES:** [productVisibility.test.mjs](../../tests/productVisibility.test.mjs) (the code) · [productVisibility.js](../../src/lib/productVisibility.js) · [productVisibility.md](../src/lib/productVisibility.md)

## 1. WHY THIS FILE EXISTS
Proves the two switches: shop link and marketplace stay consistent and map to status and the marketplace flag.

## 2. WHY IMPORTANT
A product saved as marketplace-on but draft contradicts the Products list switch.

## 3. DANGER
Pure functions only: no network, no React. Imports end in .js so plain node --test can load them.

## 4. SYSTEM DESIGN
Test layer for a lib file (functional core). Plain node --test.

## 5. HOW TO USE
cd apps/web && node --test tests/productVisibility.test.mjs

## 6. REUSE IN FUTURE PROJECTS
Copy the shape: one input object in, one plain answer out, one REAL LIFE line above each test.

## 7. HOW TO USE THIS WHEN A TEST FAILS
Read the test name as a sentence. Find its row below. The REAL LIFE line says who is affected. Fix the lib file first, then re-run `cd apps/web && node --test tests/productVisibility.test.mjs`. Urgency: anything about saving a wrong value or hiding a warning is high; wording tests are low.

## 8. LINE BY LINE

```js
test('switchMarketplace(on) forces the shop link on' ...
```
Marketplace on gives { status: 'active', listInMarketplace: true } even from draft.

```js
test('switchShop(off) turns the marketplace off too' ...
```
Hiding the product from the shop link removes the listing as well.

```js
test('archived stays archived when the shop link is switched off' ...
```
An archived product was put away on purpose; switching off must not turn it into a draft.

```js
test('switches do not change the object they are given' ...
```
Pure functions: the input object is untouched.

```js
test('marketplaceNeeds lists what is missing' ...
```
The plain-words list and the empty list when nothing is missing.

## 9. IF YOU ONLY READ THIS PART
Tests the two switches keep the saved status and marketplace flag consistent.
