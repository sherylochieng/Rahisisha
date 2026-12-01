**FILE: apps/web/tests/tidyText.test.mjs**

## RELATED FILES

- [apps/web/tests/tidyText.test.mjs](../../tests/tidyText.test.mjs) the file itself
- [apps/web/docs/tests/tidyText.test.md](tidyText.test.md) its guide
- [apps/web/src/lib/tidyText.js](../../src/lib/tidyText.js) the rules tested here

## WHY THIS FILE EXISTS

proves the shop page shows owners' words in clean sentences without changing their meaning.

## WHY IMPORTANT

these small rules decide what shoppers see on the shop's About and Contact page.

## DANGER

plain node --test, imports must end in .js.

## WHAT IT SOLVES

catches a broken rule before the page does.

## HOW TO USE (worked example)

```js
cd apps/web && npm test
```

## LINE BY LINE

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { tidyText, tidyLine } from '../src/lib/tidyText.js';
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

```js
test('SHOUTING text becomes normal sentences', () => {
  assert.equal(tidyText('WE SELL DRESSES.OPEN MON-SAT   8 TO 6'), 'We sell dresses. Open mon-sat 8 to 6');
});
test('spaces, capitals and spacing after punctuation are fixed', () => {
  assert.equal(tidyText('hello,we sell dresses  and shoes.come visit'), 'Hello, we sell dresses and shoes. Come visit');
});
test('paragraph breaks are kept, never more than one blank line', () => {
  assert.equal(tidyText('First.\n\n\n\n\nSecond.'), 'First.\n\nSecond.');
});
test('words with their own capitals and phone numbers are left alone', () => {
  assert.equal(tidyText('Pay by M-Pesa. iPhone cases 0722 000 002.'), 'Pay by M-Pesa. iPhone cases 0722 000 002.');
  assert.equal(tidyLine('open 8.30 to 6'), 'Open 8.30 to 6');
});
test('tidyLine capitalises each comma item', () => {
  assert.equal(tidyLine('nairobi,kitengela ,athi river'), 'Nairobi, Kitengela, Athi river');
});
test('non-text gives empty text', () => {
  assert.equal(tidyText(undefined), '');
  assert.equal(tidyLine(null), '');
  assert.equal(tidyText('   \n  '), '');
});
```
REAL LIFE: a shopkeeper typing in capitals on her phone still gets a tidy page. REAL LIFE: no capitals, double spaces and missing spaces are fixed. REAL LIFE: the owner's paragraphs stay, but a page of blank lines does not. REAL LIFE: brand names and numbers are not damaged. REAL LIFE: area lists read as proper names. REAL LIFE: missing text never crashes the page.

## IF YOU ONLY READ THIS PART

these small rules decide what shoppers see on the shop's About and Contact page.

Use it like this: `cd apps/web && npm test`


## How to use this when a test fails

Read the test name as a sentence, find its row, see who is affected, fix the named function first.

| Test | Real life: who is hurt if it fails |
|---|---|
| SHOUTING text becomes normal sentences | a shopkeeper typing in capitals on her phone still gets a tidy page. |
| spaces, capitals and spacing after punctuation are fixed | no capitals, double spaces and missing spaces are fixed. |
| paragraph breaks are kept, never more than one blank line | the owner's paragraphs stay, but a page of blank lines does not. |
| words with their own capitals and phone numbers are left alone | brand names and numbers are not damaged. |
| tidyLine capitalises each comma item | area lists read as proper names. |
| non-text gives empty text | missing text never crashes the page. |
