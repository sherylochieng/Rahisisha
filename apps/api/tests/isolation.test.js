// =============================================================================
// isolation.test.js — Day 4: cross-tenant leak tests for EVERY tenant table
// =============================================================================
//
// WHY THIS FILE EXISTS:
// - Day 3 tested products and orders through the API. But Rahisisha has 19
//   tables that hold shop data, and most have no URL (customers, messages,
//   wallet_entries...). This file attacks ALL 19 at the database level
//   (Week 29 Day 4 added ussd_events, so the list is now 20 tables)
//
// WHY IT IS IMPORTANT:
// - Isolation is the promise the whole product stands on. One table with RLS
//   off is a data breach waiting to happen
//
// DANGER — IF THIS FILE DOES NOT EXIST:
// - Example 1: a new migration adds a table and forgets RLS. Every shop can
//   read every other shop's rows. Nothing crashes, nobody notices
// - Example 2: someone runs ALTER TABLE ... DISABLE ROW LEVEL SECURITY while
//   debugging and forgets to turn it back on
// - Example 3: wallet_entries has no URL, so no API test would ever catch a
//   leak of one shop's money records into another shop's view
//
// WHAT THIS TEST SOLVES:
// - For each tenant table, Brio tries to READ, UPDATE and DELETE a row that
//   belongs to Acme. All three must find nothing (0 rows)
// - Acme then checks her row is still there, so "0 rows" really means
//   "hidden", not "never existed"
//
// HOW IT DIFFERS FROM THE OTHER TESTS:
// - products.cross-tenant / orders.isolation: through HTTP, expect 404
// - THIS file: straight to the database, "404" becomes "0 rows"
//
// NOTHING IS LEFT BEHIND:
// - Everything runs inside ONE transaction that is ROLLED BACK at the end
//
// SYSTEM DESIGN PRINCIPLE: Trust but verify, and make forgetting impossible
// - The coverage guard fails if a new tenant table is not added here
//
// WHERE YOU WILL USE THIS IN FUTURE PROJECTS:
// - Every multi-tenant SaaS: one suite that loops over ALL tenant tables
//
// TRADEOFFS:
// + Covers every table in one place, leaves no data behind
// - Needs a seed insert per table (new table = add one entry below)
//
// HOW TO RUN:
//   cd apps/api
//   npm test -- tests/isolation.test.js
//
// UPDATE (Week 31 Day 4, Interest and visits)
//   shop_events is in TENANT_TABLES and has a seeded row, so it joins the cross-shop attack loop and the coverage guard. Nothing was removed.
// =============================================================================

// pg: PostgreSQL client, used to talk to the database directly
import pg     from 'pg';

// dotenv: loads .env so process.env.DATABASE_URL exists
import dotenv from 'dotenv';

// Load .env BEFORE we read process.env
dotenv.config();

const { Pool } = pg;

// testPool: our own pool for this test. Connects as rahisisha_user, so RLS
// applies to it, exactly as it does to the real app
const testPool = new Pool({ connectionString: process.env.DATABASE_URL });

// Every table that holds one shop's data (has tenant_id AND RLS).
// If you add a new tenant table to the database, ADD IT HERE
// (the coverage guard test below fails until you do)
const TENANT_TABLES = [
  'brand_profiles', 'content_posts', 'conversations', 'customers',
  'inventory_movements', 'memberships', 'messages', 'order_items', 'orders',
  'product_media', 'product_variants', 'products', 'stock_reservations',
  'subscriptions', 'usage_counters', 'wallet_entries',
  'whatsapp_dedupe',   // migration 024. Key is (tenant_id, message_id), no `id` column
  'daraja_configs',    // migration 025. Key is tenant_id, no `id` column
  'payment_attempts',  // migration 025. Has an `id`, so it joins the attack loop
  'ussd_events',       // migration 026. Has an `id`, so it joins the attack loop
  'notifications',     // migration 031. Has an `id`. Shops may only READ their own rows
  'shop_events',       // migration 046 (Week 31 Day 4). Has an `id`, so it joins the attack loop
];

// The attack loop below uses `WHERE id = $1`, so it only fits tables that have
// an `id` column. whatsapp_dedupe has none (its key is tenant_id + message_id),
// so it is attacked in tests/isolation/whatsapp.cross-tenant.test.js instead.
// It is still covered by BOTH coverage guards above (table exists, RLS forced).
// daraja_configs (migration 025) has none either (its key is tenant_id), so it
// is attacked in its own describe block at the bottom of THIS file.
const TABLES_WITH_ID = TENANT_TABLES.filter(
  (t) => t !== 'whatsapp_dedupe' && t !== 'daraja_configs');

// Tables that have a tenant_id but, BY DESIGN, no RLS. They are documented as
// exceptions in isolation-proof.md. audit_logs: platform admin reads all shops.
// ussd_configs (migration 023): the USSD endpoint looks up the shop by service
// code BEFORE any shop is known, so an RLS rule on app.current_tenant would hide
// every row (the same trap as login before migration 022). Service codes are
// public by nature. Do not put secrets in this table.
// whatsapp_configs (migration 024): the webhook looks the shop up by Meta's
// phone_number_id BEFORE any shop is known, so RLS would hide every row (same
// trap as ussd_configs). Its token column is stored ENCRYPTED, never plain.
const KNOWN_EXCEPTIONS = ['audit_logs', 'ussd_configs', 'whatsapp_configs'];

// Shared by all tests in this file
let client;          // ONE connection, one open transaction
let acmeTenantId;    // first tenant  (Amina)
let brioTenantId;    // second tenant (Brian, the attacker)
const ids = {};      // ids[tableName] = the id of the Acme row we seed

// asTenant: tells Postgres which shop is asking, from now on.
// `true` is correct here because a transaction is open (BEGIN below)
async function asTenant(tenantId) {
  await client.query("SELECT set_config('app.current_tenant', $1, true)", [tenantId]);
}

// one: runs an INSERT ... RETURNING id and gives back the new id
async function one(sql, params) {
  const { rows } = await client.query(sql, params);
  return rows[0].id;
}

// ─── SETUP ───────────────────────────────────────────────────────────────────
// beforeAll: runs ONCE. Opens the transaction and gives Acme one row in each
// of the 20 tables. Order matters: parents first (a product before its
// variants, a customer before its orders)
beforeAll(async () => {
  client = await testPool.connect();

  // Find two real tenants (the tenants table has no RLS)
  const t = await client.query('SELECT id FROM tenants ORDER BY created_at LIMIT 2');
  if (t.rows.length < 2) throw new Error('Need at least 2 tenants in the database.');
  acmeTenantId = t.rows[0].id;
  brioTenantId = t.rows[1].id;

  // Open the transaction. Everything below is undone at the end
  await client.query('BEGIN');

  // From here on, every INSERT happens AS ACME
  await asTenant(acmeTenantId);
  const A = acmeTenantId;
  const tag = `iso-${Date.now()}`;   // makes phone numbers unique per run

  // users has no RLS, memberships needs one
  const userId = await one(
    "INSERT INTO users (phone, name, password_hash) VALUES ($1, 'Iso Test', 'x') RETURNING id",
    [tag]
  );

  ids.products = await one(
    "INSERT INTO products (tenant_id, name, price_cents) VALUES ($1, 'iso', 100) RETURNING id", [A]);
  ids.product_variants = await one(
    'INSERT INTO product_variants (tenant_id, product_id) VALUES ($1, $2) RETURNING id',
    [A, ids.products]);
  ids.product_media = await one(
    "INSERT INTO product_media (tenant_id, product_id, original_url) VALUES ($1, $2, 'http://x') RETURNING id",
    [A, ids.products]);
  ids.customers = await one(
    'INSERT INTO customers (tenant_id, phone) VALUES ($1, $2) RETURNING id', [A, tag]);
  ids.conversations = await one(
    'INSERT INTO conversations (tenant_id, customer_id) VALUES ($1, $2) RETURNING id',
    [A, ids.customers]);
  ids.messages = await one(
    "INSERT INTO messages (tenant_id, conversation_id, direction, body, sender) VALUES ($1, $2, 'inbound', 'hi', 'customer') RETURNING id",
    [A, ids.conversations]);
  ids.stock_reservations = await one(
    "INSERT INTO stock_reservations (tenant_id, variant_id, quantity, expires_at) VALUES ($1, $2, 1, NOW() + INTERVAL '1 hour') RETURNING id",
    [A, ids.product_variants]);
  ids.inventory_movements = await one(
    "INSERT INTO inventory_movements (tenant_id, variant_id, type, quantity) VALUES ($1, $2, 'adjustment', 1) RETURNING id",
    [A, ids.product_variants]);
  ids.orders = await one(
    'INSERT INTO orders (tenant_id, customer_id, total_cents) VALUES ($1, $2, 100) RETURNING id',
    [A, ids.customers]);
  ids.order_items = await one(
    "INSERT INTO order_items (tenant_id, order_id, product_name, unit_price_cents, quantity) VALUES ($1, $2, 'iso', 100, 1) RETURNING id",
    [A, ids.orders]);
  // payment_attempts (migration 025, Week 29 Day 3): one pending attempt for
  // Acme's order. The phone is the unique tag so no real number is used.
  ids.payment_attempts = await one(
    'INSERT INTO payment_attempts (tenant_id, order_id, amount_cents, phone) VALUES ($1, $2, 100, $3) RETURNING id',
    [A, ids.orders, tag]);
  // ussd_events (migration 026, Week 29 Day 4): one USSD request for Acme.
  ids.ussd_events = await one(
    "INSERT INTO ussd_events (tenant_id, phone, body) VALUES ($1, $2, '1') RETURNING id", [A, tag]);
  // daraja_configs has no id: its key is tenant_id. Acme may already have a
  // config, so update-if-exists. Everything is undone by the ROLLBACK anyway.
  await client.query(
    `INSERT INTO daraja_configs
       (tenant_id, env, consumer_key_encrypted, consumer_secret_encrypted,
        shortcode, passkey_encrypted, callback_url)
     VALUES ($1, 'sandbox', 'x', 'x', '000000', 'x', 'http://x')
     ON CONFLICT (tenant_id) DO UPDATE SET env = EXCLUDED.env`, [A]);
  // notifications (migration 031, Week 30 Day 3, Batch 3b-1): the outbox is
  // WRITE-ONLY for head office, so to seed Acme's row we switch the admin lock on
  // for this one insert (true = only until the transaction ends) and switch it
  // off again straight after, so it cannot leak into the attacks below.
  await client.query("SELECT set_config('app.platform_admin', 'on', true)");
  ids.notifications = await one(
    "INSERT INTO notifications (tenant_id, template) VALUES ($1, 'shop.verified') RETURNING id", [A]);
  await client.query("SELECT set_config('app.platform_admin', 'off', true)");
  // shop_events (migration 046, Week 31 Day 4, Interest and visits): one visit for Acme.
  ids.shop_events = await one(
    "INSERT INTO shop_events (tenant_id, kind) VALUES ($1, 'visit') RETURNING id", [A]);
  ids.wallet_entries = await one(
    "INSERT INTO wallet_entries (tenant_id, amount_cents, reason) VALUES ($1, 100, 'sale') RETURNING id", [A]);
  ids.content_posts = await one(
    'INSERT INTO content_posts (tenant_id) VALUES ($1) RETURNING id', [A]);
  ids.usage_counters = await one(
    "INSERT INTO usage_counters (tenant_id, month) VALUES ($1, '2026-01-01') RETURNING id", [A]);
  ids.memberships = await one(
    'INSERT INTO memberships (tenant_id, user_id) VALUES ($1, $2) RETURNING id', [A, userId]);

  // brand_profiles and subscriptions allow only ONE row per shop, and Acme may
  // already have one. So: try to insert (skip if it exists), then read it back
  await client.query('INSERT INTO brand_profiles (tenant_id) VALUES ($1) ON CONFLICT DO NOTHING', [A]);
  ids.brand_profiles = (await client.query('SELECT id FROM brand_profiles LIMIT 1')).rows[0].id;
  await client.query('INSERT INTO subscriptions (tenant_id) VALUES ($1) ON CONFLICT DO NOTHING', [A]);
  ids.subscriptions = (await client.query('SELECT id FROM subscriptions LIMIT 1')).rows[0].id;
});

// afterAll: UNDO everything (ROLLBACK), then give the connection back
afterAll(async () => {
  await client.query('ROLLBACK');
  client.release();
  await testPool.end();
});

// ─── COVERAGE GUARDS ─────────────────────────────────────────────────────────

describe('Coverage guards', () => {

  // Fails if the database has a tenant table this file does not test
  test('every tenant-owned table is covered by this suite', async () => {
    const { rows } = await client.query(`
      SELECT c.relname FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public' AND c.relkind = 'r'
        AND EXISTS (SELECT 1 FROM information_schema.columns k
                    WHERE k.table_schema = 'public'
                      AND k.table_name = c.relname
                      AND k.column_name = 'tenant_id')
      ORDER BY c.relname`);
    const found = rows.map((r) => r.relname).filter((n) => !KNOWN_EXCEPTIONS.includes(n));
    expect(found).toEqual([...TENANT_TABLES].sort());
  });

  // Fails if any covered table has RLS off, or not forced
  test('RLS is enabled AND forced on every covered table', async () => {
    const { rows } = await client.query(
      `SELECT relname, relrowsecurity, relforcerowsecurity FROM pg_class
       WHERE relname = ANY($1) AND relkind = 'r'`, [TENANT_TABLES]);
    expect(rows.length).toBe(TENANT_TABLES.length);
    for (const r of rows) {
      expect({ table: r.relname, rls: r.relrowsecurity, forced: r.relforcerowsecurity })
        .toEqual({ table: r.relname, rls: true, forced: true });
    }
  });
});

// ─── THE ATTACKS: same 3 checks for EVERY table ──────────────────────────────
// Table names come from OUR constant list (never from a user), so putting
// them into the SQL text is safe here

describe.each(TABLES_WITH_ID)('Isolation — %s', (table) => {

  // ATTACK 1 (READ): Brio asks for Acme's row by its id
  test('Brio cannot READ an Acme row by id', async () => {
    await asTenant(brioTenantId);
    const { rows } = await client.query(
      `SELECT id FROM ${table} WHERE id = $1`, [ids[table]]);
    expect(rows.length).toBe(0);
  });

  // ATTACK 2 (UPDATE): Brio tries to change Acme's row.
  // "SET tenant_id = tenant_id" changes nothing, but it still has to FIND
  // the row first, so it works for every table with no table-specific column
  test('Brio cannot UPDATE an Acme row by id', async () => {
    await asTenant(brioTenantId);
    const res = await client.query(
      `UPDATE ${table} SET tenant_id = tenant_id WHERE id = $1`, [ids[table]]);
    expect(res.rowCount).toBe(0);
  });

  // ATTACK 3 (DELETE): Brio tries to delete Acme's row
  test('Brio cannot DELETE an Acme row by id', async () => {
    await asTenant(brioTenantId);
    const res = await client.query(
      `DELETE FROM ${table} WHERE id = $1`, [ids[table]]);
    expect(res.rowCount).toBe(0);
  });

  // CONTROL: Acme looks again. The row must still exist and be hers.
  // Without this, "0 rows" above could just mean "the row never existed"
  test('Acme still sees her own row afterwards', async () => {
    await asTenant(acmeTenantId);
    const { rows } = await client.query(
      `SELECT id FROM ${table} WHERE id = $1`, [ids[table]]);
    expect(rows.length).toBe(1);
  });
});

// --- daraja_configs: the same attacks, but by tenant_id (it has no id) -------
// WHY a separate block: the loop above uses WHERE id = $1, and this table's
// key is tenant_id. These checks hold the SHOP'S PAYMENT KEYS (encrypted),
// so they are worth their own proof.
describe('Isolation - daraja_configs (no id column)', () => {

  // ATTACK 1 (READ): Brio asks for Acme's config by Acme's shop id
  test('Brio cannot READ Acme daraja_configs', async () => {
    await asTenant(brioTenantId);
    const { rows } = await client.query(
      'SELECT tenant_id FROM daraja_configs WHERE tenant_id = $1', [acmeTenantId]);
    expect(rows.length).toBe(0);
  });

  // ATTACK 2 (UPDATE): Brio tries to change Acme's config
  test('Brio cannot UPDATE Acme daraja_configs', async () => {
    await asTenant(brioTenantId);
    const res = await client.query(
      "UPDATE daraja_configs SET env = 'production' WHERE tenant_id = $1", [acmeTenantId]);
    expect(res.rowCount).toBe(0);
  });

  // ATTACK 3 (DELETE): Brio tries to delete Acme's config
  test('Brio cannot DELETE Acme daraja_configs', async () => {
    await asTenant(brioTenantId);
    const res = await client.query(
      'DELETE FROM daraja_configs WHERE tenant_id = $1', [acmeTenantId]);
    expect(res.rowCount).toBe(0);
  });

  // ATTACK 4 (WRITE FOR ANOTHER SHOP): Brio tries to plant a config FOR Acme.
  // The database must refuse (WITH CHECK). A refused statement would abort the
  // whole test transaction, so we wrap it in a SAVEPOINT and roll back to it
  test('Brio cannot INSERT a daraja_configs row for Acme', async () => {
    await asTenant(brioTenantId);
    await client.query('SAVEPOINT before_attack');
    let refused = false;
    try {
      await client.query(
        `INSERT INTO daraja_configs
           (tenant_id, env, consumer_key_encrypted, consumer_secret_encrypted,
            shortcode, passkey_encrypted, callback_url)
         VALUES ($1, 'sandbox', 'x', 'x', '000000', 'x', 'http://x')`, [acmeTenantId]);
    } catch (err) {
      refused = true;
    }
    await client.query('ROLLBACK TO SAVEPOINT before_attack');
    expect(refused).toBe(true);
  });

  // CONTROL: Acme still sees her own config. Without this, "0 rows" above
  // could just mean the row never existed
  test('Acme still sees her own daraja_configs afterwards', async () => {
    await asTenant(acmeTenantId);
    const { rows } = await client.query(
      'SELECT tenant_id FROM daraja_configs WHERE tenant_id = $1', [acmeTenantId]);
    expect(rows.length).toBe(1);
  });
});

// --- ussd_events: can Brio plant a USSD row INSIDE Acme's inbox? -------------
// The loop above proves Brio cannot read, change or delete Acme's row. This
// block adds the WRITE attack: the inbox shows these rows to the shop owner,
// so a planted row would put fake "customer messages" in Acme's inbox.
describe('Isolation - ussd_events (write for another shop)', () => {
  test('Brio cannot INSERT a ussd_events row for Acme', async () => {
    await asTenant(brioTenantId);
    await client.query('SAVEPOINT before_ussd_attack');
    let refused = false;
    try {
      await client.query(
        "INSERT INTO ussd_events (tenant_id, phone, body) VALUES ($1, 'x', 'planted')",
        [acmeTenantId]);
    } catch (err) {
      refused = true;
    }
    await client.query('ROLLBACK TO SAVEPOINT before_ussd_attack');
    expect(refused).toBe(true);
  });
});

// --- notifications: can Brio plant a message FOR Acme's shop? ----------------
// The loop above proves Brio cannot read, change or delete Acme's row. This
// block adds the WRITE attack: a planted row would make the worker send a
// real WhatsApp to Acme's owner in the platform's name. Shops have NO write
// policy on this table, so even writing for their OWN shop must be refused.
describe('Isolation - notifications (shops cannot write)', () => {
  test('Brio cannot INSERT a notifications row for Acme', async () => {
    await asTenant(brioTenantId);
    await client.query('SAVEPOINT before_notice_attack');
    let refused = false;
    try {
      await client.query(
        "INSERT INTO notifications (tenant_id, template) VALUES ($1, 'shop.verified')",
        [acmeTenantId]);
    } catch (err) {
      refused = true;
    }
    await client.query('ROLLBACK TO SAVEPOINT before_notice_attack');
    expect(refused).toBe(true);
  });

  test('Acme cannot INSERT a notifications row even for her own shop', async () => {
    await asTenant(acmeTenantId);
    await client.query('SAVEPOINT before_own_notice');
    let refused = false;
    try {
      await client.query(
        "INSERT INTO notifications (tenant_id, template) VALUES ($1, 'shop.verified')",
        [acmeTenantId]);
    } catch (err) {
      refused = true;
    }
    await client.query('ROLLBACK TO SAVEPOINT before_own_notice');
    expect(refused).toBe(true);
  });
});
