// =============================================================================
// FILE: apps/web/src/lib/stockNudge.js   (Week 30 Day 5, Product form revamp)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/lib/stockNudge.md ........... its guide
//   apps/web/src/components/owner/SizeNudge.js ..... the question box this decides to show
//   apps/web/src/components/owner/SizesTable.js .... shows SizeNudge under the two big cards
//   apps/web/src/components/owner/ProductForm.js ... asks nudgePending() before Next and before saving
//   apps/web/src/lib/productSteps.js ............... turns a pending nudge into the red "answer the question" note
//   apps/web/src/lib/sizesTable.js ................. owns sizes.hasOptions (the answer to Question 1)
//   apps/web/tests/stockNudge.test.mjs ............. its tests (docs/tests/stockNudge.test.md)
//
// WHY THIS FILE EXISTS
//   Answering "One kind only" decides that buyers see Add to cart, not Choose size. A dress or a pair of shoes almost
//   always has sizes, so a quick tap on the wrong box would sell it without sizes. This file decides when to ask
//   "Most dresses come in sizes. Is this one really just one thing?".
//
// WHY IMPORTANT
//   Missing sizes on a dress means buyers cannot say which size they want and the owner ships the wrong one.
//
// DANGER
//   1. It must stay a gentle question: the owner may answer "Yes, just one thing" and carry on. Never block for good.
//   2. The word list is a guess about fashion words. A false alarm costs one tap; a miss costs nothing new.
//   3. Pure and tiny; never import React.
//
// WHAT IT SOLVES
//   Real life: Amina picks category "Dresses", taps "One kind only" by mistake. The form asks the question; she taps
//   "No, add sizes" and the sizes questions open.
//
// SYSTEM DESIGN
//   Layer: lib. Flow: ProductForm (category name, product name, sizes.hasOptions, stockAnswered, nudge answer) ->
//   nudgePending() -> SizesTable shows SizeNudge; ProductForm blocks Next/save until answered.
//   Must never: change the sizes or call the API. Scale: one regex test.
//
// SYSTEM DESIGN PRINCIPLE
//   Guard rails, not walls (nudge, do not forbid); functional core.
//
// RULES
//   1. The nudge only appears after the owner has answered Question 1 with "One kind only".
//   2. It looks at the category name AND the product name (a dress in a general category is still a dress).
//   3. Answer "Yes, just one thing" is remembered for the rest of the form (nudge === 'yes').
//
// WHY IT IS USED
//   Without it, the first stock question could be answered wrongly without anyone noticing.
//
// PRACTICAL EXAMPLE
//   nudgePending({ stockAnswered: true, hasOptions: false, nudge: null, categoryName: 'Women\'s fashion', productName: 'Kitenge dress' }) -> true
//
// DECISIONS
//   - A word list, not a database flag per category: no migration and owners can invent categories.
//   - Matches whole words so "shortbread" is not "shorts".
//
// WHERE USED
//   ProductForm.js, SizesTable.js (through props), productSteps.js (through ProductForm).
//
// TRADEOFFS
//   + Cheap and friendly. - English words only; Swahili words (gauni, kiatu) are added to the list below.
//
// HOW TO USE
//   import { nudgePending } from '../../lib/stockNudge.js';
//   const pending = nudgePending({ stockAnswered, hasOptions: sizes.hasOptions, nudge, categoryName, productName });
//
// REUSE IN FUTURE PROJECTS
//   (a) Farm produce app: ask "Most eggs are sold by the tray. Sold by the piece?" for words like egg or milk.
//   (b) Salon app: ask "Most hair services have lengths. Is this one fixed?". Copy the file, change FASHION_WORDS.
//   Copy checklist: this file + test. First test: node --test tests/stockNudge.test.mjs.
//
// WHEN SOMETHING GOES WRONG
//   - The question never appears for shoes: the category and product names do not contain a listed word; add it.
//   - It appears for a tote bag: a listed word matched a name; check the whole-word regex.
// =============================================================================
// EXPLAINED PIECE BY PIECE
//   FASHION_WORDS = "WORDS THAT USUALLY MEAN SIZES".  needsSizeNudge = "DOES THIS LOOK LIKE A SIZED PRODUCT?"
//   nudgePending  = "SHOULD WE ASK, RIGHT NOW?"
// =============================================================================

// Whole words only (\b). English and a few Swahili words.
const FASHION_WORDS = /\b(dress|dresses|gown|gowns|skirt|skirts|shirt|shirts|top|tops|blouse|blouses|trouser|trousers|jean|jeans|jacket|jackets|coat|coats|suit|suits|shoe|shoes|sandal|sandals|sneaker|sneakers|heel|heels|boot|boots|fashion|clothing|clothes|apparel|outfit|jumpsuit|sweater|hoodie|gauni|kiatu|viatu)\b/i;

export function needsSizeNudge({ categoryName = '', productName = '' } = {}) {
  return FASHION_WORDS.test(`${categoryName} ${productName}`);
}

// True when the owner chose "One kind only" for something that looks like it has sizes and has not confirmed yet.
export function nudgePending({ stockAnswered, hasOptions, nudge, categoryName, productName }) {
  if (!stockAnswered || hasOptions || nudge === 'yes') return false;
  return needsSizeNudge({ categoryName, productName });
}
