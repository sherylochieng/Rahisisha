# Owner dashboard plan and decisions (Week 31 Day 4)

**FILE: docs/plan/OWNER-DASHBOARD-PLAN.md**

RELATED FILES
- [docs/PENDING_TASKS.md](../PENDING_TASKS.md) : the older running list of open work.
- [apps/web/src/lib/paymentsView.js](../../apps/web/src/lib/paymentsView.js) : Batch 1 pure rules.
- [apps/api/src/services/paymentsSummary.service.js](../../apps/api/src/services/paymentsSummary.service.js) : Batch 1 API summary.

## Why this file exists
The remaining owner-dashboard work is ten batches. This file keeps the plan, the decisions you made and the open questions in the repo, so nothing depends on a chat that has scrolled away.

## The model everything rests on
- Rahisisha does **not** hold shops' money. Customers pay the shop's own till, paybill or phone.
- The customer taps "I have paid". The owner checks their own M-Pesa and marks the order paid (optional M-Pesa code). The order then moves to Paid orders and is ready to pack.
- The wallet is only a partial ledger of automatic M-Pesa payments, so it is hidden for shops with no wallet lines (still reachable at `/payments?view=wallet`).
- Receipts are sent by the owner from their own WhatsApp through a wa.me link (no WhatsApp Business API).

## The batches
1. **Money in one place (this batch).** Payments page: pay-to card, Waiting for you to confirm, Received this week; tabs Waiting for payment / Paid orders / Wallet (hidden when empty); Mark as paid with optional code; WhatsApp receipt; dashboard Money received tile; Orders panel links to Payments; Inbox renamed Customer messages.
2. **Reports.** Payments report (by date, day, method, CSV), Unpaid orders oldest first, Sales by category.
3. **Interest and visits.** WhatsApp and call tap counts, visits versus orders; new tracking endpoint.
4. **Phone bottom bar and a Settings page.**
5. **Connect automatic M-Pesa.** Daraja key entry, encrypted keys, premium switch, test connection.
6. **Plans and billing.**
7. **Made-to-order products.** The owner chooses per product: show a prep time, or hide until ready.
8. **Orders/Sales shared kit and a product recommendations picker.**
9. **Customer re-reminders and "Report this shop".** Reminder rule: one reminder per customer per 30 days, at most 3 in total, stop after 90 days with no reply, opted-in customers only, owner sends from their own WhatsApp. Report: reasons list, per-phone rate limit, admin review and suspend.
10. **AI assistant and hand-off inbox.** Design discussion first. Read-only, grounded in the guides and the owner's setup progress. Hand-off when: money problems, M-Pesa keys, suspension, complaints, low confidence, repeated failure, or the user asks. Short context summary goes to your WhatsApp and an admin inbox. Per-shop isolation, rate limits, logging, English and Swahili.

## Your decisions so far
- Categories stay under Products (maybe a later "Top categories this week" card).
- Batch 7: the owner decides per product.
- Batch 9: reminder limit as above.
- Batch 10: hand-offs go to both your WhatsApp and an admin inbox.
- Code quality: every new file carries the full header and its guide; additions only, nothing removed.

## Known follow-ups
- The basket "Pay ... with M-Pesa" button and the NextToPay card still use the old wording; they are not hand-pay aware yet.
- The Orders panel keeps a read-only waiting note; the one confirm form is on Payments.
