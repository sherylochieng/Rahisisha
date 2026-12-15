// =============================================================================
// app.js — The Express application (NO server start here)
// =============================================================================
//
// WHY THIS FILE EXISTS (System Design: Separation of Concerns)
// ------------------------------------------------------------
// In a production backend, the app (what it does) and the server
// (the thing that listens on a port) are TWO different things.
//
// app.js  = the kitchen   → builds the food (middleware, routes, logic)
// index.js = the dining room → opens the restaurant (starts listening)
// tests    = the taste test  → tests food in the kitchen, no customers needed
//
// If app.listen() were in this file, every test that imports this file
// would start a real server on port 3000 — causing port conflicts and crashes.
// By exporting app WITHOUT calling listen(), tests can import it safely.
//
// WILL YOU USE THIS PATTERN IN FUTURE PROJECTS?
// Yes — always. Every professional Node.js/Express project separates
// app creation from server startup. It is a standard industry pattern.
// =============================================================================

import express      from 'express';
import cors         from 'cors';
import helmet       from 'helmet';
import cookieParser from 'cookie-parser';
import dotenv       from 'dotenv';

import authRouter     from './routes/auth/auth.js';
import productsRouter from './routes/products.routes.js';
import variantsRouter from './routes/variants.routes.js';
import photosRouter from './routes/photos.routes.js';
import ordersRouter   from './routes/orders.routes.js';
import dashboardRouter from './routes/dashboard.routes.js';
import salesRouter from './routes/sales.routes.js'; // (Day 5) the Sales page
import todayRouter from './routes/today.routes.js'; // (Week 31 Day 1) the Needs you today page
import stockRouter from './routes/stock.routes.js'; // (Day 5, Batch C1) the Stock page
import costsRouter from './routes/costs.routes.js'; // (Week 31 Day 2) the Add costs quick list
import reportsRouter from './routes/reports.routes.js'; // (Week 31 Day 2) the Reports (Stock report)
import customersRouter from './routes/customers.routes.js'; // (Week 31 Day 2) the owner's Customers page
import setupRouter from './routes/setup.routes.js'; // (Week 31 Day 2) the setup checklist
import buyingRouter from './routes/buying.routes.js'; // (Week 31 Day 3) how customers buy (Order now, Ask on WhatsApp, Call shop)
import paymentsRouter from './routes/payments.routes.js'; // (Week 31 Day 3) paid orders with method and who confirmed
import tenantsRouter from './routes/tenants.routes.js';
import { requireAuth } from './middleware/requireAuth.js';
import { withTenant }  from './middleware/withTenant.js';
import { isDatabaseDown } from './utils/dbDown.js';
import { corsOrigin } from './utils/allowedOrigin.js';
import { resolveUssdTenant } from './middleware/resolveUssdTenant.js';
import ussdRouter from './routes/ussd.routes.js';
import whatsappRouter from './routes/whatsapp.routes.js';
import mpesaRouter from './routes/mpesa.routes.js';
import inboxRouter from './routes/inbox.routes.js';
import walletRouter from './routes/wallet.routes.js';
import storefrontRouter from './routes/storefront.routes.js';
import checkoutRouter from './routes/checkout.routes.js';
import { resolveShopBySlug } from './middleware/resolveShopBySlug.js';
import adminAuthRouter from './routes/adminAuth.routes.js';
import adminShopsRouter from './routes/adminShops.routes.js';
import adminStatsRouter from './routes/adminStats.routes.js';
import adminNotificationsRouter from './routes/adminNotifications.routes.js';
import categoriesRouter from './routes/categories.routes.js';
import shopProfileRouter from './routes/shopProfile.routes.js';
import { blockWritesWhenSuspended } from './middleware/blockWritesWhenSuspended.js';
import uploadsRouter from './routes/uploads.routes.js';
// (Week 30 Day 3, marketplace data API) the public marketplace: read-only, no login, rate limited
import marketplaceRouter from './routes/marketplace.routes.js';
import { createPublicRateLimit } from './middleware/publicRateLimit.js';
// (Week 31 Day 5, plans) the owner's My plan screen: the plan, what it allows and how much is used (read-only)
import planRouter from './routes/plan.routes.js';


// Load .env variables (DATABASE_URL, JWT_SECRET, etc.) into process.env
// Must be called before any code that reads process.env
dotenv.config();

const app = express();

// TRUST_PROXY = how many proxy "doors" in front of us we believe (Render has some).
// Unset or 0 = believe none (laptop, tests). Without this on Render, req.ip is
// Render's own address for EVERY visitor, so the admin login brake counts all
// attackers as one person and every audit receipt records the wrong address.
// Never use `true`: that lets a visitor fake their own address.
const trustProxyHops = Number.parseInt(process.env.TRUST_PROXY ?? '0', 10);
if (Number.isInteger(trustProxyHops) && trustProxyHops > 0) {
  app.set('trust proxy', trustProxyHops);
}

// ── Security & Parsing Middleware ─────────────────────────────────────────────
// helmet()      → sets secure HTTP headers (prevents common web attacks)
// express.json()→ parses incoming JSON request bodies into req.body
// cookieParser()→ parses cookies so we can read the JWT auth cookie
app.use(helmet());
app.use(express.json());
app.use(cookieParser());


// cors() → decides which websites may call this API with the login cookie.
// credentials: true is required when the frontend sends cookies with requests
//
// BEFORE (Task 8): origin was ONE fixed address:
//   origin: process.env.WEB_ORIGIN || 'http://localhost:3001',
//   Online, every shop has its own address (mama-mboga.rahisishabiashara.com),
//   so the browser blocked every shop's calls.
//
// AFTER (Task 8): a RULE decides. It allows WEB_ORIGIN (as before) and the
//   main domain plus every address under ROOT_DOMAIN. See utils/allowedOrigin.js.
//   On a laptop with no ROOT_DOMAIN, only WEB_ORIGIN works, exactly like before.
app.use(cors({
  origin: corsOrigin,
  credentials: true,
}));

// Africa's Talking sends USSD requests as FORM data (not JSON).
// Without this line, req.body is empty and every call says "Service unavailable".
app.use(express.urlencoded({ extended: false }));


// ── Routes ────────────────────────────────────────────────────────────────────

// Auth routes (login, register) — PUBLIC, no authentication needed
app.use('/v1', authRouter);

// Categories (Week 30 Day 3, Batch 4a-1) — PUBLIC, read-only. The same short list for
// everyone: the product form, the shop page and (later) the marketplace read it.
app.use('/v1/categories', categoriesRouter);

// Marketplace (Week 30 Day 3) — PUBLIC, read-only. Products from every shop that opted in, found through a
// read-only database window (services/marketplaceSession.js). The only guard here is a request limiter
// (120 per minute per address), because anyone on the internet can call it.
app.use('/v1/marketplace', createPublicRateLimit(), marketplaceRouter);

// Product routes — PROTECTED
// requireAuth: checks the JWT cookie, sets req.userId, req.tenantId, req.role
// withTenant:  opens a scoped DB connection with RLS set to this tenant
// This double guard means a request with no token or wrong tenant NEVER
// reaches the controller — it is rejected before any business logic runs
// Sizes and stock of one product (Batch 4c-1). Mounted first: its address is longer.
app.use('/v1/products/:productId/variants', requireAuth, withTenant, blockWritesWhenSuspended, variantsRouter);
// Photos of one product, up to 3 (Feature 3). Mounted before /v1/products for the same reason.
app.use('/v1/products/:productId/photos', requireAuth, withTenant, blockWritesWhenSuspended, photosRouter);
app.use('/v1/products', requireAuth, withTenant, blockWritesWhenSuspended, productsRouter);

// Shop profile (Week 30 Day 3, Batch 4b) — the owner's business card: town, one-line
// description, WhatsApp number, hours, delivery areas and the marketplace switch.
// Same double guard as products: login + a connection locked to the owner's shop.
app.use('/v1/shop/profile', requireAuth, withTenant, blockWritesWhenSuspended, shopProfileRouter);

// Photo permit: login required (requireAuth). No withTenant, because this route
// never touches the database. It only signs a permit for the shop in the cookie.
app.use('/v1/uploads', requireAuth, blockWritesWhenSuspended, uploadsRouter);

// Order routes — same double guard as products
app.use('/v1/orders', requireAuth, withTenant, blockWritesWhenSuspended, ordersRouter);

// Dashboard route: same double guard as products and orders.
// requireAuth checks the login cookie, withTenant gives us the shop-scoped
// database connection (req.db). The controller never sees a request that
// skipped either one
app.use('/v1/dashboard', requireAuth, withTenant, dashboardRouter);
app.use('/v1/sales', requireAuth, withTenant, salesRouter); // (Day 5) the owner's Sales page
app.use('/v1/today', requireAuth, withTenant, todayRouter); // (Week 31 Day 1) the owner's Needs you today page
app.use('/v1/plan', requireAuth, withTenant, planRouter); // (Week 31 Day 5, plans) the owner's My plan screen (read-only)
// (Day 5, Batch C1) the owner's Stock page: list, Add stock, history. Writes are blocked while a shop is suspended.
app.use('/v1/stock', requireAuth, withTenant, blockWritesWhenSuspended, stockRouter);
app.use('/v1/costs', requireAuth, withTenant, blockWritesWhenSuspended, costsRouter); // (Week 31 Day 2) the owner's Add costs quick list
app.use('/v1/reports', requireAuth, withTenant, reportsRouter); // (Week 31 Day 2) the owner's Reports (read only)
app.use('/v1/customers', requireAuth, withTenant, customersRouter); // (Week 31 Day 2) the owner's Customers page (read only)
app.use('/v1/buying', requireAuth, withTenant, blockWritesWhenSuspended, buyingRouter); // (Week 31 Day 3) how customers buy
app.use('/v1/payments', requireAuth, withTenant, paymentsRouter); // (Week 31 Day 3) paid orders: method and who confirmed (read-only)
app.use('/v1/setup', requireAuth, withTenant, blockWritesWhenSuspended, setupRouter); // (Week 31 Day 2) the setup checklist (steps, payment choice, link shared)

// Inbox route (Week 29 Day 4): WhatsApp + USSD in one list. Same double guard.
app.use('/v1/inbox', requireAuth, withTenant, blockWritesWhenSuspended, inboxRouter);

// Wallet entries (Week 29 Day 4): read-only list for the Payments page.
app.use('/v1/wallet', requireAuth, withTenant, walletRouter);

// Tenants lookup: PUBLIC on purpose. No requireAuth, no withTenant.
// The website's gate guard (proxy.js) calls this BEFORE anyone is logged in,
// to turn an address word (skirt-shirt) into a shop. It only returns the
// shop's id, name and slug. Never add private routes to this router
app.use('/v1/tenants', tenantsRouter);



// Storefront (follow-up to Week 29 Day 4): the PUBLIC shop page's data.
// PUBLIC on purpose: a customer has no login cookie. Same "stamp, then lock"
// pattern as USSD: resolveShopBySlug finds the shop from the address word and
// stamps req.tenantId, then withTenant locks the database to that shop.
// storefrontRouter (the shop window) is read-only. checkoutRouter (the till) is
// the ONLY router here that writes: checkout, pay, status, delivery note.
app.use('/v1/storefront/:slug', resolveShopBySlug, withTenant, storefrontRouter, checkoutRouter);


// Look, do not touch (Week 30 Day 3): while a shop is suspended its owner may sign in and
// READ, but blockWritesWhenSuspended refuses every write (POST, PATCH, DELETE) on the
// owner routes below. Reads and the public doors are not affected.
// Platform admin sign-in door (Week 30). Separate from shop owners: its own cookie,
// its own guard (requirePlatformAdmin inside the router), and NO withTenant.
app.use('/v1/admin/auth', adminAuthRouter);

// Platform admin shop powers (Week 30 Day 3, Batch 1): list, open, suspend, reinstate,
// verify, un-verify. The admin guard is applied INSIDE the router (router.use), so no
// route in it can forget it. NO withTenant: the admin works across shops under the
// admin lock that the service opens.
app.use('/v1/admin/shops', adminShopsRouter);

// Platform admin overview numbers (Week 30 Day 3, Batch 3a): counts of shops, nothing else.
// The admin guard is applied INSIDE the router, like the shops router above.
app.use('/v1/admin/stats', adminStatsRouter);

// Platform admin notifications window (Week 30 Day 3, Batch 3b-2b): read-only list of the
// outbox (queued, sent, failed) and its counts. No phone numbers or message text.
// The admin guard is applied INSIDE the router, like the routers above.
app.use('/v1/admin/notifications', adminNotificationsRouter);

// USSD: PUBLIC on purpose. No requireAuth, because a phone has no login cookie.
// Instead the guard resolveUssdTenant finds the shop from the service code,
// then withTenant locks the database to that shop (same "stamp, then lock"
// pattern as /v1/products). Order matters: guard first, then lock.
app.use('/ussd', resolveUssdTenant, withTenant, ussdRouter);


// WhatsApp webhook: PUBLIC on purpose. Meta's servers have no login cookie.
// The guard and the RLS lock are inside whatsapp.routes.js, on the POST door
// only (the GET verify handshake runs before any shop is known).
// Must stay ABOVE the 404 catch-all at the bottom of this file.
app.use('/webhooks/whatsapp', whatsappRouter);



// M-Pesa (Daraja) callback: PUBLIC on purpose. Safaricom has no login cookie.
// The guard, the shop lock and the handler are wired inside mpesa.routes.js
// (guard first, lock second, handler last). It is the ONLY place that may
// mark an order paid and credit a wallet.
// Must stay ABOVE the 404 catch-all at the bottom of this file.
app.use('/callbacks/mpesa', mpesaRouter);



// ── Health Check ──────────────────────────────────────────────────────────────
// Used by monitoring tools (and your tests) to confirm the server is alive
// Returns: { status: 'ok' }
app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

// Export the configured app — no listen() call here.
// index.js calls listen() for the real server.
// Test files import this directly and use supertest to send fake requests.

// ── Error Handler ─────────────────────────────────────────────────────────────
// WHAT: the "manager". Every error passed with next(err) ends up here
// WHY:  without it, errors in async controllers vanish, the request hangs, and
//       the database connection is never released
// RULE: it must come AFTER all routes, because Express runs middleware in order
//       and an error handler only catches errors from things above it.
//       It must have exactly 4 parameters, or Express won't treat it as one



// ── Not Found Handler (catch-all) ─────────────────────────────────────────────
// FILE: apps/api/src/app.js
//
// WHY THIS EXISTS:
// - Every error our API sends is JSON in the same shape:
//     { data: null, error: { code, message } }
//   But when a URL matches NO route (a typo like /v1/prodcuts), Express answers
//   by itself with a plain HTML page: "Cannot GET /v1/prodcuts".
// - The website calls res.json() on every reply. HTML makes it crash with a
//   confusing "Unexpected token <" instead of showing a clean message.
//
// REAL LIFE: a restaurant that always answers in one language. A guest asks for
//   a table that does not exist. Without this handler, a stranger answers in
//   another language. With it, the same waiter says "no such table" politely.
//
// RULES:
// - It MUST come AFTER every route (Express runs middleware top to bottom, so
//   if it were above them it would swallow real requests)
// - It MUST come BEFORE the error handler below
// - Use app.use with NO path: it matches every method and every URL that no
//   route above has answered
//
// DECISIONS:
// - Status 404 and code 'not_found': same style as our other error codes
//   (validation, service_unavailable, internal)
// - The message does NOT repeat the URL back. Echoing user input in an error
//   is a small security smell (it can be abused to show fake text)
//
// EXAMPLE:
//   GET /v1/anything  ->  404  { "data": null,
//                                "error": { "code": "not_found",
//                                           "message": "Route not found" } }
app.use((_req, res) => {
  res.status(404).json({
    data: null,
    error: { code: 'not_found', message: 'Route not found' },
  });
});

app.use((err, req, res, next) => {
  // If a response was already started, we can't send another. Let Express
  // close the connection
  if (res.headersSent) return next(err);

  // Postgres error 22P02 = "invalid text representation".
  // It happens when someone sends a malformed ID like /v1/orders/not-a-uuid.
  // That is the caller's mistake, so we answer 400, not 500
  if (err.code === '22P02') {
    return res.status(400).json({
      data: null,
      error: { 
         code: 'validation',
         message: 'Request validation failed',
         details: { id: 'must be a valid UUID' },
        },
    });
  }

    // DATABASE DOWN (503).
  // WHAT: Postgres is off, restarting, full, or unreachable.
  // WHY 503, not 500: 500 means "our code has a bug". 503 means
  //   "the service is temporarily unavailable, try again". Browsers,
  //   monitors and load balancers treat the two very differently.
  // WHY a friendly message: the user should not see a vague
  //   "Something went wrong" or a raw database error.
  // Retry-After: 10 tells the caller "try again in about 10 seconds".
  // We log ONLY the short code or message, not the whole error, so a
  //   long outage does not flood the log with giant stack traces.
  if (isDatabaseDown(err)) {
    console.error('Database unavailable:', err.code || err.message);
    res.set('Retry-After', '10');
    return res.status(503).json({
      data: null,
      error: {
        code: 'service_unavailable',
        message: "We're having trouble right now. Please try again in a moment.",
      },
    });
  }

  // Anything else is our fault. Log the real error for us, but send the caller
  // a generic message (never leak database details to the outside)
  console.error(err);
  res.status(500).json({
    data: null,
    error: { code: 'internal', message: 'Something went wrong' },
  });
});

export default app;


//NOTES


// =============================================================================
// app.js — Express app setup, exported for both server and tests
// =============================================================================
//
// WHY THIS FILE EXISTS:
// - Splits Express app creation from server startup (app.listen)
// - app.js = kitchen (builds the app), index.js = dining room (starts server)
// - Tests import app.js directly without triggering a port conflict
//
// SYSTEM DESIGN PRINCIPLE: Separation of Concerns
// - One file does ONE thing
// - app.js configures middleware and routes, nothing else
// - This is standard in every professional Node.js/Express codebase
//
// WHERE YOU WILL USE THIS IN FUTURE PROJECTS:
// - Every Express API you ever build — always separate app from listen
// - Serverless deployments (AWS Lambda, Vercel) import app without listen
// - Integration testing with supertest always needs this pattern
// - Microservices — each service exports its app the same way
//
// TRADEOFFS:
// + Tests can run without port conflicts
// + App logic is reusable and importable
// + Easier to test middleware and routes in isolation
// - One extra file to maintain (very small tradeoff)
// - Developers new to the pattern may look for listen() in app.js and not find it
//
// =============================================================================