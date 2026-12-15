# ShopSummary.js (guide)

**File:** `apps/web/src/components/admin/ShopSummary.js`

## What it is
The cover of one shop's file: name, status, verified mark, plan, owner, owner phone, joined date, and (if suspended) when and why.

## Why it exists
Before suspending or verifying, the admin must see the facts. It reuses `ShopStatusChip` and `VerifiedMark`.

## Data minimisation
The owner's **phone number is shown here, not in the list**. The admin has a reason to look (to contact the owner).

## Kenyan example
The file cover at the registry: who owns the business, their contact, when it started, and a red sticker if it was closed, with the reason.

## Danger
The suspended reason is typed by an admin: plain text only.

## LINE BY LINE
1. `Fact`: a small helper for one term and value pair, so the markup is written once.
2. Heading row: shop name, status chip, verified mark.
3. `shop.status === 'suspended' &&`: the orange box with the time and the reason.
4. `<dl>`: a definition list (screen readers read it well).
5. Owner and phone: a dash when missing.
6. `shop.verifiedAt &&`: "Verified on" only for verified shops.

---

## UPDATE (Week 31 Day 5): a Joined from fact on the shop page

RELATED FILES
- [apps/web/src/lib/signupSource.js](../../../../src/lib/signupSource.js): all the rules and labels
- [apps/web/src/components/admin/SourceChip.js](../../../../src/components/admin/SourceChip.js): the one pill
- [apps/web/tests/signupSourceWiring.test.mjs](../../../../tests/signupSourceWiring.test.mjs): checks the wiring

---

WHY THIS CHANGED

The poster join QR now opens the seller page with a source word (/sell?ref=poster). To measure the posters, the platform admin must see where each shop joined from. Nothing existing was removed or reworded except the lines listed below.

---

WHAT CHANGED

The shop page shows a Joined from fact with the SourceChip.

---

LINES ADDED (all with a Week 31 Day 5 comment above them)

- the import of SourceChip
- one Fact line

---

LINES REMOVED OR CHANGED, AND WHY

Nothing removed.

---

SAFETY

Same chip as the list, so both screens agree.

---

TESTS

tests/signupSourceWiring.test.mjs test 5.

---

WHEN SOMETHING GOES WRONG

Symptom: the fact shows a dash for a poster shop. Cause: GET /v1/admin/shops/:id does not return signupSource.

## UPDATE (Week 31 Day 5, plans)
The Plan fact now shows the friendly name (`planName(shop.plan)` from shopPlanView.js, for example "Biashara") instead of the stored word ("growth"). The names come from the one price list in plansView.js.
