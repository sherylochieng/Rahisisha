// =============================================================================
// FILE: apps/api/src/services/marketplaceSession.js   (Week 30 Day 3, marketplace data API (step 3))
// =============================================================================
//
// RELATED FILES
//   apps/api/docs/src/services/marketplaceSession.md  its own guide
//   apps/api/src/services/marketplace.service.js  calls it
//   sql/migrations/038_marketplace_read.sql  the policies that check the setting
//   sql/SCHEMA.sql  same policies (section 35)
//   apps/api/src/db/pool.js  where the connection comes from
//   apps/api/tests/isolation/marketplace.cross-tenant.test.js  proves the window closes and cannot write
//   apps/api/tests/marketplace.routes.test.js  uses it through the real API
//
// WHY THIS FILE EXISTS
//   Every database policy in Rahisisha says "only this shop's rows". The marketplace needs to read many shops at once, so it needs a safe, short-lived way to ask Postgres for the public window. This file is that way: withMarketplaceRead(work) opens ONE connection, starts a read-only transaction, switches the window on for that transaction only, runs your function, and closes everything.
//
// WHY IMPORTANT
//   It is the only door to the marketplace window. Keeping the switch in one function means there is exactly one place to audit and one place that guarantees the window closes again.
//
// DANGER
//   1. If BEGIN READ ONLY were dropped, a bug in a query could write while the window is open. Nothing visible would break; the damage would be silent.
//   2. If set_config used false instead of true, the window would stay open on that pooled connection and the next shop's request could see other shops' products. You would notice another shop's items on a shop's own dashboard (the isolation test 5 would fail).
//   3. If client.release() were skipped on an error, the pool runs dry after a few failures and the whole API freezes.
//
// WHAT IT SOLVES
//   Real life: the shop clerk opens the glass case for one customer, watches them look but not touch, and locks it again when they leave. If the clerk forgot to lock it, the next customer could take things.
//
// SYSTEM DESIGN
//   Layer: service helper (database session).
//   Buyer phone -> web page (later step) -> GET /v1/marketplace/products
//     -> publicRateLimit (brake) -> marketplace.routes -> marketplace.controller (checks input, sets cache)
//     -> marketplace.service (the SQL) -> [[ marketplaceSession ]] (opens the read-only window)
//     -> Postgres policies "marketplace_read" (migration 038) -> only listed rows come back
//   In: an async function `work(client)`. Out: whatever work returns. Must never: leave the window open, allow writes, or keep the connection.
//   Scale: one short transaction per request; the pool (not this file) limits concurrency. 1 shop or 10,000 shops costs the same.
//   Two requests at once: each borrows its own connection, and the setting is transaction-local, so they cannot see each other's window.
//   Neighbours: marketplace.service.js calls it; migration 038 defines what the window shows.
//
// SYSTEM DESIGN PRINCIPLE
//   Least privilege (read-only transaction), fail closed (transaction-local setting), resource safety (try/catch/finally always releases), single source of truth (one place opens the window), the "unit of work" pattern.
//
// RULES
//   - Always BEGIN READ ONLY first.
//   - set_config with true (local), never false.
//   - Also set app.current_tenant to an all-zero id so the normal shop lock matches nothing and never fails on an empty string.
//   - Commit on success; ROLLBACK on error and rethrow the REAL error.
//   - Always release the connection in finally.
//
// WHY IT IS USED
//   Called by every function in marketplace.service.js. Without it each query would have to repeat these five steps, and one copy would eventually be wrong.
//
// PRACTICAL EXAMPLE
//   const rows = await withMarketplaceRead(async (db) => (await db.query('SELECT name FROM products LIMIT 3')).rows);
//
// DECISIONS
//   - A helper function instead of Express middleware: the window should exist only for the few milliseconds of the query, not the whole request.
//   - Transaction-local setting instead of a second database user: no extra secrets to manage on Render/Neon.
//   - READ ONLY transaction instead of trusting the code: the database refuses writes even if someone makes a mistake later.
//
// WHERE USED
//   Used by: marketplace.service.js (3 functions). Tested by: isolation/marketplace.cross-tenant.test.js and marketplace.routes.test.js. Policies it relies on: migration 038.
//
// TRADEOFFS
//   Gain: one audited door. Cost: one extra connection checkout per marketplace request (cheap, and cached for 60 seconds by the controller). Change it when: you add a read replica; pass that pool as the `db` argument.
//
// HOW TO USE
//   1. import { withMarketplaceRead } from './marketplaceSession.js';
//   2. Put ONLY SELECTs inside work.
//   3. Return plain data (not the connection).
//   Example: export const countListed = () => withMarketplaceRead(async (db) => (await db.query('SELECT count(*)::int AS n FROM products')).rows[0].n);
//
// REUSE IN FUTURE PROJECTS
//   Example 1, a school fees app: a public "school directory". Rename the setting to app.directory, copy the function, change nothing else.
//   Example 2, a salon booking app: a public "find a stylist" page across salons. Same helper, different policies.
//   Rahisisha-specific: the NO_SHOP id and the setting name; general: BEGIN READ ONLY + local set_config + finally release.
//   Checklist: copy this file, copy the cross-tenant test, set your own setting name in the policies. First test: "window is closed again after use".
//
// WHEN SOMETHING GOES WRONG
//   Symptom: marketplace returns [] everywhere. Cause: migration 038 not applied, or the setting name differs from the policy's. Check pg_policies and the string 'app.marketplace'.
//   Symptom: "cannot execute INSERT in a read-only transaction". Cause: someone put a write inside work. Fix: move the write out.
//   Symptom: API freezes after errors. Cause: a connection was not released. Check the finally block.
//
// =============================================================================
// EXPLAINED PIECE BY PIECE
//   NO_SHOP: an all-zero id that matches no shop. withMarketplaceRead: connect -> BEGIN READ ONLY -> open window (local) -> set the no-shop lock -> run work -> COMMIT; on error ROLLBACK (ignoring a failed rollback so it cannot hide the real error) and rethrow; finally release.
// =============================================================================


// The shared connection pool: where withMarketplaceRead borrows its connection by default.
import { pool } from '../db/pool.js';

// A "shop id" that matches no shop. Inside the marketplace read we set app.current_tenant to this, so the
// normal per-shop lock can never accidentally match (and never fails on an empty value either).
// Real life: the visitor's badge says "no shop", so only the public window can be used.
const NO_SHOP = '00000000-0000-0000-0000-000000000000';

// withMarketplaceRead(work, db): runs `work(client)` inside ONE read-only transaction where the
// marketplace window is open.
//   work  an async function that receives the connection and runs SELECTs (it cannot write).
//   db    where to borrow the connection from (the shared pool; tests may pass another).
//   Returns whatever `work` returns.
// Real life: the clerk opens the glass display case for ONE customer, lets them look (not touch), and the
// case locks itself again when they leave.
export async function withMarketplaceRead(work, db = pool) {
  // Borrow one connection. Every step below must use THIS connection, because the switch belongs to it.
  const client = await db.connect();
  try {
    // READ ONLY: even a bug or an attack in `work` cannot change or delete anything.
    await client.query('BEGIN READ ONLY');
    // Open the marketplace window. `true` = only until this transaction ends (it can never leak to the
    // next user of this connection).
    await client.query("SELECT set_config('app.marketplace', 'on', true)");
    // Make sure the normal one-shop lock matches nothing (and is never an empty string).
    await client.query("SELECT set_config('app.current_tenant', $1, true)", [NO_SHOP]);
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    // Undo and pass the REAL error up (the catch hides a failed rollback so it cannot mask it).
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    // Always give the connection back, or the pool slowly runs dry and the site freezes.
    client.release();
  }
}
