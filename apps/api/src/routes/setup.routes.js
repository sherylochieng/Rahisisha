/**
 * FILE: apps/api/src/routes/setup.routes.js   (Week 31 Day 2, setup checklist: the URLs)
 *
 * RELATED FILES:
 *  - apps/api/docs/src/routes/setup.routes.md : the guide for this file.
 *  - apps/api/src/controllers/setup.controller.js : the three handlers.
 *  - apps/api/src/app.js : mounts it at /v1/setup behind requireAuth and withTenant.
 *  - apps/api/tests/isolation/setup.cross-tenant.test.js : proves the sign-in and shop rules.
 *
 * WHY THIS FILE EXISTS: one home for the setup URLs.
 * WHY IMPORTANT / DANGER: the safety lives in the mount line in app.js. Mounted without requireAuth and withTenant, anyone could read or change a shop's payment details.
 * WHAT IT SOLVES: GET /v1/setup, PUT /v1/setup/payment, POST /v1/setup/shared.
 * SYSTEM DESIGN: layer = route. app.js (requireAuth, withTenant) -> [setup.routes] -> controller. Separation of concerns; defence in depth.
 * RULES: asyncHandler turns a thrown error into a normal error reply. The mount also has blockWritesWhenSuspended, so a suspended shop can read its setup but not change it.
 * HOW TO USE: app.use('/v1/setup', requireAuth, withTenant, blockWritesWhenSuspended, setupRouter);
 * REUSE IN FUTURE PROJECTS: any small router: copy, rename, change the handlers.
 * WHEN SOMETHING GOES WRONG: 404 on /v1/setup -> the mount line is missing in app.js. 401 -> no cookie.
 */

import { Router } from 'express';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { getSetup, putPayment, postShared } from '../controllers/setup.controller.js';

const router = Router();

router.get('/', asyncHandler(getSetup));
router.put('/payment', asyncHandler(putPayment));
router.post('/shared', asyncHandler(postShared));

export default router;
