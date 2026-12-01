**FILE: sql/migrations/040_order_delivery.sql**

## RELATED FILES

- [sql/migrations/040_order_delivery.sql](../../../sql/migrations/040_order_delivery.sql) the file itself
- docs/sql/migrations/040_order_delivery.md its guide
- [sql/SCHEMA.sql](../../../sql/SCHEMA.sql) the same two columns inside TABLE 13 (CI builds its database from that file)
- [apps/api/src/utils/deliveryRules.js](../../../apps/api/src/utils/deliveryRules.js) the one place that decides what a fee or a delivery number may look like
- [apps/api/src/controllers/orderDelivery.controller.js](../../../apps/api/src/controllers/orderDelivery.controller.js) the owner reads the order and sets the delivery fee
- [apps/api/src/controllers/orderTracking.controller.js](../../../apps/api/src/controllers/orderTracking.controller.js) the shopper saves a delivery number and checks their orders
- [apps/api/src/controllers/checkout.controller.js](../../../apps/api/src/controllers/checkout.controller.js) the receipt answer now carries both values

## WHY THIS FILE EXISTS

an order needs two new facts after payment: the delivery fee the shop agreed with the shopper, and the phone number the shop should use to arrange delivery.

## WHY IMPORTANT

without these columns the owner has nowhere to write a delivery fee and the shopper has nowhere to leave a number for the rider.

## DANGER

1. Run it on Neon BEFORE you push: Render deploys on push and the new API reads these columns, so pushing first makes the receipt answer 500. 2. Both columns are optional (NULL) so every old order stays valid. 3. Safe to run twice: ADD COLUMN IF NOT EXISTS and guarded constraints.

## WHAT IT SOLVES

Real life: the shop owner writes "delivery KES 200" on the parcel slip, and the customer writes the number of the person who will receive it.

## SYSTEM DESIGN PRINCIPLE

same table, same row-level security (no new policy needed, the existing tenant_isolation policy covers every column), limits in the database as the last line of defence behind the API checks.

## RULES

delivery_fee_cents is whole cents, between 0 and 5,000,000 (KES 50,000). delivery_phone is at most 20 characters and is stored in the 2547XXXXXXXX shape.

## HOW TO USE (worked example)

```js
psql "$DATABASE_URL" -f sql/migrations/040_order_delivery.sql   (Neon first, then local)
```

## LINE BY LINE

```sql
BEGIN;
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

```sql
ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS delivery_fee_cents INTEGER,
  ADD COLUMN IF NOT EXISTS delivery_phone     TEXT;
```
Two optional columns on the existing orders table. NULL means "not set yet". delivery_fee_cents: set by the shop owner after talking to the shopper. delivery_phone: left by the shopper on the receipt page.

```sql
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'orders_delivery_fee_chk') THEN
    ALTER TABLE orders ADD CONSTRAINT orders_delivery_fee_chk
      CHECK (delivery_fee_cents IS NULL OR (delivery_fee_cents >= 0 AND delivery_fee_cents <= 5000000));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'orders_delivery_phone_len_chk') THEN
    ALTER TABLE orders ADD CONSTRAINT orders_delivery_phone_len_chk
      CHECK (delivery_phone IS NULL OR char_length(delivery_phone) <= 20);
  END IF;
END $$;
```
The database refuses nonsense even if the API ever has a bug. Guarded with IF NOT EXISTS so the file can be run twice.

```sql
COMMIT;
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

## WHEN SOMETHING GOES WRONG

Symptom: GET /v1/storefront/:slug/orders/:id answers 500 on staging. Cause: this migration was not run on Neon. Fix: run it, no restart needed.

## IF YOU ONLY READ THIS PART

without these columns the owner has nowhere to write a delivery fee and the shopper has nowhere to leave a number for the rider.

Use it like this: `psql "$DATABASE_URL" -f sql/migrations/040_order_delivery.sql   (Neon first, then local)`
