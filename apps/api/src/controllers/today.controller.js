/**
 * FILE: apps/api/src/controllers/today.controller.js   (Week 31 Day 1, the "Needs you today" page, API part)
 *
 * RELATED FILES:
 *  - apps/api/docs/src/controllers/today.controller.md : the guide for this file.
 *  - apps/api/src/services/today.service.js : readToday, which does all the work.
 *  - apps/api/src/routes/today.routes.js : the route that calls getToday.
 *  - apps/api/tests/today.happy-path.test.js : checks the answer and the 401.
 *
 * WHY THIS FILE EXISTS: the thin layer between the route and the service. It sends the answer in the same
 *      { data, error } envelope as every other Rahisisha endpoint.
 * WHY IMPORTANT: a consistent envelope lets the web code handle every answer the same way.
 * DANGER: it must pass req.db (the shop-scoped connection) and never the shared pool. (Week 31 Day 1) It now takes query words, but only
 *      through parseTodayQuery (allow-lists); never hand req.query to the service directly.
 * WHAT IT SOLVES: GET /v1/today -> 200 { data: { counts, items }, error: null }.
 *
 * SYSTEM DESIGN: layer = controller. Flow: route -> [getToday] -> readToday(req.db) -> JSON. Never: SQL, business rules.
 * SYSTEM DESIGN PRINCIPLE: separation of concerns (controller sends, service decides).
 * RULES: read only; errors are thrown and caught by asyncHandler, which sends the standard error envelope.
 * DECISIONS: no query parameters in v1 (the page filters on the web side), so nothing can be mis-typed.
 * WHERE USED: today.routes.js. TRADEOFFS: a filter by kind would save bytes for huge shops; not needed yet.
 *
 * HOW TO USE: router.get('/', asyncHandler(getToday));
 * REUSE IN FUTURE PROJECTS: any "what needs me" endpoint: copy this file, rename the service call. Checklist: controller,
 *      service, route, app.js mount.
 * WHEN SOMETHING GOES WRONG: 401 -> not logged in (requireAuth); 500 -> see the service guide.
 *
 * EXPLAINED PIECE BY PIECE: one function: ask the service, send the answer.
 */

import { readToday } from '../services/today.service.js';
// (Week 31 Day 1) parseTodayQuery: turns ?filter=&q=&sort=&pill=&category=&page= into safe options (allow-lists, never throws).
import { parseTodayQuery } from '../services/todayParams.js';

// getToday: Real life: the owner opens the Today page; this answers with the counts and the rows.
export async function getToday(req, res) {
  // req.db is the connection already tied to this shop by withTenant, so only this shop's rows can come back.
  // (Week 31 Day 1) The options come from the address, cleaned by parseTodayQuery. An unknown word becomes the default.
  const data = await readToday(req.db, parseTodayQuery(req.query));
  res.json({ data, error: null });
}
