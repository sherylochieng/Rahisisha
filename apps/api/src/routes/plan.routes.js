// =============================================================================
// FILE: apps/api/src/routes/plan.routes.js   (Week 31 Day 5, the address for the My plan screen)
// =============================================================================
//
// RELATED FILES
//
//   apps/api/docs/src/routes/plan.routes.md  .. the guide for this file
//   apps/api/src/controllers/plan.controller.js  .. the handler this address calls
//   apps/api/src/app.js  .. mounts this router at /v1/plan after requireAuth and withTenant
//   apps/api/tests/plan.routes.test.js  .. calls this address
//
// -----------------------------------------------------------------------------
//
// WHY THIS FILE EXISTS
//
//   A routes file says which address goes to which handler. This one holds the single address GET /v1/plan.
//
// -----------------------------------------------------------------------------
//
// WHY IMPORTANT
//
//   Without it the My plan screen has no address to call.
//
// -----------------------------------------------------------------------------
//
// DANGER
//
//   If it were mounted without requireAuth and withTenant, anyone could ask for a plan and the shop would be unknown. app.js mounts it behind both.
//
// -----------------------------------------------------------------------------
//
// WHAT IT SOLVES
//
//   Real life: the owner's phone asks /v1/plan and gets the plan card.
//
// -----------------------------------------------------------------------------
//
// SYSTEM DESIGN
//
//   Layer: route (API).
//
//   Flow: Phone -> /v1/plan -> app.js (requireAuth, withTenant) -> [plan.routes] -> plan.controller.
//
//   Layer: route.
//
//   It takes in: GET. It gives out: the handler call.
//   It must never fetch private data or change anything.
//
// -----------------------------------------------------------------------------
//
// SYSTEM DESIGN PRINCIPLE
//
//   Single source of truth, separation of concerns, DRY (one place for each job).
//
// -----------------------------------------------------------------------------
//
// RULES
//
//   1. Only GET: nothing can be changed through this address.
//   2. It is mounted behind login and the shop lock.
//
// -----------------------------------------------------------------------------
//
// WHY IT IS USED
//
//   Used by app.js.
//
// -----------------------------------------------------------------------------
//
// PRACTICAL EXAMPLE
//
//   GET /v1/plan with the login cookie -> the plan card.
//
// -----------------------------------------------------------------------------
//
// DECISIONS
//
//   Read-only so it is not behind blockWritesWhenSuspended: a suspended owner can still see their plan.
//
// -----------------------------------------------------------------------------
//
// WHERE USED
//
//   app.js.
//
// -----------------------------------------------------------------------------
//
// TRADEOFFS
//
//   Gain: tiny and clear. Cost: none.
//
// -----------------------------------------------------------------------------
//
// HOW TO USE
//
//   app.use('/v1/plan', requireAuth, withTenant, planRouter);
//
// -----------------------------------------------------------------------------
//
// REUSE IN FUTURE PROJECTS
//
//   1. Salon booking app: copy as subscription.routes.js.
//
//   2. School fee tracker: same.
//
//   Copy checklist: copy plan.routes.js and the import and mount lines in app.js, first test: the plan routes test. Rahisisha-specific: the wording and brand colours. General: the structure.
//
// -----------------------------------------------------------------------------
//
// WHEN SOMETHING GOES WRONG
//
//   Symptom: 404 on /v1/plan. Cause: the router is not mounted in app.js. Fix: add the import and the app.use line.
//
// -----------------------------------------------------------------------------
//
// EXPLAINED PIECE BY PIECE
//
//   One router with one GET.
//
// =============================================================================
import { Router } from 'express';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { getMyPlan } from '../controllers/plan.controller.js';

const router = Router();

// GET /v1/plan = the owner's plan, usage and the next plan up. Read-only, so it is also allowed while a shop is suspended (the owner can still see their plan).
// Real life: the sign on the door that tells you which counter to go to.
router.get('/', asyncHandler(getMyPlan));

export default router;
