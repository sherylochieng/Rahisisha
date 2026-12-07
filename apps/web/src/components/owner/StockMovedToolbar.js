'use client';

/**
 * FILE: apps/web/src/components/owner/StockMovedToolbar.js   (Week 31 Day 2, Stock report tab B: search, category, sort)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/components/owner/StockMovedToolbar.md : the guide for this file.
 *  - apps/web/src/lib/stockMovedView.js : STOCK_MOVED_SORTS, stockMovedHref (the address it writes).
 *  - apps/web/src/components/shared/SearchBox.js, CategoryPicker.js, SortSelect.js : the shared pieces it arranges.
 *  - apps/web/src/components/owner/StockReportToolbar.js : the tab A sibling it is modelled on.
 *  - apps/web/src/app/(authed)/reports/stock/moved/page.js : the page that draws it.
 *  - apps/web/tests/stockMovedLayout.test.mjs : layout rules.
 *
 * WHY THIS FILE EXISTS: the row of search box, category and sort above the "Products that moved" table. It only changes the address.
 * WHY IMPORTANT: the address is the state, so Back, refresh and sharing a link all work, and the period you picked is kept.
 * DANGER: every change must go back to page 1, and must keep the period (latest.current carries it). router.replace, not push, so Back is not
 *      filled with steps.
 * WHAT IT SOLVES: on 7 days, type "dress", Enter: the table shows dresses for 7 days, on page 1.
 * SYSTEM DESIGN: layer = component (client). Flow: you -> [toolbar] -> router.replace(address) -> server page -> API. Never fetches.
 * SYSTEM DESIGN PRINCIPLE: URL as state; thin shell over shared parts (DRY).
 * RULES: 1) each change returns to page 1. 2) latest ref so a change never uses old words. 3) the text box follows the address (Back button).
 * HOW TO USE: <StockMovedToolbar params={params} categories={categories} />
 * REUSE IN FUTURE PROJECTS: any list page: swap the href builder and the sort choices.
 * WHEN SOMETHING GOES WRONG: a search resets the period -> go() lost ...latest.current. A change keeps an old page -> go() lost page: 1.
 */

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { STOCK_MOVED_SORTS, stockMovedHref } from '../../lib/stockMovedView';
import SearchBox from '../shared/SearchBox';
import CategoryPicker from '../shared/CategoryPicker';
import SortSelect from '../shared/SortSelect';

export default function StockMovedToolbar({ params, categories }) {
  const router = useRouter();
  // text: what is in the box now (it may be ahead of the address while you type).
  const [text, setText] = useState(params.q);
  // latest: always the newest params (period included), so a change never uses an old sort, category or period.
  const latest = useRef(params);
  latest.current = params;

  // go: change the address, always back to page 1.
  function go(change) {
    router.replace(stockMovedHref({ ...latest.current, ...change, page: 1 }), { scroll: false });
  }

  // If the address changed from outside (the Back button or a period pill), show that search text.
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
          label="Search the products that moved"
        />
      </div>
      {(categories ?? []).length > 0 && (
        <CategoryPicker categories={categories} value={params.category} onPick={(category) => go({ category })} />
      )}
      <SortSelect id="stock-moved-sort" label="Order of the table" value={params.sort} choices={STOCK_MOVED_SORTS} onChange={(sort) => go({ sort })} />
    </div>
  );
}
