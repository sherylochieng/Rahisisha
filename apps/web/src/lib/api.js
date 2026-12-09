// ═══════════════════════════════════════════════════════════
// FILE: apps/web/src/lib/api.js
// (Week 30 Day 5, Batch C1c web) ADDED: added reduceStock() and recountStock() for the two new stock endpoints (apps/api/src/routes/stock.routes.js).
// ═══════════════════════════════════════════════════════════
//
// WHY THIS FILE EXISTS
//   Every call from the website to the API goes through ONE
//   function here. It adds headers, sends the login cookie,
//   reads the answer, and turns every kind of failure into a
//   clear, friendly Error the form can show.
//
// WHY IMPORTANT
//   The forms only know "it worked" or "it threw an Error with
//   a message". If this file lets ugly messages through
//   ("Failed to fetch", "[object Object]", "Unexpected token <"),
//   users see them.
//
// DANGER (what breaks without it)
//   - API is down: the user sees "Failed to fetch".
//   - API sends { error: { message } } (products, orders): the
//     user sees "[object Object]".
//   - A proxy sends an HTML error page: res.json() crashes with
//     "Unexpected token <".
//
// WHAT IT SOLVES
//   One place that turns every failure into a friendly message,
//   so no form ever has to guess.
//
// SYSTEM DESIGN PRINCIPLE
//   "Translate errors at the boundary." Raw technical errors
//   stop here. Everything past this file gets a human message
//   plus useful extras (status, details) for the form to use.
//
// RULES (never do this)
//   1. NEVER let a raw browser or server error reach the user.
//   2. NEVER call fetch() directly in a form. Always add a method
//      here and call api.something().
//   3. NEVER remove credentials: 'include'. Without it the login
//      cookie is not sent and every protected call fails.
//   4. NEVER trust that the answer is JSON. Always parse safely.
//
// PRACTICAL EXAMPLE
//   Postgres is down. The API answers 503 with
//   { error: "We're having trouble right now..." }.
//   The login form catches an Error with exactly that text.
//   If the API itself is off, the form shows: "We couldn't
//   reach the server. Check your internet connection."
//
// DECISIONS
//   - The thrown Error carries three extras:
//       err.status  (0 = never reached the server)
//       err.details (field-by-field problems, or null)
//     so forms can show errors NEXT TO the right field.
//   - Messages for network and server problems live in two
//     constants, so wording changes in one place.
//
// WHERE YOU WILL USE THIS
//   - LoginForm.js, SignupForm.js (now)
//   - Every future form and page that talks to the API
//
// TRADEOFFS
//   + Forms stay simple.
//   - The messages are English only. Swahili can be added later
//     by swapping the two constants.
//
// HOW TO USE
//   import { api } from '../../lib/api';
//   try { await api.login({ phone, password }); }
//   catch (err) { show(err.message); }
//
// ═══════════════════════════════════════════════════════════
// EXPLAINED PIECE BY PIECE (real life + where / when / how)
// ═══════════════════════════════════════════════════════════
//
// 1. API_URL  =  THE SHOP'S ADDRESS
//    Read from .env, so changing server means changing one line.
//
// 2. try { fetch } catch  =  CALLING THE SHOP, NO ONE PICKS UP
//    If fetch itself fails, the request never arrived (no
//    internet, API off). We say so kindly.
//
// 3. res.json().catch(() => null)  =  OPENING THE PARCEL CAREFULLY
//    If the parcel holds something unexpected (HTML, empty), we
//    get null instead of a crash.
//
// 4. pickMessage  =  THE FRONT-DESK TRANSLATOR
//    It reads the API's answer in whichever shape it comes
//    (text, or { message }) and picks the right words.
//
// 5. res.ok  =  "WAS THE ANSWER A SUCCESS?"
//    true for 200-299, false for 400, 401, 404, 409, 500, 503.
//
// 6. err.status / err.details  =  NOTES STAPLED TO THE ERROR
//    status says what kind of failure. details says WHICH
//    fields were wrong.
// ═══════════════════════════════════════════════════════════

// Base URL for all API requests. Change it in .env when deploying.
const API_URL = process.env.NEXT_PUBLIC_API_URL;

// What the user reads when the request never reached the server
const NETWORK_MESSAGE =
  "We couldn't reach the server. Check your internet connection and try again.";

// What the user reads when the server itself is in trouble (5xx)
const SERVER_MESSAGE =
  "We're having trouble right now. Please try again in a moment.";

// pickMessage: finds the best human message in whatever the API sent
function pickMessage(data, status) {
  // Shape 1: { error: 'text' }  (login, signup)
  if (data && typeof data.error === 'string') return data.error;

  // Shape 2: { error: { message: 'text' } }  (products, orders, 503)
  if (data && data.error && typeof data.error.message === 'string') {
    return data.error.message;
  }

  // No usable message, but we know the server is in trouble
  if (status >= 500) return SERVER_MESSAGE;

  return 'Something went wrong';
}

// Central fetch wrapper: every API call goes through here
async function request(path, options = {}) {
  let res;

  try {
    res = await fetch(`${API_URL}${path}`, {
      headers: { 'Content-Type': 'application/json' }, // we send JSON
      credentials: 'include',                           // send the login cookie
      ...options,                                       // method, body, etc.
    });
  } catch {
    // fetch itself failed: no internet, or the API is off
    const err = new Error(NETWORK_MESSAGE);
    err.status = 0; // 0 = we never got an answer
    throw err;
  }

  // Parse safely. If the body is not JSON, data becomes null
  const data = await res.json().catch(() => null);

  if (!res.ok) {
    const err = new Error(pickMessage(data, res.status));
    err.status  = res.status;
    // details: field problems, from either error shape (or null)
    err.details = data?.details ?? data?.error?.details ?? null;
    // (Batch 4c-3b) The API's short machine word ('stale', 'duplicate', 'validation', ...).
    // The sizes form needs it to tell "someone else saved first" (stale) from "two rows are
    // the same" (duplicate), because both arrive as HTTP 409.
    err.code    = data?.error?.code ?? null;
    throw err;
  }

  return data;
}

// All API calls live here: one method per endpoint
export const api = {
  // POST /signup: create a new tenant + user + membership
  signup(body) {
    return request('/signup', {
      method: 'POST',
      body: JSON.stringify(body), // JS object -> JSON text
    });
  },

  // POST /login: verify credentials and set the auth cookie
  login(body) {
    return request('/login', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

   // GET /me: the current logged-in user and their tenant
  me() {
    return request('/me');
  },

  // POST /products: create a product for the logged-in shop (Week 29 Day 4 follow-up)
  // body = { name, priceCents, sku?, description?, status? }
  // priceCents is a whole number of cents (KES 350 -> 35000), never a decimal.
  // On a 400 the thrown error carries err.details (which box is wrong)
    createProduct(body) {
    return request('/products', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  // PATCH /products/:id: change a product (Week 30, issue #6).
  // body = any of { name, priceCents, sku, description, status }.
  // Only the fields you send are changed. A field you leave out stays as it is.
  // Real life: rubbing out one price on the board, not rewriting the whole board.
  updateProduct(id, body) {
    return request(`/products/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },

  // GET /categories: the head-office list of aisles (Week 30 Day 3, Batch 4a-2).
  // Public on the API side; sending the cookie does no harm. Answers
  // { data: [{ id, slug, name }], error: null }. Used by hooks/useCategories.js.
  // Real life: asking the information desk for the aisle map.
  listCategories() {
    return request('/categories');
  },

  // DELETE /products/:id: remove a product from the list (Week 30, issue #6).
  // The API only hides it (a "soft delete"), so past orders keep their records.
  // The API answers 204 with no body, which request() handles (it returns null).
  // Shop profile (Week 30 Day 3, Batch 4b): save the owner's business card. The page
  // loads it on the server (serverGet), so only the save lives here.
  saveShopProfile(body) {
    return request('/shop/profile', {
      method: 'PUT',
      body: JSON.stringify(body),
    });
  },

  // (Products page, step 2a) GET /products/:id/variants: a product's sizes and stock, read from the
  // browser. Answers { data: { option1_name, option2_name, variants: [...] } }. The quick stock panel
  // on the Products page reads it, changes only the numbers, and saves with saveVariants below.
  // Real life: asking the stockroom for this product's sheet before you correct a number on it.
  getVariants(productId) {
    return request(`/products/${encodeURIComponent(productId)}/variants`);
  },

  // (Batch 4c-3b) Save a product's whole sizes table in one go (PUT replaces the table).
  // Real life: handing the shop's stock sheet over the counter; the API swaps the old sheet
  // for the new one in a single step, or refuses it whole.
  saveVariants(productId, body) {
    return request(`/products/${encodeURIComponent(productId)}/variants`, {
      method: 'PUT',
      body: JSON.stringify(body),
    });
  },

  // (Week 30 Day 5, Batch C1) POST /stock/variants/:id/add: the owner received stock. body = { quantity, note? }.
  // Answers { data: { stock, movement } }. The API adds it in one step and writes the history line.
  // Real life: telling the storekeeper "10 more handbags just arrived".
  addStock(variantId, body) {
    return request(`/stock/variants/${encodeURIComponent(variantId)}/add`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  // (Week 30 Day 5, Batch C1) GET /stock/products/:id/history: a product's stock changes, newest first.
  // Answers { data: { product, items } }. Read from the browser when the owner opens History on a row.
  // Real life: opening the stock book at one product's page.
  getStockHistory(productId) {
    return request(`/stock/products/${encodeURIComponent(productId)}/history`);
  },

  // (Week 30 Day 5, Batch C1b) POST /stock/products/:id/count: the FIRST stock count of a product that has none. body = { quantity }.
  // Answers { data: { variantId, stock } }. A product that already has a count is refused (409): use addStock instead.
  // Real life: "I counted 12 cooking oils" for an item she never counted.
  countStock(productId, body) {
    return request(`/stock/products/${encodeURIComponent(productId)}/count`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  // (Week 30 Day 5, Batch C1c) POST /stock/variants/:id/reduce: take stock out. body = { quantity, reason, note? }.
  // reason is one of damaged, lost, counted_again, returned_to_supplier, other. Answers { data: { stock, movement } }.
  // Never goes below zero: asking for more than you have answers 409 "You only have N, so you cannot reduce by M".
  // Real life: "2 handbags had broken straps, take them off the count".
  reduceStock(variantId, body) {
    return request(`/stock/variants/${encodeURIComponent(variantId)}/reduce`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  // (Week 30 Day 5, Batch C1c) POST /stock/variants/:id/recount: set the total to what you counted. body = { quantity, note? }.
  // Answers { data: { stock, before, difference, movement } }; movement is null when your count equals the page (nothing to write).
  // Real life: "the page says 12 but I count 9 on the shelf".
  recountStock(variantId, body) {
    return request(`/stock/variants/${encodeURIComponent(variantId)}/recount`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  // (Feature 3) Save a product's whole photo list in one go (PUT replaces the list).
  // body = { photos: [address, address, ...] }, at most 3, the first is the cover.
  // The API checks every address belongs to this shop, keeps the cover (image_url) in step with
  // the first photo, and answers { data: { photos: [{ id, url, position }] } }.
  // On a 400 the thrown error carries err.details.photos (the reason in one short sentence).
  // Real life: handing the display board's new set of photos over the counter in one go.
  savePhotos(productId, body) {
    return request(`/products/${encodeURIComponent(productId)}/photos`, {
      method: 'PUT',
      body: JSON.stringify(body),
    });
  },

  deleteProduct(id) {
    return request(`/products/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  // (Delivery tracker) The owner's full view of one order: items, customer, delivery note,
  // delivery number, delivery fee, M-Pesa code. Answers { data: {...} }; 404 when not this shop's.
  // Real life: Amina taps an order on her list and this fills the order screen.
  getOrderDetail(id) {
    return request(`/orders/${encodeURIComponent(id)}/detail`);
  },

  // (Delivery tracker) Save the delivery fee in CENTS (KES 200 = 20000); null clears it.
  // On a 400 the thrown error carries err.details.deliveryFeeCents; 409 'order_not_open' when
  // the order is not paid/packed/sent. Real life: Amina agrees KES 200 with the customer and saves it.
  saveDeliveryFee(id, deliveryFeeCents) {
    return request(`/orders/${encodeURIComponent(id)}/delivery-fee`, {
      method: 'PATCH',
      body: JSON.stringify({ deliveryFeeCents }),
    });
  },

  // (Delivery tracker) Move the order along: 'packed', 'sent' or 'delivered'.
  // Uses the API's existing status route (PATCH /orders/:id, body { status }); the API refuses
  // jumps it does not allow (409). Real life: the "Mark as sent" button.
  // (Week 30 Day 4) Optional third argument: extra words for the SAME request, spread into the body.
  // Used for the courier typed on the Sent step: updateOrderStatus(id, 'sent', { courierName, courierRef }).
  // Called with two arguments it sends exactly { status }, as before. The API saves the courier only when moving to 'sent'.
  // (Week 31 Day 3, How customers buy) the owner confirms a till / paybill / send-money payment. body = {} or { code }.
  markOrderPaid(id, body = {}) {
    return request(`/orders/${encodeURIComponent(id)}/mark-paid`, { method: 'POST', body: JSON.stringify(body) });
  },

  updateOrderStatus(id, status, extra = {}) {
    return request(`/orders/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, ...extra }),
    });
  },

  // (Week 30 Day 4) The owner Orders screen. "query" is a ready query string such as '?paidOnly=1&view=new&limit=20'
  // (build it with toQueryString in lib/ownerOrdersView.js). Answers { data: [rows], nextCursor, error }.
  // Real life: Amina taps the "New" chip and the screen asks for exactly those orders.
  listOrders(query = '') {
    return request(`/orders${query}`);
  },

  // (Week 30 Day 4) The tally for the overview cards and chips. Answers { data: { counts, newCount, needsFeeMessage, today } }.
  getOrdersOverview() {
    return request('/orders/overview');
  },

  // (Week 30 Day 4) "The owner opened this order": clears its New label. No body. Answers { data: { openedAt } }.
  markOrderOpened(id) {
    return request(`/orders/${encodeURIComponent(id)}/opened`, { method: 'PATCH' });
  },

  // (Week 30 Day 4) "The owner opened WhatsApp for this step": the Messaged tick.
  // step is one of ask_place, fee, packed, sent, delivered, cancelled. Answers { data: { messagesSent: [...] } }.
  markMessageSent(id, step) {
    return request(`/orders/${encodeURIComponent(id)}/messages`, {
      method: 'PATCH',
      body: JSON.stringify({ step }),
    });
  },

  // (Week 31 Day 2) The Add costs quick list: save the costs you typed. items is [{ name, costCents }] (whole cents), backfill true means
  // "also fill in my past sales". Answers { data: { results: [{ name, variantsUpdated, linesFilled, futureReady }] } }.
  // Real life: you type 1200 for Floral dress and tap Save costs; 24 past sales get a cost. Guide: apps/web/docs/src/hooks/useAddCosts.md.
  saveCosts(items, backfill = false) {
    return request('/costs', {
      method: 'POST',
      body: JSON.stringify({ items, backfill }),
    });
  },
};
