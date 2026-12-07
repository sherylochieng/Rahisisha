/**
 * FILE: apps/api/src/routes/customers.routes.js   (Week 31 Day 2, Customers page)
 *
 * RELATED FILES:
 *  - apps/api/docs/src/routes/customers.routes.md : the guide for this file.
 *  - apps/api/src/controllers/customers.controller.js : listCustomers and getCustomer.
 *  - apps/api/src/app.js : mounts this router at /v1/customers behind requireAuth and withTenant.
 *  - apps/api/src/routes/reports.routes.js : the sibling this one is modelled on.
 *
 * WHY THIS FILE EXISTS: one home for the customers URLs.
 * WHY IMPORTANT: the safety lives in the mount line; this file stays a plain list.
 * DANGER: mounted without requireAuth and withTenant, anyone could read a shop's customers and phones. The isolation test (401) protects it.
 * WHAT IT SOLVES: GET /v1/customers and GET /v1/customers/:id.
 * SYSTEM DESIGN: layer = route. app.js (requireAuth, withTenant) -> [customers.routes] -> controller. Principle: separation of concerns, defence in depth.
 * RULES: read only; asyncHandler so a thrown error becomes a normal error reply.
 * HOW TO USE: app.use('/v1/customers', requireAuth, withTenant, customersRouter);
 * REUSE IN FUTURE PROJECTS: any app with a list and a detail: one router, two lines.
 * WHEN SOMETHING GOES WRONG: 404 on the list -> the mount line is missing in app.js; 401 -> no cookie.
 */

import { Router } from 'express';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { listCustomers, getCustomer } from '../controllers/customers.controller.js';

const router = Router();

// GET /v1/customers : the list, the four tile numbers, search, filter, sort and pages.
router.get('/', asyncHandler(listCustomers));

// GET /v1/customers/:id : one customer with their latest orders.
router.get('/:id', asyncHandler(getCustomer));

export default router;
