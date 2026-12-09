**FILE: apps/api/src/services/setup.service.js** (Week 31 Day 2, setup checklist: what is done, what is next)

RELATED FILES
- [setup.service.js](../../../src/services/setup.service.js) : the code.
- [setupParams.md](setupParams.md) : checks the payment choice first.
- [setup.controller.md](../controllers/setup.controller.md) : calls it with req.db.
- [shopProfile.service.md](shopProfile.service.md) : owns the WhatsApp number this only reads.
- [044_payment_choice.md](../../../../../docs/sql/migrations/044_payment_choice.md) : the columns it saves.
- [setup.shape.test.md](../../tests/setup.shape.test.md), [setup.happy-path.test.md](../../tests/setup.happy-path.test.md), [setup.cross-tenant.test.md](../../tests/isolation/setup.cross-tenant.test.md) : the checks.

## WHY THIS FILE EXISTS
"What does my shop still need?" The four steps are worked out from real data, so nobody can tick a step by hand.

## WHY IMPORTANT
A wrong answer sends a new owner to the wrong place, or says a shop is ready when customers cannot reach or pay it.

## DANGER
`db` must be `req.db`. The tenant id for a save comes from the login, never from the body. Do not change the step words without the web twin.

## WHAT IT SOLVES
Zawadi Fashions: WhatsApp number added, one active product with photo and stock, no payment choice, link not shared: 2 of 4 done, next step payment.

## SYSTEM DESIGN
Layer: service (database) with a pure shape function. `Overview -> GET /v1/setup -> controller -> [readSetup] -> Postgres (RLS)`. Two small queries per call.

## SYSTEM DESIGN PRINCIPLE
Single source of truth (the API decides, the web draws); functional core (`shapeSetup`); parameterised queries; defence in depth (RLS plus req.db).

## RULES
1. profile: a WhatsApp number is saved. 2. product: an ACTIVE product with a photo (cover image or gallery) and an option with stock above 0. 3. payment: whatsapp or manual chosen. 4. share: the first share is remembered. 5. complete: all four.

## DECISIONS / TRADEOFFS
The shop name exists from sign-up, so step 1 only asks for the WhatsApp number. A hidden or deleted product un-ticks step 2 because the shop truly has nothing to sell.

## HOW TO USE (worked example)
```js
const setup = await readSetup(req.db);                 // { steps, doneCount, total, complete, payment }
await savePayment(req.db, tenantId, { method: 'whatsapp', kind: null, number: null, account: null });
await markShared(req.db, tenantId);
```

## REUSE IN FUTURE PROJECTS
1. Salon app: add a service, set opening hours, choose deposits, share booking link. 2. Farm marketplace: add produce, pick a pickup point. Checklist: copy this file, params, controller, route, tests; change the step queries.

## LINE BY LINE
`STEP_KEYS` is the order. `shapeSetup` maps a row to four `{key, done}`, counts them and returns the saved payment choice. `readSetup` runs one query on `brand_profiles` (RLS shows this shop's row; a new shop may have none) and one `EXISTS` query for a buyable product. `savePayment` inserts or updates only the four `pay_*` columns. `markShared` inserts or keeps the FIRST `link_shared_at` with `COALESCE`.

## WHEN SOMETHING GOES WRONG
Product never ticks: it is a draft, has no photo, or every option is at 0 stock. Payment never ticks: the save was refused (read the 400 details). 500: migration 044 was not run.

## IF YOU ONLY READ THIS PART
Four steps from real data; payment and share are saved on the shop profile row.

## UPDATE (Week 31 Day 2, contact step)
Step 1 (`profile`, "how customers reach you") now ticks when a WhatsApp number OR a call number is saved (`call_number` is read too). Before, only the WhatsApp number counted, so a shop with only a call number never finished setup. Two code lines changed; nothing removed.

## Week 31 Day 3 addition (how customers buy)
savePayment also writes the Order now switch so the setup page and the How customers buy page never disagree: choosing WhatsApp sets buy_checkout false and buy_inquiry true; choosing your own till, paybill or number sets buy_checkout true (the other two switches stay as the owner set them). Tested in buying.happy-path.test.js (tests 11 and 12). No existing column or answer shape changed.
