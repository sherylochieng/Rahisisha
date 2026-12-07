**FILE: apps/web/tests/setupView.test.mjs (Week 31 Day 2)**

RELATED FILES
- [setupView.test.mjs](../../tests/setupView.test.mjs) : the code.
- [setupView.md](../src/lib/setupView.md) : the file under test.

## WHAT THIS IS
Ten pure tests of the setup rules. Run: `node --test tests/setupView.test.mjs`

## How to use this when a test fails
| Test | Real life if it fails | Urgency |
|---|---|---|
| 1 progress and next step | Owner sees a wrong count or is sent to the wrong step | High |
| 2 no card when complete or broken | Finished shop still nagged, or Overview crashes | High |
| 3 unknown steps ignored | A newer API breaks the page | Medium |
| 4 line and where it hides | Reminder shows twice on Overview, or points nowhere | Medium |
| 5 number rules | A wrong till is accepted, or a valid one blocked | Urgent |
| 6 body fields | The API refuses the save (unknown field) | High |
| 7 form starts from saved | Owner reopens the page and sees empty boxes | Low |
| 8 preview wording | Owner is shown a wrong "Pay to" card | High |
| 9 words equal the API | A valid choice is refused | High |
| 10 API problems | Red message under the wrong box | Low |

Fix order: 5, 9, 1.

## WHEN SOMETHING GOES WRONG
Test 9 fails after an API change: update `PAY_METHODS` / `PAY_KINDS` in setupView.js to match setupParams.js.

## IF YOU ONLY READ THIS PART
Tests 5 and 9 protect the number and the words.

## UPDATE (Week 31 Day 2)
Test 1 also checks the new step 1 title, "Add how customers reach you".

## UPDATE (Week 31 Day 2)
New test 2b: the setup page view stays (with "Your shop is ready", 4 of 4) when everything is done. If it fails, a ready shop can no longer open its steps to change them.
