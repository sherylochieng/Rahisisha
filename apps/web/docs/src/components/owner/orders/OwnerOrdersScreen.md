# **OwnerOrdersScreen.js**

**FILE:** `apps/web/src/components/owner/orders/OwnerOrdersScreen.js`

## RELATED FILES

- [apps/web/src/components/owner/orders/OwnerOrdersScreen.js](../../../../../src/components/owner/orders/OwnerOrdersScreen.js) : the code itself
- [apps/web/src/app/(authed)/orders/page.js](../../../../../src/app/%28authed%29/orders/page.js) : the thin server page that draws this screen
- [apps/web/src/hooks/useOwnerOrdersList.js](../../../../../src/hooks/useOwnerOrdersList.js) : the list (filter, search, sort, paging)
- [apps/web/src/hooks/useOrdersOverview.js](../../../../../src/hooks/useOrdersOverview.js) : the numbers on the cards and chips
- [apps/web/src/hooks/useDebouncedValue.js](../../../../../src/hooks/useDebouncedValue.js) : waits for the owner to stop typing
- [apps/web/src/hooks/useMediaQuery.js](../../../../../src/hooks/useMediaQuery.js) : wide screen (split view) or phone (one screen at a time)
- [apps/web/src/components/owner/orders/OrdersOverviewCards.js](../../../../../src/components/owner/orders/OrdersOverviewCards.js) : the cards on top
- [apps/web/src/components/owner/orders/OrdersFilterBar.js](../../../../../src/components/owner/orders/OrdersFilterBar.js) : search, chips, newest/oldest
- [apps/web/src/components/owner/orders/OrderListCard.js](../../../../../src/components/owner/orders/OrderListCard.js) : one numbered order card
- [apps/web/src/components/owner/orders/OrderDetailPanel.js](../../../../../src/components/owner/orders/OrderDetailPanel.js) : the order opened on the right
- [apps/web/src/components/shared/EmptyState.js](../../../../../src/components/shared/EmptyState.js) : the friendly empty box

## WHY THIS FILE EXISTS

it joins the pieces of the Orders screen: overview cards, search and chips, the numbered list, and the detail panel. It holds only the choices the owner makes (filter, search text, sort, open order).

## WHY IMPORTANT

this is the screen the owner opens first thing every morning. If it is confusing, orders wait and customers go cold.

## DANGER

- Search must be DEBOUNCED: the box updates at once, but the API is asked only after 350 ms of silence, otherwise every key is a request.
- Tapping a card sets the filter; tapping the active card goes back to All.
- The open order is kept in the address (?open=) so the phone Back button returns to the list.
- Changes in the panel must reach the list and the overview (handleChanged), or the numbers lie.

## WHAT IT SOLVES

Real life: Amina opens Orders at 8am: "3 New, 2 need a fee message". She taps New, sees three numbered cards, taps number 1, sends the fee message, and the "Need fee message" number drops to 1 without a reload.

## SYSTEM DESIGN PRINCIPLE

separation of concerns (this file decides and joins; hooks fetch; lib rules decide; components draw), single source of truth (the open order id lives in the address), debouncing (protects the API as the number of shops grows).

## SYSTEM DESIGN

web component layer, the screen. page.js (server) -> OwnerOrdersScreen({ shop }) -> hooks -> API; children draw. Wide screens show list and panel side by side; phones show one at a time.

## RULES

- A filter, search or sort change starts again from the first page.
- The list refreshes quietly when the total number of orders on the overview changes (a new order arrived).
- Load more appends.
- A phone shows the panel OR the list, never both.
- A signed-out owner is sent to /login by the hooks.

## HOW TO USE

<OwnerOrdersScreen shop={{ name: 'Amina Dresses', payTo: '254712345678' }} /> inside a Suspense (it reads the address).

## REUSE IN FUTURE PROJECTS

a salon booking app (bookings list + booking detail), a school fee tracker (pupils list + pupil ledger). Copy this file, change the hooks and the two child components. Ready-to-paste idea: const text = useDebouncedValue(search, 350); const list = useThingList({ filter, search: text }).

## WHEN SOMETHING GOES WRONG

typing shows nothing new -> the debounced value is not passed to the list hook. Phone Back leaves the page -> ?open= was not pushed to history. The cards do not filter -> onPick is not wired to setFilter. Numbers on the cards never change -> useOrdersOverview is not polling (check Network for /orders/overview).

## EXPLAINED PIECE BY PIECE (simple words, real life)

- PIECE 1  the owner's choices      filter, search, sort.
- PIECE 2  debounce                 wait 350 ms after the last key before asking.
- PIECE 3  the open order           read from and written to the address.
- PIECE 4  quiet refresh            when a new order arrives, reload the list.
- PIECE 5  handleChanged            the panel tells the list and the overview what changed.
- PIECE 6  the drawing              cards, bar, list, panel.

## LINE BY LINE

Each block is the code, followed by what it does and why. Read it next to the file.

```js
'use client';
```

```js
import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useDebouncedValue } from '../../../hooks/useDebouncedValue';
import { useMediaQuery } from '../../../hooks/useMediaQuery';
import { useOwnerOrdersList } from '../../../hooks/useOwnerOrdersList';
import { useOrdersOverview } from '../../../hooks/useOrdersOverview';
import { DEFAULT_FILTER, DEFAULT_SORT } from '../../../lib/ownerOrdersView';
import EmptyState from '../../shared/EmptyState';
import OrdersOverviewCards from './OrdersOverviewCards';
import OrdersFilterBar from './OrdersFilterBar';
import OrderListCard from './OrderListCard';
import OrderDetailPanel from './OrderDetailPanel';
```

```js
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
```
**What it does, in plain words:** An order id in the address must look like a uuid; anything else is ignored.

```js
export default function OwnerOrdersScreen({ shop }) {
  // PIECE 1
  const [filter, setFilter] = useState(DEFAULT_FILTER);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState(DEFAULT_SORT);
```
- PIECE 1

```js
  const settledSearch = useDebouncedValue(search, 350);
```
**What it does, in plain words:** PIECE 2: the box shows every key; the list hears only the settled text.

```js
  const list = useOwnerOrdersList({ filter, search: settledSearch, sort });
  const { overview, refresh: refreshOverview } = useOrdersOverview();
  const wide = useMediaQuery('(min-width: 1024px)');
```

```js
  const params = useSearchParams();
  const rawOpen = params.get('open');
  const openId = rawOpen && UUID.test(rawOpen) ? rawOpen : '';
  const open = useCallback((id) => {
    const url = id ? `?open=${encodeURIComponent(id)}` : window.location.pathname;
    window.history.pushState(null, '', url);
  }, []);
```
**What it does, in plain words:** PIECE 3: the open order lives in ?open=<id>.

```js
  const lastTotal = useRef(null);
  const total = overview ? overview.counts.all : null;
  useEffect(() => {
    if (total === null) return;
    if (lastTotal.current !== null && lastTotal.current !== total) list.refresh();
    lastTotal.current = total;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [total]);
```
**What it does, in plain words:** PIECE 4: a new order arrived (the total changed): refresh page one quietly.
- eslint-disable-next-line react-hooks/exhaustive-deps

```js
  const handleChanged = useCallback(
    (id, patch) => {
      list.patchItem(id, patch);
      refreshOverview();
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [list.patchItem, refreshOverview]
  );
```
**What it does, in plain words:** PIECE 5: the panel reports a change. Update the card, then the numbers.
- eslint-disable-next-line react-hooks/exhaustive-deps

```js
  const showPanel = Boolean(openId);
  const showList = wide || !showPanel;
```

```js
  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-bold text-brand-navy">Orders</h1>
```
**What it does, in plain words:** PIECE 6

```js
      {showList && <OrdersOverviewCards overview={overview} activeFilter={filter} onPick={setFilter} />}
```

```js
      <div className={wide ? 'grid grid-cols-[minmax(320px,2fr)_3fr] items-start gap-6' : ''}>
        {showList && (
          <div className="min-w-0">
            <OrdersFilterBar search={search} onSearch={setSearch} filter={filter} onFilter={setFilter} sort={sort} onSort={setSort} overview={overview} />
```

```js
            {list.error && (
              <div role="alert" className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {list.error}
                <button type="button" onClick={list.retry} className="ml-2 font-semibold underline">Try again</button>
              </div>
            )}
```

```js
            {list.loading && list.items.length === 0 ? (
              <p className="mt-4 text-sm text-gray-500">Loading orders…</p>
            ) : list.items.length === 0 && !list.error ? (
              <div className="mt-4">
                <EmptyState
                  title={settledSearch || filter !== DEFAULT_FILTER ? 'No orders match' : 'No orders yet'}
                  message={settledSearch || filter !== DEFAULT_FILTER ? 'Try another word or choose All.' : 'Orders from your customers will appear here.'}
                />
              </div>
            ) : (
              <ul className="mt-3 space-y-2">
                {list.items.map((row, i) => (
                  <li key={row.id}>
                    <OrderListCard order={row} number={i + 1} selected={row.id === openId} onOpen={open} />
                  </li>
                ))}
              </ul>
            )}
```

```js
            {list.nextCursor && (
              <button type="button" onClick={list.loadMore} disabled={list.loadingMore} className="mt-3 h-10 w-full rounded-full border border-brand-orange text-sm font-medium text-orange-800 hover:bg-orange-50 disabled:opacity-60">
                {list.loadingMore ? 'Loading…' : 'Load more'}
              </button>
            )}
          </div>
        )}
```

```js
        {(wide || showPanel) && (
          <div className={wide ? 'sticky top-4 max-h-[calc(100vh-2rem)] min-w-0 overflow-y-auto' : 'min-w-0'}>
            {showPanel ? (
              <OrderDetailPanel
                orderId={openId}
                number={list.items.findIndex((r) => r.id === openId) + 1}
                shop={shop}
                onBack={() => open('')}
                onChanged={handleChanged}
              />
            ) : (
              <div className="rounded-2xl border border-dashed border-gray-300 p-8 text-center text-sm text-gray-500">Pick an order to see its details here.</div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
```

## If you only read this part

- **What it is:** it joins the pieces of the Orders screen: overview cards, search and chips, the numbered list, and the detail panel. It holds only the choices the owner makes (filter, search text, sort, open order).
- **Real life:** Real life: Amina opens Orders at 8am: "3 New, 2 need a fee message". She taps New, sees three numbered cards, taps number 1, sends the fee message, and the "Need fee message" number drops to 1 without a reload.
- **Use it like this:** <OwnerOrdersScreen shop={{ name: 'Amina Dresses', payTo: '254712345678' }} /> inside a Suspense (it reads the address).
- **If it breaks:** typing shows nothing new -> the debounced value is not passed to the list hook. Phone Back leaves the page -> ?open= was not pushed to history. The cards do not filter -> onPick is not wired to setFilter. Numbers on the cards never change -> useOrdersOverview is not polling (check Network for /orders/overview).

---

*Written by AI at Sheryl's request, Week 30 Day 4 (owner Orders screen).*

## Week 31 Day 3 additions (How customers buy)

The starting filter is read from the address: `/orders?filter=waiting` opens on Waiting for payment (`filterFromAddress`, unknown words become All).
