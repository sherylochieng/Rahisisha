// =============================================================================
// FILE: apps/web/src/components/owner/payments/PaymentsHeader.js   (Week 31 Day 4, one top block for every Payments tab)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/components/owner/payments/PaymentsHeader.md  its own guide
//   apps/web/src/app/(authed)/payments/page.js  the only caller, once per tab
//   apps/web/src/components/shared/PageHeader.js  the shared title row
//   apps/web/src/components/owner/payments/PaymentsCards.js  the three cards
//   apps/web/src/components/owner/payments/PaymentsTabs.js  the tab pills and method chips
//   apps/web/src/lib/paymentsView.js  summaryCardsView, which makes the cards for this view
//   apps/web/tests/paymentsSummaryView.test.mjs  checks the page uses this one block
//
// WHY THIS FILE EXISTS
//   The page drew the same title, cards and tabs three times, once per tab. One block means one place to change.
//
// WHY IMPORTANT
//   Three copies drift: someone adds a card to two tabs and forgets the third.
//
// DANGER
//   If a tab draws its own header again, its cards or active pill can go out of date. Draw only this block.
//
// WHAT IT SOLVES
//   Real life: you add a fourth card; you edit PaymentsCards once and all three tabs show it.
//
// SYSTEM DESIGN
//   Layer: component (server). Flow: payments/page.js -> [PaymentsHeader] -> PageHeader + PaymentsCards + PaymentsTabs.
//   In: the raw summary, the view, the method, hasWallet. Out: the top of the page. Must never: fetch data or hold state.
//
// SYSTEM DESIGN PRINCIPLE
//   DRY and composition: it only arranges shared pieces (PageHeader, StatTile through PaymentsCards, FilterPills through PaymentsTabs).
//
// RULES
//   1. The cards are built for the current view so the matching card lights up. 2. No data fetching here.
//
// WHY IT IS USED
//   Called by every tab of the Payments page.
//
// PRACTICAL EXAMPLE
//   <PaymentsHeader summary={summary} view="waiting" method="all" hasWallet={false} />
//
// DECISIONS
//   Takes the raw summary and builds the cards inside, so the page cannot forget to pass the view to summaryCardsView.
//
// WHERE USED
//   apps/web/src/app/(authed)/payments/page.js (waiting, orders and wallet views).
//
// TRADEOFFS
//   Gain: one top block. Cost: one more small file to open when you read the page.
//
// HOW TO USE
//   Put it first inside the page's wrapper, then draw the tab's own content under it.
//
// REUSE IN FUTURE PROJECTS
//   A salon app: Bookings page with cards (Today, Waiting for deposit) and pills (Upcoming, Past). A school fee tracker: Fees page with the same shape.
//   Copy this file, PaymentsCards and the pills; swap the words in paymentsView.js.
//
// WHEN SOMETHING GOES WRONG
//   No cards -> the summary request failed (the page passes null on purpose); the tabs still show. Wrong card lit -> check the view prop the page passes.
//
// EXPLAINED PIECE BY PIECE
//   Title row from PageHeader; the cards for this view; the tab pills with the waiting count.
//
// ALSO (Week 31 Day 4, Reports and Payments search)
//   New prop filters passes the search word and days to the method chips (PaymentsTabs). See apps/web/src/components/owner/payments/PaymentsSearch.js.
// =============================================================================

import PageHeader from '../../shared/PageHeader';
import PaymentsCards from './PaymentsCards';
import PaymentsTabs from './PaymentsTabs';
import { summaryCardsView } from '../../../lib/paymentsView';

// The top of every Payments tab. view = 'waiting' | 'orders' | 'wallet'.
export default function PaymentsHeader({ summary, view, method = 'all', hasWallet = false, filters = {} }) {
  const cards = summaryCardsView(summary, view);
  return (
    <>
      <PageHeader title="Payments" />
      <PaymentsCards cards={cards} />
      <PaymentsTabs view={view} method={method} hasWallet={hasWallet} waitingCount={cards ? cards.count : 0} filters={filters} />
    </>
  );
}
