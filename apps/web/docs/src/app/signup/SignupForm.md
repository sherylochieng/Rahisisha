# SignupForm.js (guide)

**FILE: apps/web/src/app/signup/SignupForm.js**

This guide starts with the Week 31 Day 5 change. The full file already explains itself line by line in its own comments.

---

## UPDATE (Week 31 Day 5): the form sends the remembered source word

RELATED FILES
- [apps/web/src/lib/signupSource.js](../../../../src/lib/signupSource.js): all the rules and labels
- [apps/web/src/components/admin/SourceChip.js](../../../../src/components/admin/SourceChip.js): the one pill
- [apps/web/tests/signupSourceWiring.test.mjs](../../../../tests/signupSourceWiring.test.mjs): checks the wiring

---

WHY THIS CHANGED

The poster join QR now opens the seller page with a source word (/sell?ref=poster). To measure the posters, the platform admin must see where each shop joined from. Nothing existing was removed or reworded except the lines listed below.

---

WHAT CHANGED

When the form is sent, it reads the word the seller page remembered and adds it to the body as source. After a successful signup the word is forgotten.

---

LINES ADDED (all with a Week 31 Day 5 comment above them)

- the import of browserStorage, forgetSource, recallSource
- source: recallSource(browserStorage()) in the body
- forgetSource(browserStorage()) after api.signup succeeds

---

LINES REMOVED OR CHANGED, AND WHY

Nothing removed.

---

SAFETY

A missing or odd word never stops the signup: the API cleans it and saves empty.

---

TESTS

tests/signupSourceWiring.test.mjs test 2.

---

WHEN SOMETHING GOES WRONG

Symptom: signups from posters show No source. Cause: the form does not send source, or the visitor signed up in another browser.
