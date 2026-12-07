'use client';

/**
 * FILE: apps/web/src/components/owner/StockReportToolbar.js   (Week 31 Day 2, Stock report tab A: search, category, sort)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/components/owner/StockReportToolbar.md : the guide for this file.
 *  - apps/web/src/lib/stockReportView.js : STOCK_REPORT_SORTS, stockReportHref (the address it writes).
 *  - apps/web/src/components/shared/SearchBox.js, CategoryPicker.js, SortSelect.js : the shared pieces it arranges.
 *  - apps/web/src/components/owner/SalesToolbar.js : the sibling it is modelled on.
 *  - apps/web/src/app/(authed)/reports/stock/page.js : the page that draws it.
 *  - apps/web/tests/stockReportLayout.test.mjs : layout rules.
 *
 * WHY THIS FILE EXISTS: the row of search box, category and sort above the table. It only changes the address; the server page does the rest.
 * WHY IMPORTANT: the address is the state, so Back, refresh and sharing a link all work.
 * DANGER: every change must go back to page 1 (page 4 of a new search may not exist). If router.replace is swapped for push, Back fills with steps.
 * WHAT IT SOLVES: type "dress", press Enter, the table shows dresses only, on page 1.
 * SYSTEM DESIGN: layer = component (client). Flow: you -> [toolbar] -> router.replace(address) -> server page -> API. Never fetches. A phone: search gets its own line.
 * SYSTEM DESIGN PRINCIPLE: URL as state; thin shell over shared parts (DRY).
 * RULES: 1) each change returns to page 1. 2) latest ref so a change never uses old words. 3) the text box follows the address (Back button).
 * HOW TO USE: <StockReportToolbar params={params} categories={categories} />
 * REUSE IN FUTURE PROJECTS: any list page: swap the href builder and the sort choices.
 * WHEN SOMETHING GOES WRONG: a change keeps an old page number -> go() lost page: 1. The box shows an old word after Back -> the effect on params.q is missing.
 */

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { STOCK_REPORT_SORTS, stockReportHref } from '../../lib/stockReportView';
import SearchBox from '../shared/SearchBox';
import CategoryPicker from '../shared/CategoryPicker';
import SortSelect from '../shared/SortSelect';

export default function StockReportToolbar({ params, categories }) {
  const router = useRouter();
  // text: what is in the box now (it may be ahead of the address while you type).
  const [text, setText] = useState(params.q);
  // latest: always the newest params, so a change never uses an old sort or category.
  const latest = useRef(params);
  latest.current = params;

  // go: change the address, always back to page 1.
  function go(change) {
    router.replace(stockReportHref({ ...latest.current, ...change, page: 1 }), { scroll: false });
  }

  // If the address changed from outside (the Back button), show that search text.
  useEffect(() => {
    setText(params.q);
  }, [params.q]);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex w-full min-w-0 sm:w-auto sm:flex-1">
        <SearchBox
          value={text}
          onChange={setText}
          onSearch={() => go({ q: text.trim() })}
          onClear={() => {
            setText('');
            go({ q: '' });
          }}
          placeholder="Search products"
          label="Search the stock report"
        />
      </div>
      {(categories ?? []).length > 0 && (
        <CategoryPicker categories={categories} value={params.category} onPick={(category) => go({ category })} />
      )}
      <SortSelect id="stock-report-sort" label="Order of the table" value={params.sort} choices={STOCK_REPORT_SORTS} onChange={(sort) => go({ sort })} />
    </div>
  );
}
