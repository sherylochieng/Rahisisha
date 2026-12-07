'use client';

/**
 * FILE: apps/web/src/components/owner/TodayToolbar.js   (Week 31 Day 1, Today page: search, sort and category)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/components/owner/TodayToolbar.md : the guide for this file.
 *  - apps/web/src/components/owner/StockToolbar.js : the model this follows (same controls, same URL-as-state idea).
 *  - apps/web/src/components/shared/SearchBox.js, CategoryPicker.js, SortSelect.js : the three controls inside.
 *  - apps/web/src/lib/todayView.js : todayHref builds the new address; todayToolbar, todaySortChoices, todayPlaceholder decide what shows.
 *  - apps/web/src/app/(authed)/today/page.js : renders it and passes the current options.
 *  - apps/web/tests/todayLayout.test.mjs : checks this file keeps its rules.
 *
 * WHY THIS FILE EXISTS: searching, sorting and picking a category change the address of the Today page; this one file does that for all three.
 * WHY IMPORTANT: the address is the single source of truth, so refresh, Back and shared links keep your view.
 * DANGER: forgetting to go back to page 1 on a change leaves you on page 3 of a list that now has one page.
 * WHAT IT SOLVES: "Find Mary's order", "show newest first", "only the Dresses I must restock".
 * SYSTEM DESIGN: client shell. Controls -> TodayToolbar -> router.replace(todayHref) -> server page re-asks the API. The API does the
 *      searching, sorting and paging, so it covers every row, not only the 20 you see.
 * SYSTEM DESIGN PRINCIPLE: URL as state; DRY (the shared controls and the lib's address builder); search runs on tap or Enter, not per letter.
 * RULES: every change returns to page 1; replace, not push; scroll stays put; the sort box and category menu show only when the lib says so.
 * HOW TO USE: <TodayToolbar params={params} categories={categories} />
 * REUSE IN FUTURE PROJECTS: any "to-do list" page: swap todayHref and the lib's choices. Checklist: this file, the lib, the three shared controls.
 * WHEN SOMETHING GOES WRONG: list does not react -> the address changed but the page is cached: check the page reads searchParams.
 *      Category menu missing -> the API sent no categories for this tile (that is normal for Customers waiting).
 */

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { todayHref, todaySortChoices, todayToolbar, todayPlaceholder } from '../../lib/todayView';
import SearchBox from '../shared/SearchBox';
import CategoryPicker from '../shared/CategoryPicker';
import SortSelect from '../shared/SortSelect';

// TodayToolbar: params are the parsed address options; categories are [{slug,name,count}] from the API.
export default function TodayToolbar({ params, categories }) {
  const router = useRouter();
  // text: what is in the box now (it may be ahead of the address while you type).
  const [text, setText] = useState(params.q);
  // latest: always the newest params, so a change never uses an old filter.
  const latest = useRef(params);
  latest.current = params;

  // show: which controls this tile gets (pure rule in the lib).
  const show = todayToolbar(params, categories);

  // go: change the address, always back to page 1.
  function go(change) {
    router.replace(todayHref({ ...latest.current, ...change, page: 1 }), { scroll: false });
  }

  // If the address changed from outside (a tile, the Back button), show that search text.
  useEffect(() => {
    setText(params.q);
  }, [params.q]);

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* The search box gets its own full line on a phone, like Stock. */}
      <div className="flex w-full min-w-0 sm:w-auto sm:flex-1">
        <SearchBox
          value={text}
          onChange={setText}
          onSearch={() => go({ q: text.trim() })}
          onClear={() => {
            setText('');
            go({ q: '' });
          }}
          placeholder={todayPlaceholder(params.filter)}
          label="Search the jobs"
        />
      </div>
      {show.showCategory && (
        <CategoryPicker categories={categories} value={params.category} onPick={(category) => go({ category })} />
      )}
      {show.showSort && (
        <SortSelect id="today-sort" label="Order of the list" value={params.sort} choices={todaySortChoices(params.filter)} onChange={(sort) => go({ sort })} />
      )}
    </div>
  );
}
