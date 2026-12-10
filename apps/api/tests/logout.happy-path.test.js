// =============================================================================
// FILE: apps/api/tests/logout.happy-path.test.js   (Week 31 Day 5, Log out: the route clears the cookie)
// =============================================================================
//
// RELATED FILES
//   apps/api/docs/tests/logout.happy-path.test.md  .. its own guide
//   apps/api/src/routes/auth/logout.js  .. the file under test
//   apps/api/src/routes/auth/login.js  .. sets the cookie that must be cleared
//
// WHY THIS FILE EXISTS
//   Proves that POST /v1/logout really expires the login cookie, works with no cookie, and needs no login.
//
// WHY IMPORTANT
//   Real life: an owner on a borrowed phone taps Log out; if the cookie stayed, the next person could open her shop.
//
// DANGER
//   If this test is deleted, a change to the cookie settings in login.js could silently stop logout from working.
//
// WHAT IT SOLVES
//   Real life: Mama Achieng logs out on her niece's phone and the phone really forgets her.
//
// SYSTEM DESIGN
//   Layer: test. Flow: supertest -> app -> /v1/logout -> Set-Cookie header. Never touches the database.
//
// SYSTEM DESIGN PRINCIPLE
//   Black-box test of the public behaviour (headers), not of the code inside.
//
// RULES
//   One REAL LIFE comment above every test; no database.
//
// WHY IT IS USED
//   Runs with the API suite before every commit.
//
// PRACTICAL EXAMPLE
//   cd apps/api ; npm test -- logout.happy-path
//
// DECISIONS
//   Checks the header text because that is what the browser obeys.
//
// WHERE USED
//   API test suite.
//
// TRADEOFFS
//   Does not prove a real browser deletes the cookie, only that the right instruction is sent.
//
// HOW TO USE
//   cd apps/api ; npm test -- logout.happy-path
//
// HOW TO USE THIS WHEN A TEST FAILS
//   Read the test name as a sentence, find its REAL LIFE comment, see who is hurt, fix the route (not the test). A failure here means owners cannot log out: urgent.
//
// REUSE IN FUTURE PROJECTS
//   1. Salon booking app: copy the route, change nothing (the cookie is called token there too if you reuse login.js). 2. School fee tracker: same, so teachers and parents can leave a shared phone safely.
//   Copy checklist: this file, its test, the one mount line in routes/auth/auth.js; env COOKIE_DOMAIN must match what login used. First test: logout.happy-path.test.js.
//
// WHEN SOMETHING GOES WRONG
//   Failing 404: the route is not mounted in routes/auth/auth.js. Failing cookie text: the options differ from login.js.
//
// EXPLAINED PIECE BY PIECE
//   Three tests: it answers 200 with a message, it expires the token cookie, and it works with no cookie at all.
// =============================================================================
import request from 'supertest';

import app from '../src/app.js';

// REAL LIFE: the Log out button must get a clear answer, or the owner is left staring at a spinner.
test('1. POST /v1/logout answers 200 and says Logged out', async () => {
  const res = await request(app).post('/v1/logout');
  expect(res.status).toBe(200);
  expect(res.body.message).toBe('Logged out');
});

// REAL LIFE: the whole point; if the cookie is not expired the next person on the phone is still logged in as the owner.
test('2. it expires the token cookie with the same settings as login', async () => {
  const res = await request(app).post('/v1/logout').set('Cookie', ['token=abc']);
  const header = [].concat(res.headers['set-cookie'] || []).find((c) => c.startsWith('token='));
  expect(header).toBeDefined();
  expect(header).toMatch(/token=;/);
  expect(header).toMatch(/Expires=Thu, 01 Jan 1970/);
  expect(header).toMatch(/HttpOnly/);
  expect(header).toMatch(/SameSite=Strict/);
});

// REAL LIFE: a session that already expired (no cookie) must still be able to log out without an error page.
test('3. it works with no cookie and no login at all', async () => {
  const res = await request(app).post('/v1/logout');
  expect(res.status).toBe(200);
});
