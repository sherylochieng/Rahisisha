# shopEvents.service.js

**FILE: apps/api/src/services/shopEvents.service.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/services/shopEvents.service.js](../../../src/services/shopEvents.service.js) : the code itself.
- [apps/api/docs/src/services/shopEvents.service.md](shopEvents.service.md) : its own guide
- [apps/api/src/services/shopEventParams.js](../../../src/services/shopEventParams.js) : checks the input first
- [apps/api/src/controllers/shopEvents.controller.js](../../../src/controllers/shopEvents.controller.js) : the only caller
- sql/migrations/046_shop_events.sql  the table
- [apps/api/tests/interest.happy-path.test.js](../../../tests/interest.happy-path.test.js) : tests it through the public door

## WHY THIS FILE EXISTS

Saves one row in shop_events: what happened, and which product if any.

## WHY IMPORTANT

The Interest and visits report is only as good as the rows saved here.

## DANGER

1. A product id from ANOTHER shop must never be stored (foreign keys skip row level security). 2. Never store anything personal. 3. A failing write must not break the shopper page.

## WHAT IT SOLVES

Real life: Wanjiru taps Call shop on the floral dress; one row (call_tap, dress id) is saved for that shop only.

## SYSTEM DESIGN PRINCIPLE

Least privilege and defence in depth: the product is looked up through row level security, so another shop product simply is not found and the id is stored as NULL.

## SYSTEM DESIGN

Layer: service. Flow: controller -> [recordShopEvent] -> Postgres (req.db is locked to one shop).
  In: db, tenantId, { kind, productId }. Out: nothing. Must never: trust productId without checking it belongs to this shop.

## RULES

1. The product id is kept only if this shop owns it (found under RLS). 2. The row carries only tenant, kind, product and time.

## WHY IT IS USED

Called once per accepted tracking request.

## PRACTICAL EXAMPLE

await recordShopEvent(req.db, req.tenantId, { kind: "whatsapp_tap", productId: "..." })

## DECISIONS

Check the product with a SELECT under RLS instead of trusting the foreign key: the foreign key check ignores row level security.

## WHERE USED

See RELATED FILES.

## TRADEOFFS

Gain: no cross-shop leak. Cost: one extra small read per product event.

## HOW TO USE

await recordShopEvent(req.db, req.tenantId, parsed.value);

## REUSE IN FUTURE PROJECTS

1. A salon booking app: count taps on Book and Call and the bookings made. 2. A farm produce marketplace: count taps on Contact farmer and orders. Copy the file, rename the event words.

## WHEN SOMETHING GOES WRONG

Symptom: events save but product names never appear in the report. Cause: the product id was not found for this shop (wrong shop slug or product deleted). Fix: check the id comes from the same shop page.

## EXPLAINED PIECE BY PIECE

Piece 1 keeps the product id only if it is this shop. Piece 2 inserts the row.

recordShopEvent(db, tenantId, { kind, productId }). db MUST be the shop-locked connection (req.db). Nothing is returned.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
export async function recordShopEvent(db, tenantId, { kind, productId }) {
  // PIECE 1: keep the product id only when this shop owns that product. The SELECT runs under row level security, so a product of another shop is not found.
  // Real life: someone sends Zawadi's shop another shop's product id: it is stored as NULL, never as a link across shops.
  let product = null;
  if (productId) {
    const found = await db.query('SELECT id FROM products WHERE id = $1', [productId]);
    product = found.rows[0] ? found.rows[0].id : null;
  }
  // PIECE 2: one small row. No name, phone, address or IP is stored on purpose.
  await db.query('INSERT INTO shop_events (tenant_id, kind, product_id) VALUES ($1, $2, $3)', [tenantId, kind, product]);
}
```

Plain words: this block is explained by the comments written inside it (see the code above).

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: events save but product names never appear in the report. Cause: the product id was not found for this shop (wrong shop slug or product deleted). Fix: check the id comes from the same shop page.

## If you only read this part

- **Why This File Exists:**   Saves one row in shop_events: what happened, and which product if any.
- **What It Solves:**   Real life: Wanjiru taps Call shop on the floral dress; one row (call_tap, dress id) is saved for that shop only.
- **How To Use:**   await recordShopEvent(req.db, req.tenantId, parsed.value);
