# **apps/web/tests/productStockPanel.test.mjs**: test for the Products stock panel rules

*(Week 30 Day 7, Products page on the shared UI kit)*

**RELATED FILES**
- [apps/web/tests/productStockPanel.test.mjs](../../tests/productStockPanel.test.mjs): the code this guide explains.
- [apps/web/src/lib/productStockPanel.js](../../src/lib/productStockPanel.js): the file under test
- [apps/web/src/hooks/useProductVariants.js](../../src/hooks/useProductVariants.js): uses the rule

## WHY THIS FILE EXISTS
The Products stock panel depends on two small rules: how a size is named, and whether a product counts as counted.

## WHY IMPORTANT
Protects the stock panel on Products.

## DANGER
A wrong rule could show the first-count form for a counted product.

## WHAT IT SOLVES
Real life: a wrong label sends stock to the wrong size.

## SYSTEM DESIGN
Web test layer, plain node --test.

## SYSTEM DESIGN PRINCIPLE
Pure functions are tested without React.

## RULES
Labels joined with " / "; no sizes means not counted; bad input gives an empty list.

## WHY IT IS USED
Runs in the pre-push hook.

## PRACTICAL EXAMPLE
node --test tests/productStockPanel.test.mjs

## DECISIONS
Plain objects as fixtures.

## WHERE USED
cd apps/web && node --test tests/productStockPanel.test.mjs

## TRADEOFFS
Fast, but the hook itself is not rendered.

## HOW TO USE
Run the command; 4 tests pass.

## REUSE IN FUTURE PROJECTS
1) A salon app: test label building for service variants. 2) A farm app: crate sizes. Copy the file, change the fields.

## WHEN SOMETHING GOES WRONG
Read the REAL LIFE line above the failing test, then open productStockPanel.js.

## EXPLAINED PIECE BY PIECE
Four tests with small fixtures.

## LINE BY LINE

```js
const SET = {...}
```
Two sizes: M / Red with a number, and L with stock sent as the text '5' (to prove it becomes a number).

```js
test('panelVariants names each size from its option words')
```
Checks labels and numeric stock.

```js
test('a product without size words gets an empty label')
```
A plain product has an empty label.

```js
test('a missing or odd answer gives an empty list')
```
null, an empty object and a wrong type all give [].

```js
test('isCounted ...')
```
Empty list false; a list with sizes true; undefined false.

## IF YOU ONLY READ THIS PART
Labels and the counted rule are locked.

## How to use this when a test fails
Read the test name as a sentence. Labels red: owners may add stock to the wrong size, fix first. Odd answer red: the page could crash after a failed request. isCounted red: the wrong panel shows (first count for a counted product).
