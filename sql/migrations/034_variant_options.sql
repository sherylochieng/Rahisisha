-- =============================================================================
-- FILE: sql/migrations/034_variant_options.sql   (Week 30 Day 3, Batch 4c-1: sizes and stock, step 1)
-- =============================================================================
--
-- WHY THIS FILE EXISTS
--   A shop needs to say "this dress comes in S, M and L, and I have 3, 5 and 0",
--   or "this cloth comes in Floral and Kitenge". The table product_variants already
--   holds one row per choice, but its columns were fixed to "size" and "colour".
--   Real shops choose by other things too (a pattern, a material, a pack size). This
--   file lets the OWNER name the options, so the same table serves a dress shop, a
--   cloth shop and a cereal shop.
--
-- WHY IMPORTANT
--   Stock per choice is what stops us selling something that is not there. It is
--   also the base for the "Sold out" and "Only 3 left" labels shoppers will see. A
--   weak rule here (for example allowing "Medium" twice) would show wrong stock later.
--
-- DANGER
--   1. It RENAMES two columns of product_variants (size -> option1_value, colour ->
--      option2_value). No data is lost (a rename keeps every row). No code used these
--      columns before this batch, and the rename only runs if the old names exist,
--      so running the file twice is safe.
--   2. It REPLACES one unique index. The old one treated an empty colour as "different
--      every time", so a product could get "Medium" twice. The new one treats empty as
--      one value and ignores capital letters ("M" and "m" are the same choice).
--   3. The new CHECK constraints would fail if old rows broke them. There are no such
--      rows (nothing wrote variants before). Take a pg_dump backup anyway.
--   4. Both tables keep their existing tenant_isolation policy (forced row level
--      security). No policy is added or changed, so the policy count stays at 27.
--   5. Run as the owner of the tables (postgres locally, the owner role on Neon).
--
-- WHAT IT SOLVES
--   "What are the options of this product called?" (products.option1_name, option2_name)
--   "What choice is this row?" (product_variants.option1_value, option2_value)
--   "Never two rows for the same choice", "never negative or silly stock".
--
-- SYSTEM DESIGN PRINCIPLE
--   Put the rule in the database too (defence in depth). The API checks the same
--   limits, but a mistake or a direct write cannot get around the database. And keep
--   the model small: at most TWO options per product. More would make a shopper's
--   page heavy and the owner's table explode (4 x 4 x 3 = 48 rows).
--
-- RULES
--   1. An option name is 1 to 30 characters (for example "Size", "Pattern").
--   2. A product can have option 1 alone, or option 1 and option 2. Never option 2 alone.
--   3. A choice value is at most 30 characters. Option 2 value only exists when
--      option 1 value does.
--   4. stock is a whole number from 0 to 100000. price_cents (optional) is not negative.
--   5. Within one product, two live rows can not have the same pair of values (letters
--      are compared without caring about capitals; empty counts as one value).
--
-- PRACTICAL EXAMPLE
--   Mama Njeri names option 1 "Size" and option 2 "Pattern" for her wrap dress, then adds
--   S+Floral (3), S+Kitenge (0), M+Floral (5). A cereal shop names no options at all and
--   keeps ONE row with both values empty: that row is simply "how many bags I have".
--
-- DECISIONS
--   - Names live on the product (one place), values on each row. The shopper page and
--     the owner form read the names once, not per row.
--   - We rename instead of adding new columns next to the old ones. Two sets of columns
--     for the same idea would confuse everyone later (which one is real?).
--   - measurements, sku and price_cents stay as they are, for later use.
--   - A product with NO rows is "stock not tracked" and counts as available, so every
--     product that exists today keeps working exactly as before.
--
-- WHERE USED
--   variants.service.js, variants.controller.js, (later) storefront.controller.js
--
-- TRADEOFFS
--   + Flexible and still simple. - Only two options per product, on purpose.
--   - An owner who later wants a third option has to combine two (for example
--     "Pattern and material" as one option).
--
-- HOW TO USE
--   Local (as the table owner):  psql -d rahisisha -f sql/migrations/034_variant_options.sql
--   Neon: backup first, then the same file with the owner connection.
-- =============================================================================

BEGIN;

-- PIECE BY PIECE
--   1. option1_name, option2_name = the labels the owner chose, on the product.
--   2. rename size / colour       = the same two columns, now holding any option's value.
--   3. the new unique index       = "no two rows for the same choice".
--   4. the CHECK constraints      = length, order and number limits.

-- 1. The option names on the product (empty = no options).
ALTER TABLE products
  ADD COLUMN IF NOT EXISTS option1_name TEXT,
  ADD COLUMN IF NOT EXISTS option2_name TEXT;

-- 2. Rename the two value columns, but only if the old names are still there.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns
              WHERE table_name = 'product_variants' AND column_name = 'size') THEN
    ALTER TABLE product_variants RENAME COLUMN size TO option1_value;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns
              WHERE table_name = 'product_variants' AND column_name = 'colour') THEN
    ALTER TABLE product_variants RENAME COLUMN colour TO option2_value;
  END IF;
END $$;

-- 3. Swap the unique index. lower() = capitals do not matter. coalesce(...,'') = an
--    empty value counts as ONE value, so two empty rows are caught too.
DROP INDEX IF EXISTS variants_product_size_colour_unique;
CREATE UNIQUE INDEX IF NOT EXISTS variants_product_options_unique
  ON product_variants (
    product_id,
    lower(coalesce(option1_value, '')),
    lower(coalesce(option2_value, ''))
  )
  WHERE deleted_at IS NULL;

-- 4. The limits, added only if they are not there yet (so a second run is safe).
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'products_option_names_chk') THEN
    ALTER TABLE products
      ADD CONSTRAINT products_option_names_chk
      CHECK (
        (option1_name IS NULL OR char_length(option1_name) BETWEEN 1 AND 30)
        AND (option2_name IS NULL OR char_length(option2_name) BETWEEN 1 AND 30)
        AND (option2_name IS NULL OR option1_name IS NOT NULL)
      );
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'variants_option_values_chk') THEN
    ALTER TABLE product_variants
      ADD CONSTRAINT variants_option_values_chk
      CHECK (
        (option1_value IS NULL OR char_length(option1_value) BETWEEN 1 AND 30)
        AND (option2_value IS NULL OR char_length(option2_value) BETWEEN 1 AND 30)
        AND (option2_value IS NULL OR option1_value IS NOT NULL)
      );
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'variants_stock_max_chk') THEN
    ALTER TABLE product_variants
      ADD CONSTRAINT variants_stock_max_chk CHECK (stock <= 100000);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'variants_price_chk') THEN
    ALTER TABLE product_variants
      ADD CONSTRAINT variants_price_chk CHECK (price_cents IS NULL OR price_cents >= 0);
  END IF;
END $$;

COMMIT;
