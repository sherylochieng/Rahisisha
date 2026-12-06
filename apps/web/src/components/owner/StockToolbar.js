'use client';

/**
 * FILE: apps/web/src/components/owner/StockToolbar.js   (Week 30 Day 5, Batch C1b)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/components/owner/StockToolbar.md : guide.
 *  - apps/web/src/components/shared/SearchBox.js, CategoryPicker.js, SortSelect.js : the three controls inside.
 *  - apps/web/src/lib/stockView.js : stockHref() builds the new address, STOCK_SORTS the sort choices.
 *  - apps/web/src/app/(authed)/stock/page.js : renders it and passes the current params.
 *
 * WHY THIS FILE EXISTS: search, category and sort all change the address of the page; this one file does that for all three.
 * WHY IMPORTANT: the address is the single source of truth, so refresh, back button and shared links all keep your view.
 * DANGER: forgetting to reset the page to 1 would leave you on page 3 of a list that now has one page.
 * WHAT IT SOLVES: type "oil", tap Search (or press Enter), the list narrows; tap x and everything returns.
 * SYSTEM DESIGN: client shell. Controls -> StockToolbar -> router.replace(stockHref) -> server page re-reads the API.
 * SYSTEM DESIGN PRINCIPLE: URL as state. The search runs only when you tap Search or press Enter, so 10,000 shops typing send no request per letter.
 * RULES: any change goes back to page 1; replace not push, so Back does not step through every letter; scroll stays put.
 * DECISIONS: the pills stay plain server Links (they need no JavaScript).
 * TRADEOFFS: one more tap than search-as-you-type, but it is clear (same as Orders). (Changed the same day: there is no 350 ms wait any more.)
 * HOW TO USE: <StockToolbar params={{ filter, q, category, sort }} categories={categories} />
 * REUSE IN FUTURE PROJECTS: the Products page toolbar will be this with another href builder.
 * WHEN SOMETHING GOES WRONG: list does not react -> check the address bar changed; if it did, the page is not re-reading the API.
 */

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { STOCK_SORTS, stockHref } from '../../lib/stockView';
import SearchBox from '../shared/SearchBox';
import CategoryPicker from '../shared/CategoryPicker';
import SortSelect from '../shared/SortSelect';

export default function StockToolbar({ params, categories }) {
  const router = useRouter();
  // text: what is in the box right now (it may be ahead of the address while you type).
  const [text, setText] = useState(params.q);
  // latest: always the newest params, so a change never uses an old filter.
  const latest = useRef(params);
  latest.current = params;

  // go: change the address, always back to page 1.
  function go(change) {
    router.replace(stockHref({ ...latest.current, ...change, page: 1 }), { scroll: false });
  }

  // If the address changed from outside (a pill, the Back button), show that search text.
  useEffect(() => {
    setText(params.q);
  }, [params.q]);

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* (6 Dec, phone fix) The search box gets its own full line on a phone (w-full); before it shared a line with the
          category picker and was squeezed under it. From sm up, sm:flex-1 lets it fill the row as before. Category and Sort
          then share the next line, half each. */}
      <div className="flex w-full min-w-0 sm:w-auto sm:flex-1">
      <SearchBox
        value={text}
        onChange={setText}
        onSearch={() => go({ q: text.trim() })}
        onClear={() => {
          setText('');
          go({ q: '' });
        }}
        placeholder="Search by name, SKU or category"
        label="Search the stock"
      />
      </div>
      <CategoryPicker categories={categories} value={params.category} onPick={(category) => go({ category })} />
      <SortSelect id="stock-sort" label="Order of the list" value={params.sort} choices={STOCK_SORTS} onChange={(sort) => go({ sort })} />
    </div>
  );
}
