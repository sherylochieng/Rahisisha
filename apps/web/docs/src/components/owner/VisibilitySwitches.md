# VisibilitySwitches.js: guide

**FILE:** `apps/web/src/components/owner/VisibilitySwitches.js`   **Added in:** Week 30 Day 5, Product form revamp
**RELATED FILES:** [VisibilitySwitches.js](../../../../src/components/owner/VisibilitySwitches.js) (the code) · [productVisibility.js](../../../../src/lib/productVisibility.js) · [productVisibility.md](../../lib/productVisibility.md) · [ProductForm.js](../../../../src/components/owner/ProductForm.js) · [FormCard.js](../../../../src/components/owner/FormCard.js) · [useProductSwitch.js](../../../../src/hooks/useProductSwitch.js)

## 1. WHY THIS FILE EXISTS
Card 4 'Who can see it': two plain switches (Show on my shop link, Show on the marketplace), the one-line list of what the marketplace needs, and a 'What does this mean? Show details' link that opens the long explanation. It also exports StatusPill, the Active/Draft badge.

## 2. WHY IMPORTANT
It replaces the Status drop-down and the disabled 'Coming soon' tick-box. The owner now controls both places in words she understands, and the same marketplace switch exists on the Products list.

## 3. DANGER
1. Marketplace on forces shop link on; shop link off forces marketplace off (rules live in productVisibility.js). 2. Details are hidden with a state flag, but the one-line need list is always visible. 3. role=switch + aria-checked make it usable by screen readers.

## 4. WHAT IT SOLVES
Amina switches the marketplace on; the shop link switch follows and the badge reads Active. If a photo is missing, an orange line says 'Still missing: a photo'.

## 5. SYSTEM DESIGN
Layer: presentational component. Flow: ProductForm (state) -> lib decision -> this component -> the owner's screen;
taps go back up through the props. Must never call the API or keep form data of its own.
Scale: a few small elements; no cost at 10,000 shops (it runs in one browser).

## 6. SYSTEM DESIGN PRINCIPLE
Thin component, decisions in lib files (functional core, imperative shell); single source of truth in ProductForm.

## 7. RULES
1. Props: status, listInMarketplace, onChange({status, listInMarketplace}), needs (array from marketplaceNeeds), disabled. 2. Archived products show a short note and the shop link switch brings them back.

## 8. WHY IT IS USED
Without it the look would be copied into ProductForm, which is already long.

## 9. PRACTICAL EXAMPLE
Inside card 4: <VisibilitySwitches status={status} listInMarketplace={on} onChange={apply} needs={needs} />

## 10. DECISIONS
Plain Tailwind classes from the brand set (brand-orange, brand-navy), real <button>s for keyboard use, no icon library
(small inline SVG) so nothing extra loads.

## 11. WHERE USED
components/owner/ProductForm.js

## 12. TRADEOFFS
+ Reusable and easy to read. - Colours are Tailwind class names, not tokens.

## 13. HOW TO USE
(a) Farm marketplace: 'Show on my farm page' and 'Show on the county market'. (b) Salon app: 'Bookable online'. Copy the file and productVisibility.js; rename the labels. First check: tap both switches.

## 14. REUSE IN FUTURE PROJECTS
VisibilitySwitches.js0

## 15. WHEN SOMETHING GOES WRONG
VisibilitySwitches.js1

## 16. LINE BY LINE

```js
export function StatusPill({ status })
```
The Active / Draft / Archived badge. Colour from pillFor().tone: green for Active, grey otherwise.

```js
function Switch({ on, onClick, disabled, title, text })
```
One switch row. role="switch" and aria-checked make it a real switch for screen readers. The track turns orange when on; the knob slides with translate-x-6.

```js
const [details, setDetails] = useState(false);
```
Whether the long explanation is open. Hidden by default so the card stays short.

```js
onClick={() => onChange(switchShop(current, !shopIsOn(status)))}
```
Shop link tapped: the rule lives in productVisibility.switchShop; this only reports the new { status, listInMarketplace }.

```js
on={listInMarketplace && shopIsOn(status)}
```
The marketplace switch looks on only when the shop link is on too, so the screen can never show a contradiction.

```js
{listInMarketplace && needs.length > 0 && (...Still missing: ...)}
```
The orange reminder, only when the marketplace is on and something is missing.

```js
aria-expanded={details}
```
Tells screen readers whether the explanation is open.

## 17. IF YOU ONLY READ THIS PART
Two switches, one badge, one hidden explanation. All rules are in productVisibility.js; the component only draws and reports.
