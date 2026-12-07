/**
 * FILE: apps/web/src/app/(authed)/reports/stock/page.js   (Week 31 Day 2, Stock report: tab A "Money in stock")
 *
 * RELATED FILES:
 *  - apps/web/docs/src/app/reports.stock.page.md : the guide for this file.
 *  - apps/web/src/app/(authed)/reports/stock/loading.js : the grey boxes while it waits.
 *  - apps/web/src/lib/stockReportView.js : every rule (address words, API path, tiles, rows, notes).
 *  - apps/web/src/components/owner/StockReportToolbar.js, StockReportRow.js : the toolbar and the row.
 *  - apps/web/src/components/shared/ : PageHeader, StatTile, SectionCard, ColumnHeaderBar, EmptyState, Pagination.
 *  - apps/web/src/lib/serverApi.js : serverGet (loud on failure).
 *  - apps/api/src/controllers/stockValue.controller.js : GET /v1/reports/stock/value, the numbers it shows.
 *  - apps/web/src/app/(authed)/reports/page.js : the Reports hub that links here.
 *  - apps/web/tests/stockReportLayout.test.mjs : layout rules.
 *
 * WHY THIS FILE EXISTS: "How much money is sitting on my shelf?" Four tiles for the whole shop and a table per product.
 * WHY IMPORTANT: it turns your stock numbers and cost prices into money, so you can see what is tied up and what is not moving.
 * DANGER: serverGet is loud on purpose: a failing API must show an error page, never a calm zero. Keep this a server component.
 * WHAT IT SOLVES: Stock at cost KES 482,300, worth KES 891,000 when sold, KES 36,000 of it not moved in 30 days.
 * SYSTEM DESIGN: layer = page (server). Flow: owner phone -> [this page] -> serverGet /v1/reports/stock/value -> tiles + rows. Never SQL or rules.
 * SYSTEM DESIGN PRINCIPLE: server-first rendering; thin page over pure rules; URL as state.
 * RULES: 1) tiles are the whole shop and never change with the search. 2) a missing cost is told honestly with a link. 3) page numbers only when needed.
 * HOW TO USE: open /reports/stock, or from the Stock page button, the Reports menu or the Dashboard card.
 * REUSE IN FUTURE PROJECTS: any report tab: tiles + a searchable table; copy this page, change the API path and the words.
 * WHEN SOMETHING GOES WRONG: error page -> API off or signed out. Zero everywhere though you have stock -> sizes have no stock numbers, or
 *      products have no size rows (those are "not counted").
 */

import Link from 'next/link';
import { serverGet } from '../../../../lib/serverApi';
import PageHeader from '../../../../components/shared/PageHeader';
import StatTile from '../../../../components/shared/StatTile';
import SectionCard from '../../../../components/shared/SectionCard';
import ColumnHeaderBar from '../../../../components/shared/ColumnHeaderBar';
import EmptyState from '../../../../components/shared/EmptyState';
import Pagination from '../../../../components/shared/Pagination';
import StockReportToolbar from '../../../../components/owner/StockReportToolbar';
import StockReportRow from '../../../../components/owner/StockReportRow';
import {
  parseStockReportParams, stockReportApiPath, stockReportHref, stockReportTiles, stockCostNote, stockReportRows, stockReportEmpty,
  STOCK_REPORT_TABS, STOCK_REPORT_COLUMNS, STOCK_REPORT_GRID,
} from '../../../../lib/stockReportView';

export default async function StockReportPage({ searchParams }) {
  // STEP 1: the address words, made safe.
  const params = parseStockReportParams(await searchParams);

  // STEP 2: the numbers (loud if it fails; loading.js shows grey boxes meanwhile).
  const data = await serverGet(stockReportApiPath(params));

  // STEP 3: the words and shapes, from the pure rules.
  const tiles = stockReportTiles(data?.totals);
  const costNote = stockCostNote(data?.totals);
  const rows = stockReportRows(data?.items);
  const list = data?.list ?? { total: 0, page: 1, pages: 1, pageSize: 20 };
  const categories = data?.categories ?? [];
  const hasAnyStock = (data?.totals?.units ?? 0) > 0;

  return (
    <div className="space-y-6">
      <PageHeader title="Stock report" subtitle="How much money is in your stock. Only you see costs.">
        <Link href="/stock" className="text-sm font-semibold text-brand-orange hover:underline">Back to Stock</Link>
      </PageHeader>

      {/* THE TABS. Real links; the lit one is orange. More tabs are added to STOCK_REPORT_TABS later. */}
      <nav aria-label="Choose a report" className="flex gap-2 overflow-x-auto whitespace-nowrap">
        {STOCK_REPORT_TABS.map((tab) => (
          <Link
            key={tab.key}
            href={tab.href}
            aria-current={tab.key === 'value' ? 'page' : undefined}
            className="shrink-0 rounded-full border border-brand-orange bg-brand-orange px-4 py-2 text-sm font-medium text-white"
          >
            {tab.label}
          </Link>
        ))}
      </nav>

      {/* FOUR NUMBER TILES for the whole shop. */}
      <section aria-label="Stock summary" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map((t) => (
          <StatTile key={t.key} label={t.label} value={t.value} hint={t.hint} />
        ))}
      </section>

      {/* THE TABLE: search, category, sort, page numbers. */}
      <SectionCard title="Stock by product">
        <div className="space-y-3">
          <StockReportToolbar params={params} categories={categories} />
          {rows.length === 0 ? (
            <EmptyState {...stockReportEmpty(params, hasAnyStock)} />
          ) : (
            <>
              <ColumnHeaderBar columns={STOCK_REPORT_COLUMNS} gridClass={`${STOCK_REPORT_GRID} px-2`} />
              <ul className="divide-y divide-gray-100">
                {rows.map((row) => (
                  <li key={row.key}><StockReportRow row={row} /></li>
                ))}
              </ul>
              {list.pages > 1 && (
                <Pagination
                  page={list.page}
                  pages={list.pages}
                  pageSize={list.pageSize}
                  total={list.total}
                  noun="products"
                  hrefFor={(page) => stockReportHref({ ...params, page })}
                />
              )}
            </>
          )}
          {costNote && (
            <p className="text-xs text-gray-500">
              {costNote.text}{' '}
              <Link href={costNote.href} className="font-semibold text-brand-orange hover:underline">{costNote.linkText}</Link>
            </p>
          )}
        </div>
      </SectionCard>
    </div>
  );
}
