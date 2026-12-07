'use client';

/**
 * FILE: apps/web/src/components/owner/CustomersToolbar.js   (Week 31 Day 2, Customers page: search and sort)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/components/owner/CustomersToolbar.md : the guide for this file.
 *  - apps/web/src/lib/customersView.js : customersHref (the address it moves to) and CUSTOMERS_SORTS (the dropdown choices).
 *  - apps/web/src/components/shared/SearchBox.js, SortSelect.js : the two shared controls it uses.
 *  - apps/web/src/components/owner/StockMovedToolbar.js : the sibling it is modelled on.
 *  - apps/web/src/app/(authed)/customers/page.js : draws it.
 *  - apps/web/tests/customersLayout.test.mjs : checks every change goes back to page 1 and the page stays server-side.
 *
 * WHY THIS FILE EXISTS: typing a name and picking a sort need a browser; this is the one small client piece of the page.
 * WHY IMPORTANT: it keeps the choice in the address, so a refresh, a shared link and the back button all keep your search.
 * DANGER: every change must return to page 1 (page 4 of a new search may not exist). Do not read params directly inside go(): use the ref.
 * WHAT IT SOLVES: you type "wanj", press Search, and the list shows only Wanjiru.
 * SYSTEM DESIGN: layer = component (client). Flow: owner types -> [toolbar] -> router.replace(customersHref) -> server page reads the address
 *      and fetches again. It never fetches or filters itself.
 * SYSTEM DESIGN PRINCIPLE: URL as state; thin shell over a pure lib; DRY (shared SearchBox and SortSelect).
 * RULES: 1) a change keeps the filter and the other choice. 2) a change returns to page 1. 3) clearing the search empties q.
 * HOW TO USE: <CustomersToolbar params={params} />  with params from parseCustomersParams.
 * REUSE IN FUTURE PROJECTS: any list with a search and one sort: swap the sorts and the href function.
 * WHEN SOMETHING GOES WRONG: the box resets while typing -> the effect should only run when params.q changes. A search lands on an empty page ->
 *      the page was not reset to 1.
 */

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CUSTOMERS_SORTS, customersHref } from '../../lib/customersView';
import SearchBox from '../shared/SearchBox';
import SortSelect from '../shared/SortSelect';

export default function CustomersToolbar({ params }) {
  const router = useRouter();
  // What is typed in the box (it only becomes a search when you press Search).
  const [text, setText] = useState(params.q);
  // The latest address words, so go() never uses an old copy.
  const latest = useRef(params);
  latest.current = params;

  // Move to the new address, always from page 1. Real life: new search -> page 1 of the new answer.
  function go(change) {
    router.replace(customersHref({ ...latest.current, ...change, page: 1 }), { scroll: false });
  }

  // If the address changes elsewhere (a tile, the back button), show it in the box.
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
          placeholder="Search by name or phone"
          label="Search your customers"
        />
      </div>
      <SortSelect id="customers-sort" label="Order of the table" value={params.sort} choices={CUSTOMERS_SORTS} onChange={(sort) => go({ sort })} />
    </div>
  );
}
