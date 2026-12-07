/**
 * FILE: apps/web/src/app/(authed)/today/page.js   (Week 31 Day 1, the "Needs you today" page, web part)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/app/today.page.md : the guide for this file.
 *  - apps/web/src/app/(authed)/today/loading.js : the grey placeholder shown while this page waits for the API.
 *  - apps/web/src/lib/todayView.js : every word, tile, row and link (pure, tested).
 *  - apps/web/src/components/owner/TodayRow.js : draws one row.
 *  - apps/web/src/components/shared/PageHeader.js, StatTile.js, SectionCard.js, ColumnHeaderBar.js, EmptyState.js : the shared look.
 *  - apps/web/src/lib/serverApi.js : serverGet, which calls GET /v1/today with the owner's login cookie.
 *  - apps/api/src/services/today.service.js : where the answer comes from.
 *  - apps/web/tests/todayLayout.test.mjs and tests/todayView.test.mjs : the checks.
 *
 * WHY THIS FILE EXISTS: the owner's morning to-do list: orders to pack, customers waiting, products running out, and sales with
 *      no cost price, on one page, with tiles that filter (like Stock).
 * WHY IMPORTANT: it is the first place she looks each day. It must be right and fast.
 * DANGER: Server Component: no 'use client'. It never touches the database; it asks the API, which only returns this shop's rows.
 *      If the API fails, serverGet throws so she never sees a calm page that hides real work.
 * WHAT IT SOLVES: "What do I need to do today?" in one glance.
 *
 * SYSTEM DESIGN: layer = page (server). Flow: Owner phone -> [today/page.js] -> serverGet('/today') -> API -> Postgres (RLS).
 *      In: ?filter=. Out: HTML. Never: fetch from the browser, keep state, decide words (todayView.js does). One shop or 10,000:
 *      one request per visit, the API caps each list at 20.
 * SYSTEM DESIGN PRINCIPLE: thin shell over a pure lib; the address (?filter=) is the state, so refresh and share work; DRY (shared kit).
 * RULES: unknown filters mean all; tiles show exact counts; rows are capped by the API and the page says "Showing the first N of M".
 * DECISIONS: mockup Option B (tiles that filter). Five tiles because the cost jobs also needed a place. Row taps open the page where
 *      the job is done.
 * WHERE USED: the sidebar item "Today", the phone menu, and the Overview line. TRADEOFFS: counts are fixed at page load.
 *
 * HOW TO USE: open /today or /today?filter=pack|reply|low|cost.
 * REUSE IN FUTURE PROJECTS: any "needs you" page: swap serverGet path and the lib. Checklist: page, loading.js, lib, row component, API route.
 * WHEN SOMETHING GOES WRONG: blank page -> the API call failed (see the error page and the API log). Tile shows 0 but rows exist ->
 *      the API counts and items disagree (API happy-path test 5).
 *
 * EXPLAINED PIECE BY PIECE: read the filter, ask the API, build tiles and rows, draw the header, tiles and the list.
 */

import { serverGet } from '../../../lib/serverApi';
import PageHeader from '../../../components/shared/PageHeader';
import StatTile from '../../../components/shared/StatTile';
import SectionCard from '../../../components/shared/SectionCard';
import ColumnHeaderBar from '../../../components/shared/ColumnHeaderBar';
import EmptyState from '../../../components/shared/EmptyState';
import TodayRow from '../../../components/owner/TodayRow';
import { BAR_GRID } from '../../../lib/overviewView';
import {
  TODAY_API_PATH, LABELS, parseFilter, todayTiles, todayRows, todaySubtitle, todayEmpty, shownNote,
} from '../../../lib/todayView';

// The grey title bar above the list: what the job is, and what the button does.
const TODAY_COLUMNS = [
  { key: 'what', label: 'What' },
  { key: 'action', label: 'Action', align: 'right' },
];

// TodayPage: the server page. searchParams is a Promise in this version of Next.js, so we await it.
export default async function TodayPage({ searchParams }) {
  const filter = parseFilter((await searchParams).filter);

  // One call: the exact counts and the first 20 rows of each kind.
  const today = await serverGet(TODAY_API_PATH);
  const counts = today?.counts ?? { all: 0, pack: 0, reply: 0, low: 0, cost: 0 };

  const tiles = todayTiles(counts, filter);
  const rows = todayRows(today?.items, filter);
  const note = shownNote(filter, counts, rows.length);

  return (
    <div className="space-y-6">
      <PageHeader title="Needs you today" subtitle={todaySubtitle(counts)} />

      {/* The five tiles. Tap one and only that kind of job stays; the lit tile is the one you are looking at. */}
      <section aria-label="Kinds of jobs" className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {tiles.map((tile) => (
          <StatTile key={tile.key} label={tile.label} value={tile.value} active={tile.active} href={tile.href} />
        ))}
      </section>

      <SectionCard title={filter === 'all' ? 'Everything waiting' : LABELS[filter]}>
        {rows.length === 0 ? (
          <EmptyState {...todayEmpty(filter, counts)} />
        ) : (
          <>
            <ColumnHeaderBar columns={TODAY_COLUMNS} gridClass={BAR_GRID} />
            <ul className="mt-1 divide-y divide-gray-100">
              {rows.map((row) => (
                <li key={row.key}><TodayRow row={row} /></li>
              ))}
            </ul>
            {note && <p className="mt-3 text-xs text-gray-500">{note}</p>}
            {/* Honest about the cost rows: adding a cost price helps FUTURE sales, not the ones already made. */}
            {(filter === 'cost' || filter === 'all') && counts.cost > 0 && (
              <p className="mt-3 text-xs text-gray-500">
                Missing costs are sales made without a cost price. Adding one now makes profit show on your next sales.
              </p>
            )}
          </>
        )}
      </SectionCard>
    </div>
  );
}
