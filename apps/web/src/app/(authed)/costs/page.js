/**
 * FILE: apps/web/src/app/(authed)/costs/page.js   (Week 31 Day 2, "Add costs" quick list: the page)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/app/costs.page.md : the guide for this file.
 *  - apps/web/src/app/(authed)/costs/loading.js : the grey boxes shown while this page waits.
 *  - apps/web/src/components/owner/AddCostsForm.js : the form (client) it draws.
 *  - apps/web/src/lib/costsView.js : parseCostsPageParams, costsApiPath, costsHref, costRows.
 *  - apps/web/src/lib/serverApi.js : serverGet (loud on failure).
 *  - apps/web/src/components/shared/Pagination.js, SectionCard.js, PageHeader.js, EmptyState.js : the shared kit.
 *  - apps/api/src/controllers/costs.controller.js : GET /v1/costs, the list it reads.
 *  - apps/web/src/app/(authed)/sales/page.js, today/page.js : the two pages that link here.
 *  - apps/web/tests/costsLayout.test.mjs : layout rules.
 *
 * WHY THIS FILE EXISTS: one place to type the cost of every product that was sold without one, so Sales profit shows.
 * WHY IMPORTANT: profit is the number owners care about most; this is the fastest road from "profit unknown" to a real profit.
 * DANGER: serverGet is loud on purpose: if the API fails you must see an error page, not a calm empty list that says "all done".
 *      The page must stay a server component (the form is the only client part).
 * WHAT IT SOLVES: 41 products sold without a cost: you open /costs, type a cost for the biggest sellers, tap Save costs, profit appears.
 *
 * SYSTEM DESIGN: layer = page (server). Flow: Owner phone -> [costs page] -> serverGet /v1/costs -> costRows -> AddCostsForm -> POST /v1/costs.
 *      In: ?page. Out: the page. Never: SQL, or a rule (costsView owns them). 10,000 shops: one small request per visit.
 * SYSTEM DESIGN PRINCIPLE: server-first rendering, thin page over pure rules, one source of truth for the address (costsView).
 * RULES: 1) a bad ?page becomes 1. 2) an empty list shows a calm "all done" box. 3) page numbers only when there is more than one page.
 * HOW TO USE: link to it with href="/costs" (the Sales note and the Today footnote do).
 * REUSE IN FUTURE PROJECTS: any "fix the gaps" page: server list + one client form. Copy this page, change the API path and the words.
 * WHEN SOMETHING GOES WRONG: error page -> the API is off or you are signed out. Always empty but Sales says costs are missing -> check
 *      GET /v1/costs in the network tab.
 */

import Link from 'next/link';
import { serverGet } from '../../../lib/serverApi';
import PageHeader from '../../../components/shared/PageHeader';
import SectionCard from '../../../components/shared/SectionCard';
import EmptyState from '../../../components/shared/EmptyState';
import Pagination from '../../../components/shared/Pagination';
import AddCostsForm from '../../../components/owner/AddCostsForm';
import { parseCostsPageParams, costsApiPath, costsHref, costRows } from '../../../lib/costsView';

export default async function CostsPage({ searchParams }) {
  // STEP 1: the address word (page), made safe.
  const params = parseCostsPageParams(await searchParams);

  // STEP 2: the list from the API (loud if it fails; loading.js shows grey boxes meanwhile).
  const data = await serverGet(costsApiPath(params));
  const rows = costRows(data?.items);
  const list = data?.list ?? { total: 0, page: 1, pages: 1, pageSize: 20 };

  return (
    <div className="space-y-6">
      <PageHeader title="Add costs" subtitle="Type what each product cost you, and your profit shows. Only you see costs.">
        <Link href="/sales" className="text-sm font-semibold text-brand-orange hover:underline">Back to Sales</Link>
      </PageHeader>

      <SectionCard title="Products sold with no cost yet">
        {rows.length === 0 ? (
          <EmptyState title="All your sales have a cost" message="Every product you sold has a cost price, so your profit is complete." />
        ) : (
          <>
            {/* key={page}: moving to another page starts the boxes clean. */}
            <AddCostsForm key={list.page} rows={rows} />
            <p className="mt-3 text-xs text-gray-500">Costs are saved for the products on this page. Save before you go to the next page.</p>
            {list.pages > 1 && (
              <div className="mt-4">
                <Pagination
                  page={list.page}
                  pages={list.pages}
                  pageSize={list.pageSize}
                  total={list.total}
                  noun="products"
                  hrefFor={(page) => costsHref({ page })}
                />
              </div>
            )}
          </>
        )}
      </SectionCard>
    </div>
  );
}
