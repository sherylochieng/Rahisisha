**FILE: apps/web/tests/setupLayout.test.mjs (Week 31 Day 2)**

RELATED FILES
- [setupLayout.test.mjs](../../tests/setupLayout.test.mjs) : the code.
- [setup.page.md](../src/app/setup.page.md), [setup.payment.page.md](../src/app/setup.payment.page.md), [PaymentChoiceForm.md](../src/components/owner/PaymentChoiceForm.md), [layout.md](../src/app/%28authed%29/layout.md) : what it reads.

## WHAT THIS IS
Ten source-reading tests (comment lines removed). Run: `node --test tests/setupLayout.test.mjs`

## How to use this when a test fails
| Test | Real life if it fails | Urgency |
|---|---|---|
| 1 loud errors, server pages | A failed API shows a calm "ready" page | High |
| 2 server vs client pieces | The card ships to the browser, or the form loses state | Medium |
| 3 shop name from session | Preview could show a wrong shop name | High |
| 4 layout catches failures; Overview has no setup card | One failed request breaks every private page | Urgent |
| 5 share is tracked | Step 4 never ticks, or old callers break | Medium |
| 6 auto M-Pesa disabled, labels | Someone picks a method that does not work | Urgent |
| 7 saved only after success | "Saved" shown when nothing was saved | High |
| 8 markShared safe | A failed message breaks Copy link | Medium |
| 9 accessible card | Screen reader users cannot read progress | Low |
| 10 line hides, loading announces | Reminder on Overview twice, blank screen | Low |

## WHEN SOMETHING GOES WRONG
Test 4: someone removed `.catch(() => null)` from the layout or Overview fetch.

## IF YOU ONLY READ THIS PART
Tests 4 and 6 protect every page and every payment choice.

## UPDATE (Week 31 Day 2)
Test 9 also checks that done steps have a Change link and that the setup page uses `setupStepsView`.
