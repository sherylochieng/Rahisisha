# costPriceLayout.test.mjs: guards for the cost boxes

**File:** `apps/web/tests/costPriceLayout.test.mjs`   **Guide:** `apps/web/docs/tests/costPriceLayout.test.md`   **Added:** Week 30 Day 7 (Batch C2)

**RELATED FILES**
- [costPriceLayout.test.mjs](../../tests/costPriceLayout.test.mjs): the tests
- [CostPriceBox.js](../../src/components/owner/CostPriceBox.js) and [guide](../src/components/owner/CostPriceBox.md)
- [ProductForm.js](../../src/components/owner/ProductForm.js), [OptionsBuilder.js](../../src/components/owner/OptionsBuilder.js), [SizesTable.js](../../src/components/owner/SizesTable.js)
- [costPrice.test.md](costPrice.test.md): the rules these boxes use

## WHY THIS FILE EXISTS
There is no browser test runner. These tests read the component files as text and make sure the cost boxes were not removed or turned into something owners are forced to fill in (same idea as `stockMobileLayout.test.mjs`).

## DANGER
They pin names and words, not looks. Check the looks on a phone and a computer by eye.

## HOW TO USE THIS WHEN A TEST FAILS
| Test | Who is hurt | Fix first |
|---|---|---|
| box says optional and private, never required | every owner, adding products gets slower | `CostPriceBox.js` label and attributes |
| box uses shared rules, no own useState | numbers shown but never saved | `CostPriceBox.js` |
| box can always be typed in | owners cannot enter cost before stock | `disabled` prop in `CostPriceBox.js` |
| form draws the box | nobody can enter costs | `ProductForm.js` |
| builder row has Different cost | nobody can set the XL cost | `OptionsBuilder.js` RowCard |
| older table has Cost if different | older products cannot set costs | `SizesTable.js` |
| preview not given the cost | buyers could see private numbers | `ProductForm.js` preview props |

If you renamed something on purpose, update the word in the test and in this guide in the same commit.

## IF YOU ONLY READ THIS PART
Seven text checks that keep the cost boxes in place, optional and private.
