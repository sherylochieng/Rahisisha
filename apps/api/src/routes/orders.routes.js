// =============================================================
// orders.routes.js
// Maps HTTP methods + URLs to order controller functions.
//
// One job: wiring. No logic here.
// =============================================================
//
// FILE: apps/api/src/routes/orders.routes.js
//
// WHY THIS FILE EXISTS
//   It is the "switchboard" for everything under /v1/orders. It says:
//   "a GET on /v1/orders goes to listOrders, a POST on /v1/orders/:id/pay
//   goes to payOrder", and so on. The controllers hold the real work; this
//   file only connects a URL to the right function.
//
// WHY IMPORTANT
//   One place to see every order URL the API offers. If a URL is not
//   listed here, it does not exist (it falls through to the JSON 404).
//   Real life: the directory board in a building lobby. It does not do the
//   work in any office, it only tells you which door to knock on.
//
// DANGER
//   - Every route here is mounted in app.js as
//       app.use('/v1/orders', requireAuth, withTenant, ordersRouter)
//     so by the time a request reaches this file the person is logged in and
//     the database is locked to their shop. Never mount this router anywhere
//     else without those two guards.
//   - Every async controller MUST be wrapped in asyncHandler (Express 4 does
//     not catch errors thrown inside async functions; the request would hang
//     and the database connection would never be given back).
//   - Put no logic and no SQL in this file. That belongs in controllers.
//
// WHAT IT SOLVES
//   Keeps URLs and logic separate, so you can read all order URLs in 20
//   seconds and change a controller without touching the URL list.
//
// SYSTEM DESIGN PRINCIPLE
//   Separation of concerns: routes decide WHERE a request goes, controllers
//   decide WHAT happens. Guards (login, shop lock) are applied once, in
//   app.js, instead of being repeated on every route.
//
// RULES
//   1. No logic here, only wiring.
//   2. Wrap every async controller in asyncHandler().
//   3. List the most specific URLs deliberately: '/:id/pay' is a different
//      path from '/:id', so the two do not clash.
//   4. Do not add auth checks here; app.js already applied them.
//
// PRACTICAL EXAMPLE
//   POST /v1/orders/9f1c.../pay
//     -> requireAuth (who are you?) -> withTenant (lock to Amina's shop)
//     -> this file matches '/:id/pay' -> payOrder() in payments.controller.js
//
// DECISIONS (and WHY)
//   - The pay route lives here (under /v1/orders/:id) because paying is
//     something you do TO an order, so the URL reads naturally. Its logic
//     is in payments.controller.js, not orders.controller.js, to keep money
//     code in one small file that is easy to audit.
//   - payOrder is a POST (it changes state: it creates a payment attempt),
//     never a GET.
//
// WHERE USED
//   app.js mounts it at /v1/orders. The dashboard and any future Pay button
//   call these URLs.
//
// TRADEOFFS
//   + Tiny and obvious.
//   - Adding a route means touching two files (this one and a controller).
//
// HOW TO USE (add a new order URL)
//   1. Write the handler in a controller and export it.
//   2. Import it below and add:  router.<method>('/path', asyncHandler(handler));
//   3. Update apps/api/docs/INDEX.md (endpoints table).
//
// THE ROUTES IN THIS FILE
//   GET    /v1/orders           list orders (cursor pagination)
//   POST   /v1/orders           create an order (inside a transaction)
//   GET    /v1/orders/:id       fetch one order
//   PATCH  /v1/orders/:id       change status only (state machine)
//   POST   /v1/orders/:id/pay   start an M-Pesa STK push (Week 29 Day 3)
//   GET    /v1/orders/:id/detail        one-order screen for the owner (Week 30 Day 3)
//   PATCH  /v1/orders/:id/delivery-fee  set or clear the delivery fee (Week 30 Day 3)
//   GET    /v1/orders/overview          numbers for the overview cards and status chips (Week 30 Day 4)
//   PATCH  /v1/orders/:id/opened        "the owner opened this order": clears its New label (Week 30 Day 4)
//   PATCH  /v1/orders/:id/messages      "the owner sent this WhatsApp step": the Messaged tick (Week 30 Day 4)
//   (Week 30 Day 4) GET /v1/orders also accepts ?status ?view ?q ?sort ?paidOnly; PATCH /v1/orders/:id also accepts courierName and courierRef when moving to sent.

// Router: Express's mini-app for a group of related URLs.
import { Router } from 'express';

// The order handlers (the real work lives in orders.controller.js).
import {
  listOrders,
  createOrder,
  getOrder,
  updateOrderStatus,
} from '../controllers/orders.controller.js';

// (Week 30 Day 3) The owner's one-order screen and the delivery fee. They live in their own controller file.
import { getOrderDetail, saveDeliveryFee } from '../controllers/orderDelivery.controller.js';

// (Week 30 Day 4) The owner Orders screen's overview numbers, "opened" and "message sent" ticks. Their own controller file.
import { getOrdersOverview, markOrderOpened, markMessageSent } from '../controllers/ownerOrders.controller.js';

// payOrder: starts a payment for one order (Week 29 Day 3).
// It lives in its own file so all money-starting code is in one place.
import { payOrder } from '../controllers/payments.controller.js';

// (Week 31 Day 3) The owner's "Mark as paid" for a payment made by hand.
import { markPaid } from '../controllers/ownerPayment.controller.js';

// asyncHandler: wraps a handler so a thrown error reaches the central error
// handler instead of hanging the request.
import { asyncHandler } from '../middleware/asyncHandler.js';

// A new router. app.js attaches it under /v1/orders, so '/' below means
// /v1/orders and '/:id' means /v1/orders/<some order id>.
const router = Router();

// GET  /v1/orders     → list orders (paginated)
// POST /v1/orders     → create a new order
router.get('/', asyncHandler(listOrders));
router.post('/', asyncHandler(createOrder));

// (Week 30 Day 4) GET /v1/orders/overview MUST be listed BEFORE '/:id'. Express reads routes top to bottom, and '/:id' would
// otherwise treat the word "overview" as an order id and fail with a database error. Real life: the sign "Reception" must hang
// above the generic "Room number ..." sign, or visitors are sent to a room called Reception.
router.get('/overview', asyncHandler(getOrdersOverview));

// GET   /v1/orders/:id         → fetch one order
   // PATCH /v1/orders/:id         → update status only (state machine)..removed nt compatible with assifgnmnt
router.get('/:id', asyncHandler(getOrder));
router.patch('/:id', asyncHandler(updateOrderStatus));

// POST /v1/orders/:id/pay      → start an M-Pesa STK push for this order (Week 29 Day 3)
// Only STARTS the payment. The callback (Task 3) finishes it.
router.post('/:id/pay', asyncHandler(payOrder));

// (Week 31 Day 3) POST /v1/orders/:id/mark-paid -> the owner confirms a payment made to the shop's own till, paybill or number
router.post('/:id/mark-paid', asyncHandler(markPaid));

// (Week 30 Day 3) GET   /v1/orders/:id/detail        -> everything the owner needs on one order (items, customer, delivery number, fee)
//                  PATCH /v1/orders/:id/delivery-fee  -> set or clear the delivery fee (paid, packed or sent orders only)
router.get('/:id/detail', asyncHandler(getOrderDetail));
router.patch('/:id/delivery-fee', asyncHandler(saveDeliveryFee));

// (Week 30 Day 4) PATCH /v1/orders/:id/opened    -> the owner opened this order (its New label goes away)
//                  PATCH /v1/orders/:id/messages  -> the owner opened WhatsApp for one step (the Messaged tick), body { step }
router.patch('/:id/opened', asyncHandler(markOrderOpened));
router.patch('/:id/messages', asyncHandler(markMessageSent));

// Hand the router to app.js.
export default router;