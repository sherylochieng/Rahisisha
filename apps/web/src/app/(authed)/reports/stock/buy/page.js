/**
 * FILE: apps/web/src/app/(authed)/reports/stock/buy/page.js   (Week 31 Day 2, Stock report: tab C "What to buy")
 *
 * RELATED FILES:
 *  - apps/web/docs/src/app/reports.stock.buy.page.md : the guide for this file.
 *  - apps/web/src/app/(authed)/reports/stock/buy/loading.js : the grey boxes while it waits.
 *  - apps/web/src/lib/stockBuyView.js : every rule (address words, API path, pills, tiles, rows, share message, empty words).
 *  - apps/web/src/components/owner/StockReportTabs.js, StockBuyRow.js : the tab bar and the row.
 *  - apps/web/src/components/shared/ : PageHeader, StatTile, SectionCard, ColumnHeaderBar, EmptyState, FilterPills.
 *  - apps/web/src/lib/serverApi.js : serverGet (loud on failure).
 *  - apps/api/src/controllers/stockBuy.controller.js : GET /v1/reports/stock/buy, the numbers it shows.
 *  - apps/web/tests/stockBuyLayout.test.mjs : layout rules.
 *
 * WHY THIS FILE EXISTS: "What should I buy?" Four tiles, filter pills, a shopping list per option, and one button to send it on WhatsApp.
 * WHY IMPORTANT: it turns your stock and sales into an order you can send to a supplier in one tap.
 * DANGER: serverGet is loud on purpose: a failing API must show an error page, never a calm empty list. Keep this a server component.
 *      The WhatsApp message must never carry costs or prices (stockBuyShare only writes product, option and quantity).
 * WHAT IT SOLVES: "Floral dress M: 0 left, sold 12, buy 12", and a message "Restock list - Floral dress (M): 12" for your supplier.
 * SYSTEM DESIGN: layer = page (server). Flow: owner phone -> [this page] -> serverGet /v1/reports/stock/buy -> pills + tiles + rows + share link.
 * SYSTEM DESIGN PRINCIPLE: server-first rendering; thin page over pure rules; URL as state (the filter).
 * RULES: 0) the first three tiles are filters (they link, show an arrow and light when chosen); Units to buy is a read-out. 1) tiles and pill counts are the whole list and never change with the filter. 2) the share button sends the rows you see.
 *      3) no share button when the list is empty. 4) a note says counts are per option (a size, a litre amount, a colour...).
 * HOW TO USE: open /reports/stock/buy, or tap the What to buy tab on the Stock report.
 * REUSE IN FUTURE PROJECTS: any "what to reorder" page: pills, tiles, a table and a plain share link.
 * WHEN SOMETHING GOES WRONG: error page -> API off or signed out. An empty list though you are short -> nothing sold in 30 days, or the
 *      product is a draft.
 */

import Link from 'next/link';
import { serverGet } from '../../../../../lib/serverApi';
import PageHeader from '../../../../../components/shared/PageHeader';
import StatTile from '../../../../../components/shared/StatTile';
import SectionCard from '../../../../../components/shared/SectionCard';
import ColumnHeaderBar from '../../../../../components/shared/ColumnHeaderBar';
import EmptyState from '../../../../../components/shared/EmptyState';
import FilterPills from '../../../../../components/shared/FilterPills';
import StockReportTabs from '../../../../../components/owner/StockReportTabs';
import StockBuyRow from '../../../../../components/owner/StockBuyRow';
import {
  parseStockBuyParams, stockBuyApiPath, stockBuyPills, stockBuyTiles, stockBuyRows, stockBuyShare, stockBuyEmpty,
  STOCK_BUY_COLUMNS, STOCK_BUY_GRID,
} from '../../../../../lib/stockBuyView';

export default async function StockBuyPage({ searchParams }) {
  // STEP 1: the address word, made safe.
  const params = parseStockBuyParams(await searchParams);

  // STEP 2: the numbers (loud if it fails; loading.js shows grey boxes meanwhile).
  const data = await serverGet(stockBuyApiPath(params));

  // STEP 3: the words and shapes, from the pure rules.
  const tiles = stockBuyTiles(data?.totals, params);
  const pills = stockBuyPills(data?.totals);
  const rows = stockBuyRows(data?.items);
  const share = stockBuyShare(data?.items);

  return (
    <div className="space-y-6">
      <PageHeader title="Stock report" subtitle="What to buy: items that are low or sold out and still selling.">
        <Link href="/stock" className="text-sm font-semibold text-brand-orange hover:underline">Back to Stock</Link>
      </PageHeader>

      {/* THE TABS. Same bar as the other tabs; "What to buy" is lit. */}
      <StockReportTabs current="buy" />

      {/* FOUR NUMBER TILES for the whole list. */}
      <section aria-label="What to buy summary" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map((x) => (
          <StatTile key={x.key} label={x.label} value={x.value} hint={x.hint} active={x.active} href={x.href} />
        ))}
      </section>

      {/* THE FILTER PILLS: All, Sold out, Running low, each with its count. */}
      <FilterPills label="Filter the list" items={pills} current={params.filter} />

      {/* THE SHOPPING LIST. */}
      <SectionCard
        title="Shopping list"
        aside={
          share && (
            <a
              href={share.href}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full bg-brand-orange px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
            >
              Share list on WhatsApp
            </a>
          )
        }
      >
        <div className="space-y-3">
          {rows.length === 0 ? (
            <EmptyState {...stockBuyEmpty(params, data?.totals)} />
          ) : (
            <>
              <ColumnHeaderBar columns={STOCK_BUY_COLUMNS} gridClass={`${STOCK_BUY_GRID} px-2`} />
              <ul className="divide-y divide-gray-100">
                {rows.map((row) => (
                  <li key={row.key}><StockBuyRow row={row} /></li>
                ))}
              </ul>
              {data?.capped && <p className="text-xs text-gray-500">Showing the first {data.shown} items, fastest sellers first.</p>}
            </>
          )}
          <p className="text-xs text-gray-500">
            The suggestion is what you sold in the last 30 days minus what you have left. Counts here are per option (a size, a litre amount, a colour), so they can differ from
            the Stock page, which counts per product. The WhatsApp message has no prices or costs.
          </p>
        </div>
      </SectionCard>
    </div>
  );
}
