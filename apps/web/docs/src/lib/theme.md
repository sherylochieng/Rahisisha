# **apps/web/src/lib/theme.js**: the shared Orders-style look

*(Week 30 Day 5, Batch C1c web)*

**RELATED FILES**
- [apps/web/src/lib/theme.js](../../../src/lib/theme.js): the code this guide explains.
- [apps/web/tests/theme.test.mjs](../../../tests/theme.test.mjs): 3 tests; guide: [theme.test.md](../../tests/theme.test.md).
- [apps/web/src/components/shared/TagPill.js](../../../src/components/shared/TagPill.js): uses `THEME.statusTag` and `TONES`; guide: [TagPill.md](../components/shared/TagPill.md).
- [apps/web/src/components/owner/UpdateStockPanel.js](../../../src/components/owner/UpdateStockPanel.js): panel, field and text sizes; guide: [UpdateStockPanel.md](../components/owner/UpdateStockPanel.md).
- [apps/web/src/app/(authed)/stock/page.js](../../../src/app/%28authed%29/stock/page.js): page title and filter pills.
- [apps/web/src/components/owner/buttonStyles.js](../../../src/components/owner/buttonStyles.js): the row buttons follow `THEME.rowButton`; guide: [buttonStyles.md](../components/owner/buttonStyles.md).
- [apps/web/tailwind.config.js](../../../tailwind.config.js): `font-sans` (Inter) and `font-display` (Plus Jakarta Sans).

## WHY THIS FILE EXISTS
You asked for one look on every dashboard page, taken from Orders. Before, each component wrote its own sizes. This file is the single list.

## WHY IMPORTANT
Change a size here once and every page that uses it follows. Without it, pages drift apart again.

## DANGER
Tailwind only builds a class it can read in full in a source file. Every value is a COMPLETE string. If someone writes `` `text-${size}` `` here, the class silently disappears from the screen. Test 2 fails on any `${` in a value.

## WHAT IT SOLVES
"Stock text looks bigger than Orders." Both now read `THEME.cardName`.

## SYSTEM DESIGN
- Layer: **lib (constants only)**. Flow: `component -> THEME.x -> className -> Tailwind CSS`.
- In: nothing. Out: strings. Never imports React and never reads the screen size. No cost for 1 or 10,000 shops.
- Place in Rahisisha: the first piece of the shared UI kit. Orders, Overview, Sales and Inbox adopt it one page at a time, mockup first.

## SYSTEM DESIGN PRINCIPLE
Single source of truth, DRY, design tokens (named sizes instead of loose numbers).

## RULES
Page title 24px; stat label 12px grey; stat number 24px bold orange; hints 12px; pills 12px with `px-3 py-1.5`; status tags 10px; card name 14px semibold; card meta 12px grey; row buttons 88 × 32 with 12px bold; search 44px tall.

## DECISIONS
Plain class strings, not a Tailwind plugin, so a search for `cardName` finds every use. **StatCard is not changed in this batch.** It is used by Overview and other pages; moving it to orange numbers is its own batch with a mockup first. `THEME.statNumber` is ready for it.

## WHERE USED
Stock page title and pills, `UpdateStockPanel`, `TagPill`. More pages later.

## TRADEOFFS
Long strings; in return, one place to edit.

## HOW TO USE
```js
import { THEME } from '../../lib/theme';
<h1 className={THEME.pageTitle}>Stock</h1>
<p className={`${THEME.cardMeta} mt-1`}>SKU 123</p>
```

## REUSE IN FUTURE PROJECTS
1. **School fee tracker:** copy `theme.js`, change `brand-navy` and `brand-orange` in `tailwind.config.js`; every size follows.
2. **Salon booking app:** same; add rows like `THEME.bookingTime` for things only it has.
- Rahisisha-specific: the brand colour names. General: everything else.
- Copy checklist: `theme.js`, `theme.test.mjs`, the two fonts in `tailwind.config.js` and `layout.js`. First test: `node --test tests/theme.test.mjs`.

## LINE BY LINE
Each key is one thing on screen:
- `pageTitle` → `font-display text-2xl font-bold text-brand-navy`: "Stock" at the top. Real life: the same size as "Orders".
- `pageSubtitle` → the grey sentence under it.
- `statLabel` / `statNumber` → small grey name above a big orange number (for StatCard later).
- `hint` → tiny helper line under a box.
- `pill` → filter pills. `shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold`. Colour classes are added by the page (lit orange or white).
- `statusTag` → the 10px bold coloured word on a card (used by `TagPill`).
- `cardName`, `cardMeta` → the product name and the small grey line.
- `rowButton` → `h-8 w-[88px] text-xs font-bold`, the Orders row button size (`buttonStyles` row kinds match).
- `searchHeight` → `h-11`, 44px.
- `panel`, `panelTitle` → the blue panel under a row.
- `fieldLabel`, `field` → label above a box, and the box (36px, orange border on focus).
- `TONES` → colour pairs for tag tones: green, indigo, red, blue, amber, gray.

## WHEN SOMETHING GOES WRONG
| Symptom | Cause | Where to look | Fix |
|---|---|---|---|
| A size does not apply | Class built from pieces, or the file is outside Tailwind `content` | Browser Elements panel; `tailwind.config.js` | Write the full class; check `content` globs |
| A tag has no colour | Tone word misspelt | `movementTag` in `stockAdjust.js` | Use one of the six tones |
| Test 1 fails | A size was edited | `theme.js` | Change it back, or update the test on purpose after you pick a new size |

## IF YOU ONLY READ THIS PART
One file lists every size. Use `THEME.x` instead of loose `text-sm` choices. Complete class strings only. StatCard moves later in its own batch.

---

## UPDATE (6 Dec, shared UI kit v1): the whole Orders look as named recipes

You asked for one description of the UI that every dashboard page reads. Changes (all in [theme.js](../../../src/lib/theme.js)):

- `THEME.panel` is `border-t-2 border-blue-600 bg-blue-50`: the light blue panel under the orange open card, as in the approved mockup. (For a few hours on 6 Dec it was light orange by mistake and was put back.) One line, every panel follows.
- `THEME.pill` is `font-medium` (it was `font-semibold`) because that is what the real Orders pills use.
- New recipes copied from the real Orders and marketplace code: `card`, `cardSelected`, `statTile` (+ `statTileOff`, `statTileOn`), `pillOff`, `pillOn`, `tab` (+ `tabOff`, `tabOn`), `columnBar`, and `STATUS_TONES` (the four stock status colours).
- The shared components built from them are in `apps/web/src/components/shared/`: [ListCard](../components/shared/ListCard.md), [StatTile](../components/shared/StatTile.md), [FilterPills](../components/shared/FilterPills.md), [ColumnHeaderBar](../components/shared/ColumnHeaderBar.md), [OpenPanel](../components/shared/OpenPanel.md), [PageHeader](../components/shared/PageHeader.md), [TagPill](../components/shared/TagPill.md).

**How to keep every page consistent (the rule):** a page never writes `border-gray-200`, `rounded-2xl border`, or a pill class by hand. It uses a shared component, or a `THEME.x` recipe. A new look is added once to `theme.js` (or as a new shared component), and every page that uses it follows.

**Real colour source:** `OrderListCard.js` (card), `OrdersFilterBar.js` (pills), `OrdersOverviewCards.js` (tiles), `OrderListCard` tags and `ownerOrdersView.js` (status tags).

**When something goes wrong:** a panel is still blue -> that panel writes its own frame instead of using OpenPanel. A pill looks heavier than on Orders -> it is not using `THEME.pill`.

---

## UPDATE (6 Dec, fix): Tailwind must scan `src/lib`

`theme.js` lives in `src/lib`, but `tailwind.config.js` only scanned `src/app` and `src/components`, so none of the class names that exist ONLY in `theme.js` or `stockColumns.js` (for example the Stock grid, `bg-indigo-100` for the Sold tag) got CSS, and the Stock page stacked into one column. The config now also scans `./src/lib/**/*`, and [tailwindContent.test.mjs](../../tests/tailwindContent.test.md) fails if a folder with class names is ever left out. After any change to `tailwind.config.js`, restart `npm run dev`.

---

## UPDATE (6 Dec, later): the panel is blue again, plus a disabled tab

- `THEME.panel` is back to the touch of blue (`border-t-2 border-blue-600 bg-blue-50`) from the approved mockup. The open **card** stays orange; the **panel** under it is light blue.
- New recipe `tabDisabled` (greyed, not clickable) for the Add and Reduce tabs of a product that has not had its first count.
- Row buttons got an orange focus ring (`focus-visible:ring-brand-orange/40`) instead of the browser's black one.

## UPDATE (Week 31 Day 1, Overview in the shared look)
Three recipes were ADDED, nothing changed: `sectionCard` (`rounded-2xl border border-gray-200 bg-white p-4`, the titled Overview box, used by [SectionCard](../components/shared/SectionCard.md)), `hintUp` (green small line, "more than yesterday") and `hintDown` (red). Checked by test 7 in `theme.test.mjs`. `StatCard` was NOT changed; it still serves the Sales page.

## Week 31 Day 4 update: shared tile for the Payments cards

New value statTileDashed ('border-dashed border-gray-300 hover:border-gray-400'), the resting look of a not-set-up tile, used through StatTile tone dashed.

---

## UPDATE (Week 31 Day 5, DRY: one shared look)

Four recipes were added at the end of `THEME`, in the same style as the others: `notice` (the calm amber note box), `outlineButton` (the white header button with a grey border, for Back links), `ctaButton` (the full-width orange call-to-action) and `ctaButtonOff` (its grey twin for a button that cannot be pressed yet). They were first used by the plan screens ([MyPlanView.md](../components/owner/MyPlanView.md), [PlanBoxes.md](../components/site/sell/PlanBoxes.md), [UpgradeCard.md](../components/owner/UpgradeCard.md)). Other older pages still have their own copies of the same amber note and Back button strings; they can switch to these recipes whenever you ask for the DRY audit. Nothing existing changed.
