/**
 * FILE: apps/api/src/services/setup.service.js   (Week 31 Day 2, setup checklist: what is done, what is next)
 *
 * RELATED FILES:
 *  - apps/api/docs/src/services/setup.service.md : the guide for this file.
 *  - apps/api/src/services/setupParams.js : checks the payment choice before savePayment.
 *  - apps/api/src/controllers/setup.controller.js : calls readSetup, savePayment and markShared with req.db.
 *  - apps/api/src/services/shopProfile.service.js : owns the WhatsApp number this file only reads.
 *  - sql/migrations/044_payment_choice.sql : the columns it saves.
 *  - apps/api/tests/setup.shape.test.js, setup.happy-path.test.js, isolation/setup.cross-tenant.test.js : the checks.
 *
 * WHY THIS FILE EXISTS: "What does my shop still need?" The four steps are worked out from your real data, so nobody can tick a step by hand.
 * WHY IMPORTANT: a wrong answer sends a new owner to the wrong place, or tells a shop it is ready when customers cannot reach or pay it.
 * DANGER: db must be req.db (the shop rule). The tenant id for a save comes from the login, never from the request body. Do not change the step words
 *      without the web twin (setupView.js).
 * WHAT IT SOLVES: Zawadi Fashions: WhatsApp number added, one active product with a photo and stock, no payment choice yet, link not shared -> 2 of 4 done, next step "payment".
 *
 * SYSTEM DESIGN: layer = service (database reads and writes) with a pure shape function. Flow: Overview page -> GET /v1/setup -> controller -> [readSetup] -> Postgres (RLS).
 *      Two small queries per call; the same for 1 shop or 10,000 shops.
 * SYSTEM DESIGN PRINCIPLE: single source of truth (the API decides, the web only draws); functional core (shapeSetup is pure); parameterised queries; defence in depth (RLS plus req.db).
 * RULES: 1) profile ("how customers reach you") is done when a WhatsApp number OR a call number is saved. 2) product is done when an ACTIVE product has a photo and an option with stock. 3) payment is done when a method is chosen.
 *      4) share is done the first time the owner shares the link (it stays done). 5) complete = all four.
 * DECISIONS: the shop name exists from sign-up, so step 1 only asks for the WhatsApp number. A manual payment is only displayed to customers (no Safaricom keys), so we store what the owner typed.
 * WHERE USED: the setup controller. TRADEOFFS: a deleted or hidden product un-ticks step 2 (that is true: the shop has nothing to sell).
 *
 * HOW TO USE (worked example):
 *   const setup = await readSetup(req.db);                       // { steps, doneCount, total, complete, payment }
 *   await savePayment(req.db, tenantId, { method: 'whatsapp', kind: null, number: null, account: null });
 *   await markShared(req.db, tenantId);
 * REUSE IN FUTURE PROJECTS: 1) Salon app: "add a service, set opening hours, choose how to take deposits, share your booking link". 2) Farm marketplace: "add produce, pick a pickup point...".
 *      Checklist: copy this file, its params, controller, route and tests; change the step queries. Rahisisha-specific: brand_profiles, products, M-Pesa words.
 * WHEN SOMETHING GOES WRONG: product step never ticks -> the product is a draft, has no photo, or every option is at 0 stock. Payment step never ticks -> the save was refused (check the 400 details).
 *
 * EXPLAINED PIECE BY PIECE: STEP_KEYS, shapeSetup, readSetup, savePayment, markShared.
 */

// PIECE 1: the four steps, in the order the owner sees them. The web draws the words; this file only knows the keys.
export const STEP_KEYS = ['profile', 'product', 'payment', 'share'];

// PIECE 2: shapeSetup(row) -> the answer. Pure: row is one database-like object. Real life: a brand-new shop -> every step false, doneCount 0.
export function shapeSetup(row = {}) {
  const r = row ?? {};
  const done = {
    // (Week 31 Day 2, change after feedback) a shop is reachable by WhatsApp OR a call number, so either one ticks step 1.
    profile: Boolean(r.whatsapp_number || r.call_number),
    product: Boolean(r.has_product),
    payment: r.pay_method === 'whatsapp' || r.pay_method === 'manual',
    share: Boolean(r.link_shared_at),
  };
  const steps = STEP_KEYS.map((key) => ({ key, done: done[key] }));
  const doneCount = steps.filter((s) => s.done).length;
  return {
    steps,
    doneCount,
    total: STEP_KEYS.length,
    complete: doneCount === STEP_KEYS.length,
    // What the owner chose, so the payment page can show it again. null while not chosen.
    payment: r.pay_method
      ? { method: r.pay_method, kind: r.pay_kind ?? null, number: r.pay_number ?? null, account: r.pay_account ?? null }
      : null,
  };
}

// PIECE 3: readSetup(db). db is req.db, so the database shows this shop's rows only.
export async function readSetup(db) {
  // The profile row (a brand-new shop may have none yet, which is fine).
  const profile = await db.query(
    'SELECT whatsapp_number, call_number, pay_method, pay_kind, pay_number, pay_account, link_shared_at FROM brand_profiles LIMIT 1',
  );
  // Is there at least one product a customer could really buy: active, with a photo, and an option in stock?
  const product = await db.query(
    `SELECT EXISTS (
       SELECT 1 FROM products p
        WHERE p.status = 'active' AND p.deleted_at IS NULL
          AND (p.image_url IS NOT NULL OR EXISTS (SELECT 1 FROM product_media m WHERE m.product_id = p.id))
          AND EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.deleted_at IS NULL AND v.stock > 0)
     ) AS has_product`,
  );
  return shapeSetup({ ...(profile.rows[0] ?? {}), has_product: product.rows[0]?.has_product });
}

// PIECE 4: savePayment(db, tenantId, value). value comes from parsePaymentChoice. Keeps every other profile column as it is.
// Real life: you pick "My till" and type 5123456 -> pay_method manual, pay_kind till, pay_number 5123456.
export async function savePayment(db, tenantId, value) {
  await db.query(
    // (Week 31 Day 3) The checklist's answer also sets the Order now switch, so the setup page and the
    // "How customers buy" page never disagree: WhatsApp = Order now off and Ask on WhatsApp on; own till/paybill/number = Order now on
    // (the other two switches are left as the owner set them).
    `INSERT INTO brand_profiles (tenant_id, pay_method, pay_kind, pay_number, pay_account, buy_checkout, buy_inquiry)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     ON CONFLICT (tenant_id) DO UPDATE SET
       pay_method = EXCLUDED.pay_method, pay_kind = EXCLUDED.pay_kind,
       pay_number = EXCLUDED.pay_number, pay_account = EXCLUDED.pay_account,
       buy_checkout = EXCLUDED.buy_checkout,
       buy_inquiry = CASE WHEN EXCLUDED.pay_method = 'whatsapp' THEN TRUE ELSE brand_profiles.buy_inquiry END,
       updated_at = NOW()`,
    [tenantId, value.method, value.kind, value.number, value.account, value.method === 'manual', value.method === 'whatsapp'],
  );
  return (await readSetup(db)).payment;
}

// PIECE 5: markShared(db, tenantId). Remembers the FIRST time the link was shared; later calls keep that first time.
export async function markShared(db, tenantId) {
  await db.query(
    `INSERT INTO brand_profiles (tenant_id, link_shared_at) VALUES ($1, NOW())
     ON CONFLICT (tenant_id) DO UPDATE SET link_shared_at = COALESCE(brand_profiles.link_shared_at, EXCLUDED.link_shared_at), updated_at = NOW()`,
    [tenantId],
  );
}
