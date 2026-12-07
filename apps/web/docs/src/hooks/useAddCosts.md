**FILE: apps/web/src/hooks/useAddCosts.js** (Week 31 Day 2, Add costs quick list)

RELATED FILES
- [useAddCosts.js](../../../src/hooks/useAddCosts.js) : the code.
- [AddCostsForm.md](../components/owner/AddCostsForm.md) : its only user.
- [costsView.md](../lib/costsView.md) : all the decisions it calls.
- [api.md](../lib/api.md) : api.saveCosts, the one call.
- [useUpdateStock.md](useUpdateStock.md) : the hook it is modelled on.
- API: apps/api/src/controllers/costs.controller.js (POST /v1/costs).

## WHY THIS FILE EXISTS
The form needs memory (what you typed, the switch, saving, the result). It lives here so the form only draws and the rules stay pure in costsView.js.

## WHY IMPORTANT
It stops a double tap and keeps your typing when a save fails.

## DANGER
- No phase check: a double tap sends two saves (harmless, the API fills blanks only, but confusing).
- Clearing drafts on a failed save: you retype every cost on a bad network.
- Skipping `onSaved`: the list keeps products you already filled.

## WHAT IT SOLVES
Type three costs, tap Save costs once, see "Saved 3 products. 41 past sales now have a cost."

## SYSTEM DESIGN
Layer: hook (client state shell). `AddCostsForm -> [useAddCosts] -> costsView -> api.saveCosts -> API -> Postgres`. In `{ rows, onSaved }`; out values and actions. Never draws or decides a rule. State for at most 20 rows. Second tap ignored while saving.

## SYSTEM DESIGN PRINCIPLE
Functional core / imperative shell; one job per hook; show the API's answer, not a guess.

## RULES
1. Switch starts ON. 2. Blank boxes are never sent. 3. A failed save keeps typing and shows the message. 4. A good save clears boxes, shows the summary, calls `onSaved()`.

## DECISIONS / TRADEOFFS
A hook so a future "Add costs" panel on the product page can reuse it. Drafts are per page.

## HOW TO USE (worked example)
```js
const c = useAddCosts({ rows, onSaved: () => router.refresh() });
<input value={c.drafts[row.name] ?? ''} onChange={(e) => c.setCost(row.name, e.target.value)} />
<button disabled={!c.canSave} onClick={c.save}>Save costs</button>
```
Returns: `drafts, setCost, backfill, setBackfill, phase, error, summary, errors, lines, canSave, save`.

## REUSE IN FUTURE PROJECTS
1. Salon app: bulk "service supply costs". 2. School fee tracker: "fee per class". Snippet: `const c = useAddCosts({ rows: classes, onSaved: reload })`; change the api call and costsView sentences.

## LINE BY LINE
```js
const [drafts, setDrafts] = useState({});
```
What you typed by product name, as text, so "" and "0" differ.
```js
const [backfill, setBackfill] = useState(true);
```
The switch, ON by default (the owner chose this).
```js
const parsed = useMemo(() => draftsToItems(rows, drafts), [rows, drafts]);
const lines = useMemo(() => fillLines(rows, drafts, backfill), [rows, drafts, backfill]);
const canSave = parsed.items.length > 0 && Object.keys(parsed.errors).length === 0 && phase !== 'saving';
```
What would be sent, the sentences, and whether Save is allowed.
```js
const setCost = useCallback((name, text) => { ... }, []);
```
Stores a typed value and clears the old green box and error so the screen never shows stale news.
```js
const save = useCallback(async () => { ... });
```
Guard, `phase = saving`, `api.saveCosts(items, backfill)`, then summary + clear + `onSaved()`; on error the message, typing kept; `finally` returns to idle.

## WHEN SOMETHING GOES WRONG
Save stays grey: a box has a bad number or nothing is typed. Network message: the API is off; numbers are still there. 401: sign in again.

## IF YOU ONLY READ THIS PART
One hook: typing, the switch, one safe Save, and the result.
