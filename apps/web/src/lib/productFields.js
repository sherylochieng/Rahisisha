// =============================================================================
// FILE: apps/web/src/lib/productFields.js   (Week 30 Day 3, Batch 4c-3b)
// =============================================================================
//
// WHY THIS FILE EXISTS
//   The Add/Edit product form checks the plain fields (name, price) in TWO places: when
//   the owner presses Add product, and on a phone when she presses Next on the "About the
//   product" step. This file holds that one check, plus the list of phone steps and the
//   Status choices, so none of them is written twice.
//
// WHY IMPORTANT
//   If the two places checked differently, a phone owner could pass step 2 and then be
//   told on the last step that her price is wrong. One function means one answer.
//
// DANGER
//   1. Only friendly feedback. The API checks again and has the last word.
//   2. Prices are typed in shillings and converted with kesToCents (whole cents, no floats).
//   3. Imports end in ".js" so Node's test runner can load this file.
//
// WHAT IT SOLVES
//   validateAbout({ name, price })  -> { name?, price? }   (empty object = fine)
//   STEPS                            -> the five phone steps, in order
//   STATUS_OPTIONS                   -> the three Status choices and their friendly words
//
// SYSTEM DESIGN PRINCIPLE
//   DRY: a rule used by two screens lives in one file with a test.
//
// RULES
//   1. Name: required (1 to 200 letters after trimming).
//   2. Price: required, digits with optional 2 decimals, at most the database's largest number.
//   3. Steps are numbered 1..5 and match the five numbered cards on a computer.
//
// PRACTICAL EXAMPLE
//   validateAbout({ name: '', price: '2,800' })  -> { name: 'Enter the product name.' }
//   validateAbout({ name: 'Dress', price: '2800' }) -> {}
//
// DECISIONS
//   - Status wording is the friendly wording from the approved design ("Active (buyers can
//     see it)"), not the database words.
//   - STEPS lives here, not in the form, so the progress bar and the validation can both read it.
//
// WHERE USED
//   components/owner/ProductForm.js
//
// TRADEOFFS
//   + Tiny and testable.
//   - The 200-letter limit is a copy of the form's maxLength (the API also checks).
//
// HOW TO USE
//   import { validateAbout, STEPS, STATUS_OPTIONS } from '../../lib/productFields.js';
//
// =============================================================================

import { kesToCents } from './kesToCents.js';

// The biggest whole number the database column can hold (2,147,483,647 cents).
export const MAX_PRICE_CENTS = 2147483647;
export const MAX_NAME_LENGTH = 200;

// The five phone steps. `card` is the number of the matching card on a computer.
export const STEPS = [
  { n: 1, title: 'Photo' },
  { n: 2, title: 'About the product' },
  { n: 3, title: 'Sizes and stock' },
  { n: 4, title: 'Who can see it' },
  { n: 5, title: 'Check and add' },
];

// The values are the database words; the labels are what the owner reads.
export const STATUS_OPTIONS = [
  { value: 'active', label: 'Active (buyers can see it)' },
  { value: 'draft', label: 'Draft (only you can see it)' },
  { value: 'archived', label: 'Archived (hidden, but kept)' },
];

// validateAbout: the same two checks the old form made, now in one place.
export function validateAbout({ name, price }) {
  const problems = {};

  const trimmed = String(name ?? '').trim();
  if (trimmed.length < 1) problems.name = 'Enter the product name.';
  else if (trimmed.length > MAX_NAME_LENGTH) problems.name = `Use ${MAX_NAME_LENGTH} letters or fewer.`;

  const cents = kesToCents(String(price ?? ''));
  if (cents === null) problems.price = 'Enter a price like 350 or 350.50 (numbers only).';
  else if (cents > MAX_PRICE_CENTS) problems.price = 'That price is too large. Please enter a smaller amount.';

  return problems;
}
