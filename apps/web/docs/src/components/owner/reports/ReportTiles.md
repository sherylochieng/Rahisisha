# ReportTiles.js

**FILE: apps/web/src/components/owner/reports/ReportTiles.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/components/owner/reports/ReportTiles.js](../../../../../src/components/owner/reports/ReportTiles.js) : the code itself.
- [apps/web/docs/src/components/owner/reports/ReportTiles.md](ReportTiles.md) : its own guide
- [apps/web/src/components/shared/StatTile.js](../../../../../src/components/shared/StatTile.js) : draws each tile
- [apps/web/src/lib/reportsView.js](../../../../../src/lib/reportsView.js) : makes the tiles array
- [apps/web/src/app/(authed)/reports/payments/page.js](../../../../../src/app/%28authed%29/reports/payments/page.js) : uses it
- [apps/web/src/app/(authed)/reports/unpaid/page.js](../../../../../src/app/%28authed%29/reports/unpaid/page.js) : uses it
- [apps/web/src/app/(authed)/reports/sales/page.js](../../../../../src/app/%28authed%29/reports/sales/page.js) : uses it

## WHY THIS FILE EXISTS

A row of number tiles, the same on all three reports.

## WHY IMPORTANT

One look for every report number; a tile that looks different would feel like a different app.

## DANGER

If tiles is empty nothing is drawn; never pass raw cents, pass formatted text.

## WHAT IT SOLVES

Real life: Received KES 84,300, Paid orders 46, Average order KES 1,833 across the top.

## SYSTEM DESIGN PRINCIPLE

DRY: StatTile is shared; this is only the grid.

## SYSTEM DESIGN

Layer: component. Flow: reportsView -> tiles -> [ReportTiles] -> StatTile. Must never: do sums.

## RULES

Tiles are not links (no arrow); a tile with attention true is lit soft orange.

## WHY IT IS USED

Used by every report page.

## PRACTICAL EXAMPLE

<ReportTiles tiles={view.tiles} />

## DECISIONS

A tiny component rather than repeating a grid on three pages.

## WHERE USED

See RELATED FILES.

## TRADEOFFS

Gain: one grid. Cost: one more file.

## HOW TO USE

Pass view.tiles.

## REUSE IN FUTURE PROJECTS

1. A salon booking app: the Takings and Unpaid deposits pages. 2. A school fee tracker: Fees received and Outstanding pages. Copy the file, change the words and the API path.

## WHEN SOMETHING GOES WRONG

A tile shows a dash -> its value was null.

## EXPLAINED PIECE BY PIECE

A grid with one StatTile per item.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import StatTile from '../../shared/StatTile';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export default function ReportTiles({ tiles }) {
  if (!Array.isArray(tiles) || tiles.length === 0) return null;
  const cols = tiles.length >= 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2';
  return (
    <section aria-label="Totals" className={`grid grid-cols-1 gap-3 ${cols}`}>
      {tiles.map((t) => (
        <StatTile key={t.label} label={t.label} value={t.value} hint={t.hint} tone={t.attention ? 'attention' : 'plain'} />
      ))}
    </section>
  );
}
```

ReportTiles: columns follow the count so two tiles do not leave a hole.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

A tile shows a dash -> its value was null.

## If you only read this part

- **Why This File Exists:**   A row of number tiles, the same on all three reports.
- **What It Solves:**   Real life: Received KES 84,300, Paid orders 46, Average order KES 1,833 across the top.
- **How To Use:**   Pass view.tiles.
