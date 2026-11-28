# SizeChips.js: the sizes a product comes in, as small chips

**FILE:** `apps/web/src/components/shop/SizeChips.js`
**Added in:** Week 30 Day 3, Batch 4c-4a

## 1. WHY IT EXISTS
Shoppers keep asking on WhatsApp "Do you have it in medium?". The chips answer before they ask. Crossed-out chips stop her from falling for a size that is gone.

## 2. DISPLAY ONLY (read this)
Tapping a chip does nothing yet. Choosing a size and putting THAT size in the basket arrives in Batch 5 (the basket and the order must carry the size and the stock must be reserved). Faking a selection now would make a shopper believe she picked a size the order does not remember.

## 3. INPUT AND OUTPUT
Input is `product.options` from the storefront API:
```json
{ "option1_name": "Size", "option2_name": "Pattern",
  "variants": [
    { "id": "1", "option1_value": "S", "option2_value": "Floral",  "stock_label": "low",      "left": 3 },
    { "id": "2", "option1_value": "S", "option2_value": "Kitenge", "stock_label": "sold_out", "left": null },
    { "id": "3", "option1_value": "M", "option2_value": "Floral",  "stock_label": "in_stock", "left": null } ] }
```
Real rendered output (sandbox): `S Floral [Only 3 left]`, `M Floral`, then `S Kitenge` crossed out with a hidden "(Sold out)" for screen readers. Note the order: available first, sold out last.

## 4. RULES AND BEHAVIOUR
| Case | Result |
|---|---|
| no `options`, or `variants: []` | draws nothing, so older products look exactly as before |
| a row with no values (the plain stock row of a product without options) | no chip (it has no name) |
| more than 6 chips | first 6 shown, then "+N more" |
| sold out | crossed out, grey, hidden words "(Sold out)" |
| low | orange words "Only 3 left" next to the name |
| in stock | the plain chip, no extra words |

## 5. LINE BY LINE
- `MAX_SHOWN = 6`: how many chips fit before "+N more", so a 30-size product cannot make one card tower over its neighbours.
- `chipName(v)`: joins the two values with a space and skips empty ones: `"S Floral"`, `"M"`.
- `named`: drops rows with no name.
- `ordered`: two `filter` calls (available, then sold out). `filter` keeps the owner's order inside each group, so sold-out chips drop to the end and the useful chips always fit in the visible six.
- `shown` / `hidden`: `slice(0, 6)` and how many were left out.
- `heading`: "Size, Pattern", used as the list's `aria-label` so a screen reader says what the chips mean.
- `info = soldOut ? null : stockText(...)`: words for "low" only. "Sold out" is handled separately so it can be crossed out and whispered.
- `line-through` plus `<span class="sr-only">`: a visual strike-through for eyes, plain words for screen readers.

## 6. DECISIONS
| Decision | Rejected | Why |
|---|---|---|
| Chips wrap onto more lines | Sideways scrolling | Easy with a thumb on a narrow card |
| Show all sizes | A dropdown | A dropdown hides the answer |
| Display only | A size picker now | See section 2 |

## 7. SECURITY
It receives only labels and `left`. There is no raw stock number to show, and none must be added (the API test 12 fails if it ever is).

## 8. REUSE
Any product page that lists variants (colours, volumes, pack sizes): pass the same `options` object.
