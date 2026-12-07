'use client';

/**
 * FILE: apps/web/src/components/owner/SalesToolbar.js   (Week 31 Day 1, Sales page: search, category and sort for the products table)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/components/owner/SalesToolbar.md : the guide for this file.
 *  - apps/web/src/components/owner/TodayToolbar.js, StockToolbar.js : the toolbars this follows (same controls, same URL-as-state idea).
 *  - apps/web/src/components/shared/SearchBox.js, CategoryPicker.js, SortSelect.js : the three controls inside.
 *  - apps/web/src/lib/salesProductsView.js : salesPageHref builds the new address; SALES_SORT_CHOICES are the sort words.
 *  - apps/web/src/app/(authed)/sales/page.js : renders it and passes the current options and the category menu.
 *  - apps/web/tests/salesLayout.test.mjs : checks this file keeps its rules.
 *
 * WHY THIS FILE EXISTS: searching, sorting and picking a category all change the address of the Sales page; one component does all three.
 * WHY IMPORTANT: the address is the single source of truth, so refresh, Back and a shared link keep the same table.
 * DANGER: not returning to page 1 on a change leaves you on page 3 of a table that now has one page. Fetching from here would split the truth.
 * WHAT IT SOLVES: "Which shoes made me the most profit this month?": pick Shoes, choose Most profit.
 * SYSTEM DESIGN: client shell. Controls -> SalesToolbar -> router.replace(salesPageHref) -> server page re-asks the API, which searches,
 *      sorts and pages every row. Search runs on tap or Enter (no request per letter).
 * SYSTEM DESIGN PRINCIPLE: URL as state; DRY (shared controls and the lib's address builder); thin shell over a pure lib.
 * RULES: every change goes back to page 1; replace not push; scroll stays; the category menu shows only when the API sent categories.
 * HOW TO USE: <SalesToolbar params={params} categories={categories} />
 * REUSE IN FUTURE PROJECTS: any report table: swap the href builder and sort choices. Checklist: this file, the lib, the three shared controls.
 * WHEN SOMETHING GOES WRONG: nothing happens when you tap Search -> the address changed but the page did not re-read searchParams.
 *      No category menu -> no products sold in this period (the API sent none).
 */

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { SALES_SORT_CHOICES, salesPageHref } from '../../lib/salesProductsView';
import SearchBox from '../shared/SearchBox';
import CategoryPicker from '../shared/CategoryPicker';
import SortSelect from '../shared/SortSelect';

// SalesToolbar: params are the parsed address options; categories are [{slug,name,count}] from the API.
export default function SalesToolbar({ params, categories }) {
  const router = useRouter();
  // text: what is in the box now (it may be ahead of the address while you type).
  const [text, setText] = useState(params.q);
  // latest: always the newest params, so a change never uses an old period or sort.
  const latest = useRef(params);
  latest.current = params;

  // go: change the address, always back to page 1.
  function go(change) {
    router.replace(salesPageHref({ ...latest.current, ...change, page: 1 }), { scroll: false });
  }

  // If the address changed from outside (a period tab, the Back button), show that search text.
  useEffect(() => {
    setText(params.q);
  }, [params.q]);

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* The search box gets its own full line on a phone, like Stock and Today. */}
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
          label="Search the products sold"
        />
      </div>
      {(categories ?? []).length > 0 && (
        <CategoryPicker categories={categories} value={params.category} onPick={(category) => go({ category })} />
      )}
      <SortSelect id="sales-sort" label="Order of the table" value={params.sort} choices={SALES_SORT_CHOICES} onChange={(sort) => go({ sort })} />
    </div>
  );
}
