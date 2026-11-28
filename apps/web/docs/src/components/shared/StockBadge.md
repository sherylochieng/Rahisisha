# StockBadge.js: the small "Sold out" / "Few left" tag

**FILE:** `apps/web/src/components/shared/StockBadge.js`
**Added in:** Week 30 Day 3, Batch 4c-4a

## 1. WHY IT EXISTS
A shopper decides in a second. Without a tag, a sold-out dress looks buyable: she taps Add, reaches checkout and is let down. With "Only 3 left" she is nudged to decide now.

## 2. USAGE
```jsx
<StockBadge label={p.stock_label} className="absolute left-2 top-2" />
```
| Props | Meaning |
|---|---|
| `label` | `in_stock`, `low` or `sold_out`, straight from the API |
| `left` | number remaining, only used when `label` is `low` (optional) |
| `className` | placement by the caller (the badge never decides where it sits) |

## 3. WHAT IT DRAWS
| Label | Result |
|---|---|
| `sold_out` | grey tag "Sold out" |
| `low` (with `left=3`) | cream tag, orange text "Only 3 left" |
| `low` (no number) | "Few left" |
| `in_stock` or unknown | nothing (`null`) |

Rendered check (in the sandbox): `<span class="inline-block rounded-full px-2 py-0.5 text-xs font-semibold bg-gray-200 text-gray-700 ">Sold out</span>`, and `""` for in stock.

## 4. LINE BY LINE
- `import { stockText }`: the words come from `lib/stockText.js`.
- `TONE_CLASSES`: tone name to colours, in ONE place. Change a colour here and every badge changes.
- `const info = stockText(label, left)`: words or `null`.
- `if (!info) return null`: a normal product gets no tag.
- `<span className=...>`: rounded pill, `text-xs`, bold, tone colours, then the caller's `className` for position.

## 5. DECISIONS AND DANGER
- A Server Component (no `'use client'`): it only draws, so no JavaScript is sent to the phone.
- The words carry the meaning, colour only supports them (some people cannot tell colours apart).
- "Sold out" is calm grey (information, not an error); "Few left" uses the brand attention colour.
- Only brand colours from `tailwind.config.js`: navy, orange, cream, plus grey.

## 6. REUSE
Owner Products list, product page, order summaries: always `<StockBadge />`, never a hand-written tag.
