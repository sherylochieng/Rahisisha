# page.js

**FILE: apps/web/src/app/print/poster/page.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

---

## RELATED FILES

- [src/app/print/poster/page.js](../../../src/app/print/poster/page.js) : the code itself.
- [apps/web/docs/src/app/print.poster.page.md](print.poster.page.md) : the guide for this file
- [apps/web/src/lib/posterView.js](../../../src/lib/posterView.js) : choices, sizes, words, PRINT_CSS
- [apps/web/src/lib/qrMatrix.js](../../../src/lib/qrMatrix.js) : makes the two QR drawings
- [apps/web/src/lib/ownerShop.js](../../../src/lib/ownerShop.js) : the signed-in seller's shop name and link
- [apps/web/src/components/owner/PosterSheet.js](../../../src/components/owner/PosterSheet.js) : draws the A4 sheet
- [apps/web/src/components/shared/FilterPills.js](../../../src/components/shared/FilterPills.js) : the size and band pills (reused, not copied)
- [apps/web/src/components/shared/PageHeader.js](../../../src/components/shared/PageHeader.js) : the page title (reused)
- [apps/web/src/components/shared/PrintButton.js](../../../src/components/shared/PrintButton.js) : the Print button
- [apps/web/src/components/shared/DownloadPdfButton.js](../../../src/components/shared/DownloadPdfButton.js) : the Download PDF button
- [apps/web/src/components/owner/ShopLinkCard.js](../../../src/components/owner/ShopLinkCard.js) : the "Print poster" button that opens this page
- [apps/web/tests/posterWiring.test.mjs](../../../tests/posterWiring.test.mjs) : checks this page is wired to the shared pieces

---

## WHY THIS FILE EXISTS

This is the page where a seller sees their shop poster, chooses a size and prints. A shop on the premium plan can also choose to hide the Rahisisha branding; every other shop always prints it. It is a server page that gathers the facts and hands them to the sheet. Real life: Mama Njeri taps Print poster on her set-up page, taps A6 cards, then Print, and gets four cards to cut and place on her counter.

---

## WHY IMPORTANT

The poster is how the shop link reaches walk-in customers, so this page turns a link into something printable in two taps. It also carries the join code, which brings new sellers from the counters of existing sellers.

---

## DANGER

If this page were inside the owner layout, the sidebar and header would print onto the paper. If ownerShop is removed, a signed-out visitor could see an empty poster. If robots noindex is removed, search engines could list a private page. If the shop link is empty and the page does not check, the poster would print a code that goes nowhere; the page shows a calm message instead.

---

## WHAT IT SOLVES

Real life: a seller with a till and a stall asks 'how do I get people to my shop link?'. The poster turns the link into a code anyone can scan from a table or a wall.

---

## SYSTEM DESIGN PRINCIPLE

Single source of truth, separation of concerns, DRY (one place for each job).

---

## SYSTEM DESIGN

Layer: page (server).

  Flow: Seller -> Print poster (ShopLinkCard) -> [page.js /print/poster] -> readPosterParams -> ownerShop (name, link, plan) -> brandingOn -> posterParts -> posterTexts -> qrPath x2 -> PosterSheet -> PosterCell -> browser print window.

  Layer: page (server).

  Takes in: ?size and ?brand in the address, the session (including the shop's plan). Gives out: the poster page.
  It must never write data. It only reads the seller's own shop, so one seller can never print another seller's shop.
  It must never fetch private data or change anything.

---

## RULES

1. The page only reads the signed-in seller's shop (ownerShop). Different sellers never see each other's code.

  2. A wrong size or brand word falls back to defaults. The plan, read on the server, decides whether the branding may be hidden; the address can only ask.

  3. Everything for the screen is inside print:hidden; only the sheet prints.

  4. noindex: the page is never listed in search engines.

  5. If the shop code cannot be made, show a message, not a broken poster.

  6. Pills are the shared FilterPills; the page keeps no copy of pill code.

---

## WHY IT IS USED

Used by Reached from components/owner/ShopLinkCard.js (the Print poster button) and tested by tests/posterWiring.test.mjs.

---

## PRACTICAL EXAMPLE

/print/poster shows the A4 poster. /print/poster?size=card shows 4 cards. /print/poster?size=card&brand=0 shows 4 cards with no Rahisisha branding for a pro shop; for any other shop the address change is ignored and the branding still prints.

---

## DECISIONS

A page outside the owner layout versus inside with print rules to hide the sidebar: outside, so new owner chrome added later can never leak onto the paper. Links in the address versus client state: links make every choice shareable, bookmarkable and testable, and need no JavaScript. A PDF library versus the browser print window: the print window already supports Save as PDF, so there is no extra package.

---

## WHERE USED

Reached from components/owner/ShopLinkCard.js (the Print poster button) and tested by tests/posterWiring.test.mjs.

---

## TRADEOFFS

Gain: no new library for printing, no sidebar leaks, shareable addresses. Cost: the exact print result depends on the browser's print window. Change when: you want a server-made PDF to send on WhatsApp.

---

## HOW TO USE

1. A seller opens Set up my shop or the overview and taps Print poster on the shop link card.

  2. They pick a size. A premium (pro) shop can also hide the Rahisisha branding; other shops cannot.

  3. They tap Print, choose A4, Margins None, tick Background graphics, and print.
  Copyable address for a support message: /print/poster?size=sticker

---

## REUSE IN FUTURE PROJECTS

1. Salon booking app: a print page for a 'Book a chair' poster with the salon's own booking link.

  2. School fee tracker: a print page for the fee-payment QR at the school office.

  Copy checklist: copy page.js, PosterSheet.js, PosterCell.js, QrCode.js, PrintButton.js, qrMatrix.js, posterView.js and the tests; npm install qrcode; check ownerShop and FilterPills equivalents exist; first test: node --test tests/posterWiring.test.mjs. Rahisisha-specific: the wording and brand colours. General: the structure.

---

## WHEN SOMETHING GOES WRONG

Symptom: the page redirects to /login. Cause: not signed in. Fix: sign in again.

  Symptom: 'We could not make your shop code'. Cause: shop.url is empty (no slug). Fix: finish setup, check ownerShop.

  Symptom: the sidebar appears on the paper. Cause: the page was moved inside the (authed) group. Fix: move it back under app/print.

  Symptom: the navy band prints blank. Cause: Background graphics is off in the print window. Fix: tick it (the hint says so).

  Symptom: two pages print. Cause: margins are not None. Fix: choose Margins: None.

---

## EXPLAINED PIECE BY PIECE

Top to bottom: clean the address choices, find the seller's shop and plan, decide whether the branding prints, make the QR drawings, build the pill lists, then draw the controls (hidden when printing) and the sheet (the only thing that prints).

---

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import Link from 'next/link';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
import PosterSheet from '../../../components/owner/PosterSheet';
import DownloadPdfButton from '../../../components/shared/DownloadPdfButton';
import FilterPills from '../../../components/shared/FilterPills';
import PageHeader from '../../../components/shared/PageHeader';
import PrintButton from '../../../components/shared/PrintButton';
import { ownerShop } from '../../../lib/ownerShop';
import { POSTER_SHEET_ID, PRINT_CSS, POSTER_SIZE_LIST, brandingOn, canHideBranding, displayLink, joinUrl, posterFileName, posterHref, posterParts, posterTexts, readPosterParams } from '../../../lib/posterView';
import { qrPath } from '../../../lib/qrMatrix';
import { THEME } from '../../../lib/theme';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export const metadata = {
  title: 'Print your shop poster',
  robots: { index: false, follow: false },
};
```

metadata = the browser tab title. robots noindex: this is a private page for the signed-in seller, so search engines must not list it.

```js
export default async function PosterPage({ searchParams }) {
  // The address choices, cleaned: a wrong size becomes the A4 poster.
  const { size, brand } = readPosterParams(await searchParams);

  // Who is printing: ownerShop sends a signed-out visitor to /login by itself. url is the shop's own address.
  const shop = await ownerShop();
  const texts = posterTexts(shop.name);
  const shopQr = qrPath(shop.url);

  // The Rahisisha branding (logo strip, join band, Powered by line). Only a premium shop may switch it off. The plan comes from the server session,
  // so editing ?brand=0 in the address does nothing for a shop that is not allowed to hide it.
  const canHide = canHideBranding(shop.plan);
  const parts = posterParts(size, brandingOn(shop.plan, brand));
  const joinQr = parts.band ? qrPath(joinUrl()) : null;

  // The size pills and the band pills are the same shared FilterPills used on other pages; their addresses come from posterHref.
  const sizeItems = POSTER_SIZE_LIST.map((s) => ({ key: s.key, label: `${s.label} (${s.note})`, href: posterHref({ size: s.key, brand }) }));
  const brandItems = [
    { key: 'on', label: 'Show Rahisisha branding', href: posterHref({ size, brand: true }) },
    { key: 'off', label: 'Hide it', href: posterHref({ size, brand: false }) },
  ];

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-6 print:bg-white print:p-0">
      {/* The two printing rules (A4 paper with no margin, keep the colours). */}
      <style>{PRINT_CSS}</style>

      {/* Everything in this block is for the seller on screen. It disappears when printing. */}
      <div className="mx-auto mb-6 max-w-3xl space-y-4 print:hidden">
        <Link href="/setup" className="text-sm font-semibold text-brand-navy hover:underline">Back to set up my shop</Link>
        <PageHeader title="Print your shop poster" subtitle="Customers scan the code with their phone camera and your shop opens">
          {shopQr && (
            <div className="flex flex-wrap items-start gap-2">
              {/* Download makes an A4 PDF of the sheet below and saves it. Print opens the browser's print window. Both act on the same sheet. */}
              <DownloadPdfButton targetId={POSTER_SHEET_ID} fileName={posterFileName(shop.name, size)} />
              <PrintButton label="Print" />
            </div>
          )}
        </PageHeader>

        <FilterPills label="Poster size" items={sizeItems} current={size} />
        {canHide ? (
          <FilterPills label="Rahisisha branding" items={brandItems} current={parts.strip ? 'on' : 'off'} />
        ) : (
          <p className={THEME.hint}>Your poster carries the Rahisisha Biashara logo, so customers and other business owners can find us too. Pro shops can switch it off.</p>
        )}

        <p className={THEME.hint}>
          In the print window choose paper A4, Margins: None, Scale: 100, and tick Background graphics so the navy band prints. No printer? Tap Download PDF and send the file to a print shop.
        </p>
      </div>

      {shopQr ? (
        // The preview scrolls sideways on a phone (the paper is 210 mm wide). When printing, nothing scrolls.
        <div className="overflow-x-auto print:overflow-visible">
          <PosterSheet sizeKey={size} texts={texts} shopLink={displayLink(shop.url)} shopQr={shopQr} joinQr={joinQr} parts={parts} />
        </div>
      ) : (
        <p className="mx-auto max-w-3xl rounded-2xl border border-gray-200 bg-white p-4 text-sm text-gray-600 print:hidden">
          We could not make your shop code because your shop link is not ready. Open Set up my shop and finish the steps, then come back.
        </p>
      )}
    </main>
  );
}
```

PosterPage = the page behind the "Print poster" button. It is a server page: it reads the choices in the address, asks who the seller is, makes the two QR drawings, and gives everything to the sheet. It lives OUTSIDE the owner layout on purpose, so the sidebar and header are not on the page and cannot end up on the paper.

---

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: the page redirects to /login. Cause: not signed in. Fix: sign in again.

  Symptom: 'We could not make your shop code'. Cause: shop.url is empty (no slug). Fix: finish setup, check ownerShop.

  Symptom: the sidebar appears on the paper. Cause: the page was moved inside the (authed) group. Fix: move it back under app/print.

  Symptom: the navy band prints blank. Cause: Background graphics is off in the print window. Fix: tick it (the hint says so).

  Symptom: two pages print. Cause: margins are not None. Fix: choose Margins: None.

---

## If you only read this part

- **Why This File Exists:**   This is the page where a seller sees their shop poster, chooses a size and prints. A shop on the premium plan can also choose to hide the Rahisisha branding; every other shop always prints it. It is a server page that gathers the facts and hands them to the sheet. Real life: Mama Njeri taps Print poster on her set-up page, taps A6 cards, then Print, and gets four cards to cut and place on her counter.
- **What It Solves:**   Real life: a seller with a till and a stall asks 'how do I get people to my shop link?'. The poster turns the link into a code anyone can scan from a table or a wall.
- **How To Use:**   1. A seller opens Set up my shop or the overview and taps Print poster on the shop link card.   2. They pick a size. A premium (pro) shop can also hide the Rahisisha branding; other shops cannot.   3. They tap Print, choose A4, Margins None, tick Background graphics, and print.   Copyable address for a support message: /print/poster?size=sticker
