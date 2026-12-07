/**
 * FILE: apps/web/src/app/(authed)/customers/page.js   (Week 31 Day 2, Customers page)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/app/customers.page.md : the guide for this file.
 *  - apps/web/src/app/(authed)/customers/loading.js : the grey boxes while it waits.
 *  - apps/web/src/app/(authed)/customers/[id]/page.js : where a row leads.
 *  - apps/web/src/lib/customersView.js : every rule (address words, API path, tiles, rows, empty words).
 *  - apps/web/src/components/owner/CustomersToolbar.js, CustomerRow.js : the search/sort bar and the row.
 *  - apps/web/src/components/shared/ : PageHeader, StatTile, SectionCard, ColumnHeaderBar, EmptyState, Pagination.
 *  - apps/web/src/lib/serverApi.js : serverGet (loud on failure).
 *  - apps/web/src/lib/ownerShop.js : the shop name and link for the WhatsApp messages on each row (Week 31 Day 2).
 *  - apps/api/src/controllers/customers.controller.js : GET /v1/customers, the numbers it shows.
 *  - apps/web/tests/customersLayout.test.mjs : layout rules.
 *
 * WHY THIS FILE EXISTS: "Who buys from me, who is new, who comes back, who has gone quiet?" Four tiles, search, sort, and a table.
 * WHY IMPORTANT: it turns your orders into people you can message, which is how a small shop gets repeat sales.
 * DANGER: serverGet is loud on purpose: a failing API must show an error page, never a calm empty list. Keep this a server component.
 *      Phone numbers are private to the shop; this page is behind sign-in.
 * WHAT IT SOLVES: "Mercy Atieno: gone quiet, last order 74 days ago" is one tap from a ready WhatsApp message.
 * SYSTEM DESIGN: layer = page (server). Flow: owner phone -> [this page] -> serverGet /v1/customers -> tiles + toolbar + rows + pagination.
 * SYSTEM DESIGN PRINCIPLE: server-first rendering; thin page over pure rules; URL as state (filter, search, sort, page).
 * RULES: 0) the four tiles are filters (link, arrow, lit when chosen). 1) tiles never change with the search. 2) only people with a paid
 *      order are listed. 3) 20 per page. 4) a row opens the customer page.
 * HOW TO USE: open /customers from the menu.
 * REUSE IN FUTURE PROJECTS: any client list with segments: tiles, search, sort, table.
 * WHEN SOMETHING GOES WRONG: error page -> API off or signed out. A customer is missing -> they never paid.
 */

import { serverGet } from '../../../lib/serverApi';
import { ownerShop } from '../../../lib/ownerShop';
import PageHeader from '../../../components/shared/PageHeader';
import StatTile from '../../../components/shared/StatTile';
import SectionCard from '../../../components/shared/SectionCard';
import ColumnHeaderBar from '../../../components/shared/ColumnHeaderBar';
import EmptyState from '../../../components/shared/EmptyState';
import Pagination from '../../../components/shared/Pagination';
import CustomersToolbar from '../../../components/owner/CustomersToolbar';
import CustomerRow from '../../../components/owner/CustomerRow';
import {
  parseCustomersParams, customersApiPath, customersHref, customersTiles, customersRows, customersEmpty,
  CUSTOMERS_COLUMNS, CUSTOMERS_GRID,
} from '../../../lib/customersView';

export default async function CustomersPage({ searchParams }) {
  // 1) Safe words from the address.
  const params = parseCustomersParams(await searchParams);

  // 2) Ask the API. Loud on failure on purpose.
  const data = await serverGet(customersApiPath(params));

  // 3) Plain objects for the screen.
  const tiles = customersTiles(data?.totals, params);
  // (Week 31 Day 2) the shop name and link go into each row's WhatsApp message.
  const shop = await ownerShop();
  const rows = customersRows(data?.items, { shopName: shop.name, shopUrl: shop.url });
  const list = data?.list ?? { total: 0, page: 1, pages: 1, pageSize: 20 };

  return (
    <div className="space-y-6">
      <PageHeader title="Customers" subtitle="People who have paid you, and who to message next." />

      {/* FOUR TILES for the whole shop. All four are filters. */}
      <section aria-label="Customers summary" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map((x) => (
          <StatTile key={x.key} label={x.label} value={x.value} hint={x.hint} active={x.active} href={x.href} />
        ))}
      </section>

      {/* SEARCH and SORT. */}
      <CustomersToolbar params={params} />

      {/* THE TABLE. */}
      <SectionCard title="Your customers">
        <div className="space-y-3">
          {rows.length === 0 ? (
            <EmptyState {...customersEmpty(params, data?.totals)} />
          ) : (
            <>
              <ColumnHeaderBar columns={CUSTOMERS_COLUMNS} gridClass={`${CUSTOMERS_GRID} px-2`} />
              <ul className="divide-y divide-gray-100">
                {rows.map((row) => (
                  <li key={row.key}><CustomerRow row={row} /></li>
                ))}
              </ul>
              <Pagination
                page={list.page}
                pages={list.pages}
                pageSize={list.pageSize}
                total={list.total}
                noun="customers"
                hrefFor={(page) => customersHref({ ...params, page })}
              />
            </>
          )}
          <p className="text-xs text-gray-500">
            Only people with at least one paid order are listed. Spent counts paid orders only, so it agrees with the Sales page.
          </p>
        </div>
      </SectionCard>
    </div>
  );
}
