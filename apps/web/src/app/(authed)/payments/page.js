// =============================================================================
// FILE: apps/web/src/app/(authed)/payments/page.js  (Week 29 Day 4)
// ALSO RELATED (Week 31 Day 4): apps/web/src/components/owner/payments/PaymentsCards.js, WaitingList.js, apps/web/src/lib/paymentsView.js (summaryCardsView, waitingPath), apps/web/src/lib/paymentReceipt.js, apps/api/src/controllers/paymentsSummary.controller.js : the cards, the Waiting for payment tab with Mark as paid, and the WhatsApp receipt.
// =============================================================================
//
// WHY THIS FILE EXISTS
//   Shows the shop's wallet ledger (wallet_entries) grouped by DAY, each day with
//   its net total, and a running balance after every entry.
//
// WHY IMPORTANT
//   It is the owner's money record: what came in (sales), what went out
//   (refunds, commission, payouts) and what the wallet held afterwards. If it is
//   wrong, the owner stops trusting the product.
//
// DANGER
//   - Server Component: NO 'use client'. Data only from serverGetPage('/wallet/entries').
//   - Money is whole cents from the API. It is turned into KES only for DISPLAY
//     (lib/format.js). Never add up money in the browser; the running total and
//     day totals come from the database, so they are right on every page.
//   - This page only READS the ledger. It has no buttons that change money.
//   - A day can be split across two pages. Its header then appears on both
//     pages, with the SAME whole-day total (the API computes it over the full day).
//   - API failure THROWS (error page). We never draw a fake "no payments".
//
// WHAT IT SOLVES
//   /payments            -> the 50 newest entries, grouped by Nairobi day
//   /payments?cursor=... -> the next 50 older ones
//   no entries           -> an empty state
//
// SYSTEM DESIGN PRINCIPLE
//   Group in the page, calculate in the database. Rows arrive newest first, so
//   all entries of one day sit next to each other and a single pass groups them.
//
// RULES
//   1. Days are Nairobi days. The API sends day as 'YYYY-MM-DD' text.
//   2. Money in is green with "+", money out is red with "-".
//   3. "Balance after" is shown on every row (the running total).
//   4. Layout wraps on a phone (flex-wrap); no wide table that scrolls sideways.
//
// PRACTICAL EXAMPLE
//   Fri, 2 Jan 2026                              Day total +KES 100.00
//     Sale   ref-300      +KES 300.00    Balance KES 1,700.00
//     Refund ref-100      -KES 100.00    Balance KES 1,400.00
//
// TRADEOFFS
//   + No client JavaScript, correct totals on every page.
//   - Only "older" paging. CSV export and filters are stretch goals, not built.
// =============================================================================
//
// =============================================================================
// EXPLAINED PIECE BY PIECE (simple words, real life)
// =============================================================================
//
// PIECE 1: imports and PAGE_SIZE  =  "THE TOOLS AND HOW MANY LINES"
//   serverGetPage asks the API, the format helpers turn cents and times into
//   words, EmptyState is the shared "nothing yet" box. 50 entries per page.
//
// PIECE 2: REASONS  =  "FRIENDLY NAMES FOR THE LEDGER WORDS"
//   The database only allows sale, refund, commission and payout. This turns
//   them into Sale, Refund, Commission and Payout. An unknown one still shows.
//
// PIECE 3: groupByDay  =  "ONE ENVELOPE PER DAY"
//   Receipts arrive newest first, so entries of the same day sit together. One
//   pass starts a new envelope each time the day changes. Real life: sorting
//   the till slips into a pile per day.
//
// PIECE 4: STEP 1 and 2  =  "WHICH PAGE, THEN ASK THE API"
//   Read the cursor from the address, ask the API on the server (loading.js
//   shows while we wait). A failure throws and the error page shows.
//
// PIECE 5: STEP 4, the balance card  =  "WHAT IS IN THE WALLET RIGHT NOW"
//   On the first page the newest line's balance-after IS the wallet balance.
//   On older pages it would be misleading, so the card is hidden there.
//
// PIECE 6: STEP 5a, EmptyState  =  "NO PAYMENTS YET"
//   A new shop sees a friendly box, not a blank screen.
//
// PIECE 7: STEP 5b, the day cards  =  "THE PASSBOOK"
//   Each day has a header (date + the day's net total) and its lines: what
//   happened, the reference and time, the signed amount (green in, red out) and
//   the balance after. Totals come from the database, not from this page.
//
// PIECE 8: STEP 6, the links  =  "TURN THE PAGE"
//   Older payments and Back to newest, as plain links like the inbox.
//
// WHY IT IS USED
//   The Payments page: cards, Waiting for payment, Paid orders, Wallet. It is called whenever the owner opens the screen or the request this file serves; without it the owner would see nothing or the old behaviour.
//
// DECISIONS
//   Kept as one small file with one job (separation of concerns) and shared helpers instead of copied logic (DRY); changed additively in Week 31 Day 4.
//
// WHERE USED
//   See RELATED FILES at the top of this file; the app wires it in through its normal import or route.
//
// REUSE IN FUTURE PROJECTS
//   A salon booking app or a school fee tracker can copy this shape: keep the rule in one shared helper, keep this file thin, and rename the shop words. First test to run: the matching test file.
//
// WHEN SOMETHING GOES WRONG
//   Symptom: the screen or number looks wrong. Cause: usually the data this file reads or a shared helper it calls. Look at RELATED FILES, run the matching test, fix the shared helper, not a copy.
//
// HOW TO USE
//   Import or route it as shown in WHERE USED; pass what the code expects and use what it returns. Worked example: open the owner page in the browser and check it matches the tests.
//
// RELATED FILES
//   apps/web/docs/src/app/payments.page.md  its guide
//   apps/web/src/lib/paymentsView.js  the pure rules
//   apps/web/src/components/owner/payments/PaymentsCards.js  the cards
//   apps/web/src/components/owner/payments/WaitingList.js  the waiting tab
//   apps/api/src/services/paymentsSummary.service.js  the summary it reads
//
// ALSO (Week 31 Day 4, Reports and Payments search)
//   Reads the search word and days (parsePaymentsFilters), passes them to the API and to every link, and draws apps/web/src/components/owner/payments/PaymentsSearch.js on Waiting and Paid orders.
// =============================================================================

import Link from 'next/link';

import { serverGet, serverGetPage } from '../../../lib/serverApi';
import { formatKes, formatKesSigned, formatNairobiDay, formatNairobiTime } from '../../../lib/format';
import EmptyState from '../../../components/shared/EmptyState';
// (Week 31 Day 3, How customers buy) the default view is now Paid orders (by method, with who confirmed). The wallet ledger below is untouched and opens at ?view=wallet.
import PaymentsHeader from '../../../components/owner/payments/PaymentsHeader';   // (Week 31 Day 4) one top block (title, cards, tab pills) for every tab
import PaidOrdersList from '../../../components/owner/payments/PaidOrdersList';
import { parsePaymentsSearch, parsePaymentsFilters, filterSummary, paymentsQuery, PAYMENTS_API_PATH, summaryCardsView, waitingPath, waitingSummary } from '../../../lib/paymentsView';
// (Week 31 Day 4) the three cards on top, the Waiting for payment list with Mark as paid, and the shop name for the WhatsApp receipt.
import WaitingList from '../../../components/owner/payments/WaitingList';
import PaymentsSearch from '../../../components/owner/payments/PaymentsSearch';   // (Week 31 Day 4) search box and paid-day filter
import { ownerShop } from '../../../lib/ownerShop';

const PAGE_SIZE = 50;

// Our bookmarks are made only of letters, digits, "_" and "-" (base64url).
// Anything else typed into the address bar is ignored and the newest page
// is shown, instead of the error page (Week 29 Weekend stability fix).
const CURSOR_PATTERN = /^[A-Za-z0-9_-]{1,300}$/;

// Words for each reason in the ledger (the database allows exactly these four)
const REASONS = {
  sale: 'Sale',
  refund: 'Refund',
  commission: 'Commission',
  payout: 'Payout',
};

// PIECE 1: group newest-first rows into [{ day, dayTotalCents, entries }]
// Real life: sorting a pile of receipts into one envelope per day. Because the
// rows already arrive sorted by time, a new envelope starts whenever the day changes.
function groupByDay(entries) {
  const groups = [];
  for (const e of entries) {
    const last = groups[groups.length - 1];
    if (last && last.day === e.day) {
      last.entries.push(e);
    } else {
      groups.push({ day: e.day, dayTotalCents: e.dayTotalCents, entries: [e] });
    }
  }
  return groups;
}

export default async function PaymentsPage({ searchParams }) {
  // STEP 1: which page? No cursor = the newest entries
  // (Week 31 Day 3) rawCursor used to be read from nowhere, so paging never worked; it now comes from the address. The new view and method are read here too.
  const sp = await searchParams;
  // (Week 31 Day 4) the summary comes first: it feeds the three cards, the Waiting count on the tab, and decides whether the Wallet tab shows.
  // A failed summary only means no cards (null); the rest of the page still works.
  const summary = await serverGet(`${PAYMENTS_API_PATH}/summary`).catch(() => null);
  const cards = summaryCardsView(summary);
  const waitingCount = cards ? cards.count : 0;
  const hasWallet = summary?.hasWallet === true;
  // With no ?view= in the address, open on Waiting for payment when something waits for the owner, otherwise on Paid orders.
  const choice = parsePaymentsSearch(sp, waitingCount > 0 ? 'waiting' : 'orders');
  // (Week 31 Day 4) search word and paid days from the address (junk is ignored).
  const filters = parsePaymentsFilters(sp);
  const rawCursor = sp && typeof sp.cursor === 'string' ? sp.cursor : undefined;

  // (Week 31 Day 3) Paid orders view (the default): ask GET /v1/payments and draw it. The wallet ledger code below runs only for ?view=wallet.
  // (Week 31 Day 4) Waiting for payment: the oldest waiting orders first, each with Mark as paid.
  if (choice.view === 'waiting') {
    const res = await serverGetPage(waitingPath(filters.q));
    const shop = await ownerShop();
    return (
      <div className="space-y-6">
        <PaymentsHeader summary={summary} view="waiting" hasWallet={hasWallet} />
        <PaymentsSearch view="waiting" q={filters.q} summary={waitingSummary(res.data.length)} />
        <WaitingList rows={res.data} shopName={shop.name} searching={Boolean(filters.q)} />
      </div>
    );
  }

  if (choice.view === 'orders') {
    const res = await serverGetPage(`${PAYMENTS_API_PATH}${paymentsQuery({ ...choice, ...filters })}`);
    const shop = await ownerShop();
    return (
      <div className="space-y-6">
        <PaymentsHeader summary={summary} view="orders" method={choice.method} hasWallet={hasWallet} filters={filters} />
        <PaymentsSearch view="orders" method={choice.method} q={filters.q} from={filters.from} to={filters.to} summary={filterSummary(filters, res.totals)} />
        <PaidOrdersList rows={res.data} totals={res.totals} nextCursor={res.nextCursor} method={choice.method} cursor={choice.cursor} shopName={shop.name} filters={filters} />
      </div>
    );
  }

  const cursor = typeof rawCursor === 'string' && CURSOR_PATTERN.test(rawCursor) ? rawCursor : null;
  const query = `?limit=${PAGE_SIZE}` + (cursor ? `&cursor=${encodeURIComponent(cursor)}` : '');

  // STEP 2: ask the API (loading.js shows while we wait)
  const { data: entries, nextCursor } = await serverGetPage(`/wallet/entries${query}`);

  // STEP 3: group by day
  const groups = groupByDay(entries);

  // STEP 4: the balance card. On the first page the newest row's "balance after"
  // IS the wallet balance right now. On older pages it would be misleading, so hide it.
  const showBalance = !cursor && entries.length > 0;

  return (
    <div className="space-y-6">
      <PaymentsHeader summary={summary} view="wallet" hasWallet={hasWallet} />

      {showBalance && (
        <div className="bg-white rounded-2xl border border-gray-100 p-6">
          <p className="text-sm text-gray-500">Wallet balance</p>
          <p className="mt-2 font-display text-3xl sm:text-4xl font-bold text-brand-navy">
            {formatKes(entries[0].balanceAfterCents)}
          </p>
        </div>
      )}

      {/* STEP 5a: nothing yet */}
      {entries.length === 0 ? (
        <EmptyState
          title="No payments yet."
          message="Money from paid orders will show up here, day by day."
        />
      ) : (
        /* STEP 5b: one card per day */
        groups.map((g) => (
          <section key={g.day} className="bg-white rounded-2xl border border-gray-100">
            {/* Day header: the date on the left, the day's net total on the right */}
            <header className="flex flex-wrap items-baseline justify-between gap-x-4 px-4 py-3 border-b border-gray-100">
              <h2 className="font-display font-bold text-brand-navy">{formatNairobiDay(g.day)}</h2>
              <p className="text-sm text-gray-500">
                Day total{' '}
                <span className={`font-semibold ${g.dayTotalCents < 0 ? 'text-red-600' : 'text-brand-navy'}`}>
                  {formatKesSigned(g.dayTotalCents)}
                </span>
              </p>
            </header>

            <ul className="divide-y divide-gray-100">
              {g.entries.map((e) => (
                <li key={e.id} className="px-4 py-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-brand-navy">{REASONS[e.reason] || e.reason}</p>
                    <p className="text-xs text-gray-400 break-all">
                      {e.reference ? `${e.reference} · ` : ''}{formatNairobiTime(e.createdAt)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className={`text-sm font-semibold ${e.amountCents < 0 ? 'text-red-600' : 'text-green-700'}`}>
                      {formatKesSigned(e.amountCents)}
                    </p>
                    <p className="text-xs text-gray-400">Balance {formatKes(e.balanceAfterCents)}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}

      {/* STEP 6: paging links (same idea as the inbox) */}
      <div className="flex items-center justify-between text-sm">
        {cursor ? (
          <Link href="/payments" className="text-brand-orange font-medium hover:underline">
            Back to newest
          </Link>
        ) : <span />}
        {nextCursor && (
          <Link
            href={`/payments?cursor=${encodeURIComponent(nextCursor)}`}
            className="text-brand-orange font-medium hover:underline"
          >
            Older payments
          </Link>
        )}
      </div>
    </div>
  );
}