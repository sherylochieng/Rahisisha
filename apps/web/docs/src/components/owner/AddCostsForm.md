**FILE: apps/web/src/components/owner/AddCostsForm.js** (Week 31 Day 2, Add costs quick list)

RELATED FILES
- [AddCostsForm.js](../../../../src/components/owner/AddCostsForm.js) : the code.
- [useAddCosts.md](../../hooks/useAddCosts.md) : the state and the save.
- [costsView.md](../../lib/costsView.md) : the words.
- [ToggleSwitch.md](../shared/ToggleSwitch.md) : the switch.
- [costs.page.md](../../app/costs.page.md) : the page that draws it.
- [costsLayout.test.md](../../../tests/costsLayout.test.md) : the layout rules.

## WHY THIS FILE EXISTS
The cost boxes, the switch and the Save button. It only draws.

## WHY IMPORTANT
It is the screen where profit gets fixed; it must show before saving how many past sales will change.

## DANGER
Rows must not be links. The switch needs `labelId` or a screen reader cannot name it. A second Save button means two ways to save twice.

## WHAT IT SOLVES
Floral dress: type 1200, see "24 past sales will get a cost", tap Save costs.

## SYSTEM DESIGN
Layer: component (client). `costs page (server) -> [AddCostsForm] -> useAddCosts -> api.saveCosts`. Never fetches or decides rules. At most 20 rows; one column on a phone; boxes 128px wide.

## SYSTEM DESIGN PRINCIPLE
Thin component over a hook and a pure lib; DRY (shared box, switch, button styles); accessibility.

## RULES
Switch ON by default; Save disabled until valid; errors sit under their box.

## HOW TO USE
`<AddCostsForm rows={costRows(items)} />`. Give it `key={page}` so a new page starts clean.

## REUSE IN FUTURE PROJECTS
Salon supply costs or school fees: swap the sentences and the hook.

## LINE BY LINE
`const c = useAddCosts({ rows, onSaved: () => router.refresh() });` state, and reload the server page after saving so filled products leave the list.
The `<ul>` renders one `<li>` per row: a `<label htmlFor>` with the name, the grey detail, and an `inputClass` box with `inputMode="decimal"` (number pad on a phone) and `aria-invalid` when wrong.
The grey card holds the `ToggleSwitch`, `BACKFILL_EXPLAIN`, and the live "will get a cost" sentences (`aria-live="polite"`).
The Save `<button>` uses `BTN.primary` when allowed and `BTN.off` when not. The green `role="status"` box shows the headline and the notes with an "Open product" link.

## WHEN SOMETHING GOES WRONG
Save never turns orange: nothing typed or a red message is showing. Rows reappear after saving: order-line name differs from product name.

## IF YOU ONLY READ THIS PART
Boxes, a switch, one Save, a green result.
