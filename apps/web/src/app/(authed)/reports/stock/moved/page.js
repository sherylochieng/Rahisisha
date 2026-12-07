/**
 * FILE: apps/web/src/app/(authed)/reports/stock/moved/page.js   (Week 31 Day 2, Stock report: tab B "What moved")
 *
 * RELATED FILES:
 *  - apps/web/docs/src/app/reports.stock.moved.page.md : the guide for this file.
 *  - apps/web/src/app/(authed)/reports/stock/moved/loading.js : the grey boxes while it waits.
 *  - apps/web/src/lib/stockMovedView.js : every rule (address words, API path, tiles, reasons, rows, empty words).
 *  - apps/web/src/components/owner/StockReportTabs.js, StockMovedToolbar.js, StockMovedRow.js : the tab bar, toolbar and row.
 *  - apps/web/src/components/shared/ : PageHeader, StatTile, SectionCard, ColumnHeaderBar, EmptyState, Pagination, FilterPills.
 *  - apps/web/src/lib/serverApi.js : serverGet (loud on failure).
 *  - apps/api/src/controllers/stockMoved.controller.js : GET /v1/reports/stock/moved, the numbers it shows.
 *  - apps/web/src/app/(authed)/reports/stock/page.js : tab A, the sibling tab.
 *  - apps/web/tests/stockMovedLayout.test.mjs : layout rules.
 *
 * WHY THIS FILE EXISTS: "Where did my stock go?" Four tiles for the whole shop, where the losses went, and a table per product.
 * WHY IMPORTANT: it explains your stock numbers in plain words and shows losses (damaged, lost) so you can act on them.
 * DANGER: serverGet is loud on purpose: a failing API must show an error page, never a calm zero. Keep this a server component.
 * WHAT IT SOLVES: 30 days: added 64, sold 55, lost 2, count -3; "Where the 2 went: Damaged 1, Returned to supplier 1".
 * SYSTEM DESIGN: layer = page (server). Flow: owner phone -> [this page] -> serverGet /v1/reports/stock/moved -> tiles + reasons + rows. Never SQL or rules.
 * SYSTEM DESIGN PRINCIPLE: server-first rendering; thin page over pure rules; URL as state (the period too).
 * RULES: 1) tiles and reasons are the whole shop and never change with the search. 2) the period pills keep your search. 3) page numbers only when needed.
 * HOW TO USE: open /reports/stock/moved, or tap the "What moved" tab on the Stock report.
 * REUSE IN FUTURE PROJECTS: any report tab: tabs + period pills + tiles + a searchable table; copy this page, change the API path and the words.
 * WHEN SOMETHING GOES WRONG: error page -> API off or signed out. All zeros though you sold things -> the period holds no stock book rows yet.
 */

import Link from 'next/link';
import { serverGet } from '../../../../../lib/serverApi';
import PageHeader from '../../../../../components/shared/PageHeader';
import StatTile from '../../../../../components/shared/StatTile';
import SectionCard from '../../../../../components/shared/SectionCard';
import ColumnHeaderBar from '../../../../../components/shared/ColumnHeaderBar';
import EmptyState from '../../../../../components/shared/EmptyState';
import Pagination from '../../../../../components/shared/Pagination';
import FilterPills from '../../../../../components/shared/FilterPills';
import StockReportTabs from '../../../../../components/owner/StockReportTabs';
import StockMovedToolbar from '../../../../../components/owner/StockMovedToolbar';
import StockMovedRow from '../../../../../components/owner/StockMovedRow';
import {
  parseStockMovedParams, stockMovedApiPath, stockMovedHref, stockMovedPills, stockMovedTiles, stockMovedReasons, stockMovedRows,
  stockMovedEmpty, STOCK_MOVED_COLUMNS, STOCK_MOVED_GRID,
} from '../../../../../lib/stockMovedView';

export default async function StockMovedPage({ searchParams }) {
  // STEP 1: the address words, made safe.
  const params = parseStockMovedParams(await searchParams);

  // STEP 2: the numbers (loud if it fails; loading.js shows grey boxes meanwhile).
  const data = await serverGet(stockMovedApiPath(params));

  // STEP 3: the words and shapes, from the pure rules.
  const tiles = stockMovedTiles(data?.totals);
  const reasons = stockMovedReasons(data?.reasons, data?.totals?.lost);
  const rows = stockMovedRows(data?.items);
  const list = data?.list ?? { total: 0, page: 1, pages: 1, pageSize: 20 };
  const categories = data?.categories ?? [];
  const t = data?.totals ?? {};
  const hasAnyMovement = (t.added ?? 0) + (t.sold ?? 0) + (t.lost ?? 0) > 0 || (t.counted ?? 0) !== 0;

  return (
    <div className="space-y-6">
      <PageHeader title="Stock report" subtitle="Where your stock went: added, sold, lost and counted.">
        <Link href="/stock" className="text-sm font-semibold text-brand-orange hover:underline">Back to Stock</Link>
      </PageHeader>

      {/* THE TABS. Same bar as tab A; "What moved" is lit. */}
      <StockReportTabs current="moved" />

      {/* THE PERIOD PILLS: 7 days, 30 days, This month. They keep your search and sort. */}
      <FilterPills label="Choose a period" items={stockMovedPills(params)} current={params.period} />

      {/* FOUR NUMBER TILES for the whole shop. */}
      <section aria-label="Stock movement summary" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map((x) => (
          <StatTile key={x.key} label={x.label} value={x.value} hint={x.hint} />
        ))}
      </section>

      {/* WHERE THE LOSSES WENT: one bar per reason. */}
      <SectionCard title={reasons.title}>
        {reasons.empty ? (
          <p className="text-sm text-gray-500">{reasons.empty}</p>
        ) : (
          <ul className="space-y-3">
            {reasons.rows.map((r) => (
              <li key={r.key} className="flex items-center gap-3">
                <span className="w-40 shrink-0 truncate text-sm text-gray-700">{r.label}</span>
                <span className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-gray-100">
                  <span className="block h-2 rounded-full bg-brand-orange" style={{ width: `${r.widthPct}%` }} />
                </span>
                <span className="w-8 shrink-0 text-right text-sm font-semibold text-brand-navy">{r.unitsText}</span>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>

      {/* THE TABLE: search, category, sort, page numbers. */}
      <SectionCard title="Products that moved">
        <div className="space-y-3">
          <StockMovedToolbar params={params} categories={categories} />
          {rows.length === 0 ? (
            <EmptyState {...stockMovedEmpty(params, hasAnyMovement)} />
          ) : (
            <>
              <ColumnHeaderBar columns={STOCK_MOVED_COLUMNS} gridClass={`${STOCK_MOVED_GRID} px-2`} />
              <ul className="divide-y divide-gray-100">
                {rows.map((row) => (
                  <li key={row.key}><StockMovedRow row={row} /></li>
                ))}
              </ul>
              {list.pages > 1 && (
                <Pagination
                  page={list.page}
                  pages={list.pages}
                  pageSize={list.pageSize}
                  total={list.total}
                  noun="products"
                  hrefFor={(page) => stockMovedHref({ ...params, page })}
                />
              )}
            </>
          )}
        </div>
      </SectionCard>
    </div>
  );
}
