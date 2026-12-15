// =============================================================================
// FILE: apps/web/src/lib/plansView.js   (Week 31 Day 5, Plans and billing, the website copy of the plan table and the pure rules for the plan screens)
// =============================================================================
//
// RELATED FILES
//
//   apps/web/docs/src/lib/plansView.md  .. the guide for this file
//   apps/api/src/utils/planRules.js  .. the real price list this file copies; tests/plansView.test.mjs proves they match
//   apps/web/src/components/shared/PlanBox.js  .. draws one plan box from planCards()
//   apps/web/src/components/shared/BillingSwitch.js  .. the Monthly / 6 months switch (BILLING_CHOICES)
//   apps/web/src/components/site/sell/PlanBoxes.js  .. the public boxes on /sell
//   apps/web/src/components/owner/MyPlanView.js  .. the owner My plan screen (usageView, productLimitNotice)
//   apps/web/src/components/owner/UpgradeCard.js  .. the upgrade card (planCards, nextPlanKeyFor)
//   apps/web/tests/plansView.test.mjs  .. proves the numbers, the Coming soon honesty and the usage maths
//
// -----------------------------------------------------------------------------
//
// WHY THIS FILE EXISTS
//
//   Plans appear in two places: the public /sell page (no login) and the owner's My plan screen. Both need the same prices, limits and feature lines. This file is the one website-side place that holds them and the small rules around them (price text, six-month total, usage bar maths, the limit sentence).
//
// -----------------------------------------------------------------------------
//
// WHY IMPORTANT
//
//   A price or limit that differs between the page a visitor reads and what the API enforces is a broken promise. Keeping the website copy here, and proving it equals the API's list with a test, means one number can never quietly differ.
//
// -----------------------------------------------------------------------------
//
// DANGER
//
//   If a number here differs from the API, a visitor is shown one price and the shop is held to another. The test plansView.test.mjs fails in that case, so never skip it. Never set soon to false for a feature that is not built: the plan box would then promise something that does not work.
//
// -----------------------------------------------------------------------------
//
// WHAT IT SOLVES
//
//   Real life: Amina opens /sell and reads 'Biashara KES 499 a month'. Wanjiru opens My plan and reads the same number. When you later change the price, you change the API list and this table, the test confirms both, and every screen is right at once.
//
// -----------------------------------------------------------------------------
//
// SYSTEM DESIGN
//
//   Layer: lib (pure data or rules).
//
//   Flow: sell/page.js -> PlansSection -> PlanBoxes -> [plansView.planCards] -> PlanBox
//   settings/plan/page.js -> serverGet('/plan') -> MyPlanView -> [plansView.usageView / productLimitNotice] -> PlanUsageBar
//   It must never fetch private data or change anything.
//
// -----------------------------------------------------------------------------
//
// SYSTEM DESIGN PRINCIPLE
//
//   Single source of truth (with an equality test against the API), functional core (pure functions), defence in depth (safe fallbacks for bad words).
//
// -----------------------------------------------------------------------------
//
// RULES
//
//   1. Pure: no fetch, no React, no clock. 2. Numbers must equal apps/api/src/utils/planRules.js (a test enforces it). 3. soon: true for anything not built. 4. Unknown plan or billing words fall back to Duka and Monthly. 5. Frozen objects, so nothing edits the price list by accident.
//
// -----------------------------------------------------------------------------
//
// WHY IT IS USED
//
//   Used by PlanBoxes (public), UpgradeCard and MyPlanView (owner), tests.
//
// -----------------------------------------------------------------------------
//
// PRACTICAL EXAMPLE
//
//   planCards('sixMonths')[1].price  ->  { main: 'KES 2,495', unit: 'for 6 months', note: '1 month free: you save KES 499' }
//   usageView({ limit: 10, used: 7 })  ->  { text: '7 of 10', percent: 70, tone: 'ok', ... }
//
// -----------------------------------------------------------------------------
//
// DECISIONS
//
//   Copy the table into the website, or call the API for it? A copy: /sell is public, fast and must work without the API. The risk (two copies drifting) is closed by an equality test, the same trick used for cleanSource and costsParams. Put the limit sentence here too, or add it to the API answer? Here, with a test against the API's own function, so the finished API (already live) did not need to change.
//
// -----------------------------------------------------------------------------
//
// WHERE USED
//
//   PlanBoxes (public), UpgradeCard and MyPlanView (owner), tests.
//
// -----------------------------------------------------------------------------
//
// TRADEOFFS
//
//   Gain: fast public page, one place for plan words on the web. Cost: a second copy of the table that must be edited together with the API one. Change when: prices move to the database; then fetch them and delete the copy.
//
// -----------------------------------------------------------------------------
//
// HOW TO USE
//
//   import { planCards, priceView, usageView } from '../../lib/plansView';
//   const cards = planCards('monthly');            // three boxes
//   const bar = usageView(data.usage.products);     // { text: '7 of 10', percent: 70, tone: 'ok' }
//
//   To change a price: edit planRules.js (API) and PLAN_TABLE here, then run node --test tests/plansView.test.mjs.
//
// -----------------------------------------------------------------------------
//
// REUSE IN FUTURE PROJECTS
//
//   1. Salon booking app: rename starter/growth/pro to your own plans, change the limits to staff members and bookings, keep the equality test against your API's list.
//
//   2. School fee tracker: plans by number of pupils; the same usageView draws 'pupils 120 of 200'.
//
//   Copy checklist: copy plansView.js and its test, change PLAN_TABLE and PLAN_FEATURES to your plans, point the equality test at your API rules file, first test to run: node --test tests/plansView.test.mjs. Rahisisha-specific: the wording and brand colours. General: the structure.
//
// -----------------------------------------------------------------------------
//
// WHEN SOMETHING GOES WRONG
//
//   Symptom: the equality test fails. Cause: someone changed a number on one side only. Where: the test names the plan and field. Fix: make both files say the same, then run both test files.
//
//   Symptom: a box shows no Coming soon tag for a feature that is not built. Cause: soon is false. Fix: set soon: true.
//
//   Symptom: 'KES NaN'. Cause: a price was not a number. Fix: kes() already turns that into 0, so look at the table value.
//
// -----------------------------------------------------------------------------
//
// UPDATE (Week 31 Day 5, yearly plan)
//   Added YEARLY_PAID_MONTHS (10), yearlyTotal() and a third billing choice, 'yearly' (label "Yearly, 2 free"). priceView('growth', 'yearly')
//   gives KES 4,990 for 12 months, with the line "2 months free: you save KES 998". Nothing existing changed.
//
// EXPLAINED PIECE BY PIECE
//
//   PLAN_TABLE and PLAN_FEATURES hold the data. kes, priceView, sixMonthTotal build price words. planCards builds the three boxes. usageView and productLimitNotice shape the My plan numbers. nextPlanKeyFor decides if there is an upgrade.
//
// =============================================================================
// The three plan words in order, cheapest first. Real life: the boxes on /sell and the upgrade step always go Duka -> Biashara -> Pro.
export const PLAN_ORDER = Object.freeze(['starter', 'growth', 'pro']);

// Pay 6 months, get 1 month free = you pay for 5 months. The API says the same (SIX_MONTH_PAID_MONTHS); a test checks they match.
export const SIX_MONTH_PAID_MONTHS = 5;

// Pay a year, get 2 months free = you pay for 10 months. The API says the same (YEARLY_PAID_MONTHS); a test checks they match.
export const YEARLY_PAID_MONTHS = 10;

// The two ways to pay, as the little switch shows them. key is what the code uses, label is what the owner reads.
export const BILLING_CHOICES = Object.freeze([
  Object.freeze({ key: 'monthly', label: 'Monthly' }),
  Object.freeze({ key: 'sixMonths', label: '6 months, 1 free' }),
  // (Week 31 Day 5, yearly plan) the third choice: twelve months for the price of ten.
  Object.freeze({ key: 'yearly', label: 'Yearly, 2 free' }),
]);

// The switch starts on Monthly. Real life: the first price a visitor sees is the small monthly one.
export const DEFAULT_BILLING = 'monthly';

// PLAN_TABLE = the website's copy of the price list. The API has the real one (apps/api/src/utils/planRules.js); tests/plansView.test.mjs
// fails if any number here differs. Why a copy at all? The public /sell page has no login and must not call the API just to draw prices.
// products: null means no limit. extraShopKes: null means this plan cannot buy extra shops (upgrade instead).
export const PLAN_TABLE = Object.freeze({
  starter: Object.freeze({ key: 'starter', name: 'Duka', blurb: 'For a shop that is just starting', monthlyKes: 199, products: 10, shops: 1, extraShopKes: null, maxShopsWithExtras: 1 }),
  growth: Object.freeze({ key: 'growth', name: 'Biashara', blurb: 'For a shop that is growing', monthlyKes: 499, products: 100, shops: 2, extraShopKes: 250, maxShopsWithExtras: 5 }),
  pro: Object.freeze({ key: 'pro', name: 'Pro', blurb: 'For a busy or bigger business', monthlyKes: 1499, products: null, shops: 5, extraShopKes: 200, maxShopsWithExtras: 10 }),
});

// PLAN_FEATURES = the lines inside each box. soon: true means "not built yet": the box then shows a small Coming soon tag, so we never
// promise something that does not work. Only change soon to false the day the feature really works.
// Real life: Duka has no soon lines, because everything Duka lists works today.
export const PLAN_FEATURES = Object.freeze({
  starter: Object.freeze([
    Object.freeze({ text: 'Up to 10 products', soon: false }),
    Object.freeze({ text: '1 shop', soon: false }),
    Object.freeze({ text: 'The full dashboard', soon: false }),
    Object.freeze({ text: 'Manual M-Pesa payments', soon: false }),
  ]),
  growth: Object.freeze([
    Object.freeze({ text: 'Everything in Duka', soon: false }),
    Object.freeze({ text: 'Up to 100 products', soon: false }),
    Object.freeze({ text: '2 shops', soon: true }),
    Object.freeze({ text: 'Automatic M-Pesa payments', soon: true }),
    Object.freeze({ text: 'Your own shop logo', soon: true }),
  ]),
  pro: Object.freeze([
    Object.freeze({ text: 'Everything in Biashara', soon: false }),
    Object.freeze({ text: 'As many products as you like', soon: false }),
    Object.freeze({ text: 'Hide "Powered by Rahisisha" on your posters', soon: false }),
    Object.freeze({ text: '5 shops', soon: true }),
    Object.freeze({ text: 'Export to CSV and Excel', soon: true }),
    Object.freeze({ text: '3 helper logins', soon: true }),
    Object.freeze({ text: 'Priority WhatsApp support', soon: true }),
  ]),
});

// isBilling(word) -> true only for the two known billing words. Real life: a mistyped word in a link can never pick a made-up price.
export function isBilling(word) {
  return BILLING_CHOICES.some((c) => c.key === word);
}

// kes(1499) -> "KES 1,499". The one place that writes money for plans, so every screen shows it the same way.
// A non-number gives "KES 0" instead of "KES NaN".
export function kes(amount) {
  const n = Number.isFinite(amount) ? amount : 0;
  return 'KES ' + n.toLocaleString('en-US');
}

// planOf(key) -> the plan's row. An unknown or missing word gives Duka, the same fallback the API uses.
// Real life: a shop with an odd plan word still sees a sensible screen, not a blank one.
export function planOf(key) {
  return PLAN_ORDER.includes(key) ? PLAN_TABLE[key] : PLAN_TABLE.starter;
}

// sixMonthTotal('growth') -> 2495. Five months of the monthly price. Real life: "pay 6 months, get 1 month free".
export function sixMonthTotal(key) {
  return planOf(key).monthlyKes * SIX_MONTH_PAID_MONTHS;
}

// yearlyTotal('growth') -> 4990. Ten months of the monthly price. Real life: "pay a year, get 2 months free".
export function yearlyTotal(key) {
  return planOf(key).monthlyKes * YEARLY_PAID_MONTHS;
}

// priceView(key, billing) -> { main, unit, note } : the three pieces of the price block.
//   monthly   -> { main: 'KES 499',   unit: 'a month',      note: '' }
//   sixMonths -> { main: 'KES 2,495', unit: 'for 6 months', note: '1 month free: you save KES 499' }
//   yearly    -> { main: 'KES 4,990', unit: 'for 12 months', note: '2 months free: you save KES 998' }
// An unknown billing word is treated as monthly.
export function priceView(key, billing) {
  const plan = planOf(key);
  // (Week 31 Day 5, yearly plan) twelve months for ten: you save two months.
  if (billing === 'yearly') {
    return { main: kes(yearlyTotal(plan.key)), unit: 'for 12 months', note: '2 months free: you save ' + kes(plan.monthlyKes * 2) };
  }
  if (billing === 'sixMonths') {
    return { main: kes(sixMonthTotal(plan.key)), unit: 'for 6 months', note: '1 month free: you save ' + kes(plan.monthlyKes) };
  }
  return { main: kes(plan.monthlyKes), unit: 'a month', note: '' };
}

// planCards(billing) -> the three boxes, ready to draw: name, blurb, price block, feature lines and whether it is the Most popular one.
// Real life: /sell and the upgrade card both call this, so the words and numbers can never drift apart.
export function planCards(billing) {
  return PLAN_ORDER.map((key) => {
    const plan = PLAN_TABLE[key];
    return { key, name: plan.name, blurb: plan.blurb, price: priceView(key, billing), features: PLAN_FEATURES[key], popular: key === 'growth' };
  });
}

// usageView(usage) -> what one usage bar needs. usage is one of the API's { limit, used, left, reached } blocks.
//   { limit: 10, used: 7, reached: false } -> { used: 7, limit: 10, unlimited: false, text: '7 of 10', percent: 70, tone: 'ok' }
//   tone: 'ok' under 80 percent, 'near' from 80 percent, 'full' when the limit is reached. No limit (null) -> text '12 (no limit)', 0 percent.
// Bad input (missing, negative, text) becomes 0 used, so a strange answer never draws NaN.
export function usageView(usage) {
  const used = usage && Number.isInteger(usage.used) && usage.used >= 0 ? usage.used : 0;
  const limit = usage && Number.isInteger(usage.limit) && usage.limit > 0 ? usage.limit : null;
  if (limit === null) return { used, limit: null, unlimited: true, text: used + ' (no limit)', percent: 0, tone: 'ok' };
  const percent = Math.min(100, Math.round((used / limit) * 100));
  const tone = used >= limit ? 'full' : percent >= 80 ? 'near' : 'ok';
  return { used, limit, unlimited: false, text: used + ' of ' + limit, percent, tone };
}

// productLimitNotice(planKey, usage) -> the friendly sentence when the product limit is reached, or '' when there is nothing to say.
// It repeats the API's limitMessage word for word (a test compares them), so the screen and the refused "add product" say the same thing.
//   ('starter', { limit: 10, used: 10 }) -> "You've added 10 of 10 products. Upgrade to Biashara to add up to 100."
export function productLimitNotice(planKey, usage) {
  const view = usageView(usage);
  if (view.unlimited || view.tone !== 'full') return '';
  const index = PLAN_ORDER.indexOf(planOf(planKey).key);
  const head = "You've added " + view.used + ' of ' + view.limit + ' products.';
  if (index + 1 >= PLAN_ORDER.length) return head + ' You have reached the limit for your plan.';
  const next = PLAN_TABLE[PLAN_ORDER[index + 1]];
  const tail = next.products === null ? 'as many as you like' : 'up to ' + next.products;
  return head + ' Upgrade to ' + next.name + ' to add ' + tail + '.';
}

// nextPlanKeyFor(key) -> the plan one step up, or null on Pro. Real life: decides whether the My plan screen shows an Upgrade card at all.
export function nextPlanKeyFor(key) {
  const index = PLAN_ORDER.indexOf(planOf(key).key);
  return index + 1 < PLAN_ORDER.length ? PLAN_ORDER[index + 1] : null;
}
