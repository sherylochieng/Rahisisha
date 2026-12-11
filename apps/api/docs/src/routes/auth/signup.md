## UPDATE (Week 31 Day 5): signup remembers where the shop joined from

RELATED FILES
- [apps/api/src/utils/signupSource.js](../../../../src/utils/signupSource.js): cleans the word
- [sql/migrations/047_signup_source.sql](../../../../../../sql/migrations/047_signup_source.sql): the column
- [apps/api/tests/signup-source.test.js](../../../../tests/signup-source.test.js): proves signup saves it
- [apps/api/tests/adminShops.source.test.js](../../../../tests/adminShops.source.test.js): proves the admin sees and filters it

---

WHY THIS CHANGED

The poster join QR now opens the seller page with a source word (/sell?ref=poster). To measure the posters, the platform admin must see where each shop joined from. Nothing existing was removed or reworded except the lines listed below.

---

WHAT CHANGED

The signup body may carry an optional source word. It is cleaned by cleanSource and saved on the new shop as tenants.signup_source. A missing, strange or unsafe word is saved as empty and the signup still succeeds.

---

LINES ADDED (all with a Week 31 Day 5 comment above them)

- an import of cleanSource
- source: z.unknown().optional() in the body schema (any value is accepted on purpose; cleanSource decides)
- const signup_source = cleanSource(result.data.source);
- signup_source as the third value of the tenants INSERT

---

LINES REMOVED OR CHANGED, AND WHY

- The INSERT line changed from (name, slug) VALUES ($1, $2) to (name, slug, signup_source) VALUES ($1, $2, $3), because a column must be listed to be written.
- The values line changed from [tenant_name, uniqueSlug] to [tenant_name, uniqueSlug, signup_source], for the same reason.
Nothing else was removed.

---

SAFETY

The word is only a short clean word; the database CHECK is a second wall. Signup never fails because of this word (test 4).

---

TESTS

tests/signup-source.test.js (5 tests, real database) and tests/signupSource.test.js (5 tests).

---

WHEN SOMETHING GOES WRONG

Symptom: signup answers 500 after deploy. Cause: migration 047 was not run on that database. Fix: run it. Symptom: the source is never saved. Cause: the browser did not send source. Fix: check SignupForm.
