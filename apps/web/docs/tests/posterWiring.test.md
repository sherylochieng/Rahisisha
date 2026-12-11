# posterWiring.test.mjs

**FILE: apps/web/tests/posterWiring.test.mjs** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

---

## RELATED FILES

- [tests/posterWiring.test.mjs](../../tests/posterWiring.test.mjs) : the code itself.
- [apps/web/docs/tests/posterWiring.test.md](posterWiring.test.md) : the guide for this file
- [apps/web/src/app/print/poster/page.js](../../src/app/print/poster/page.js) : the page checked here
- [apps/web/src/components/owner/PosterCell.js](../../src/components/owner/PosterCell.js) : the cell checked here
- [apps/web/src/components/owner/PosterSheet.js](../../src/components/owner/PosterSheet.js) : the sheet checked here
- [apps/web/src/components/shared/QrCode.js](../../src/components/shared/QrCode.js) : checked for raw HTML
- [apps/web/src/components/shared/PrintButton.js](../../src/components/shared/PrintButton.js) : checked to be a client component
- [apps/web/src/components/owner/ShopLinkCard.js](../../src/components/owner/ShopLinkCard.js) : checked to keep its old buttons and gain the new one
- [apps/web/package.json](../../package.json) : and package-lock.json  .. checked to list qrcode
- [apps/web/tests/posterView.test.mjs](../../tests/posterView.test.mjs) : proves the rules these files read

---

## WHY THIS FILE EXISTS

The poster is made of several files. This test reads them as text and proves they use the shared table, the shared logo and the shared pill component, that nothing writes raw HTML, that the page stays outside the owner layout, and that the old shop link buttons still exist. It is the DRY guard for this batch.

---

## WHY IMPORTANT

A page can look fine and still be copying a fact (the page address, the poster tag, the sentence). Copies drift apart months later. This test makes a second copy fail loudly today.

---

## DANGER

If these tests fail and are ignored, the poster page can leak the owner sidebar onto paper, list itself in search results, or send people to a seller-page address that no longer carries the poster tag. If test 1 fails, the deploy on the host fails because the QR package is missing.

---

## WHAT IT SOLVES

Real life: a month from now someone adds a second 'Print poster' button and types the page address by hand. Test 15 fails and points at the new file.

---

## SYSTEM DESIGN PRINCIPLE

Single source of truth, separation of concerns, DRY (one place for each job).

---

## SYSTEM DESIGN

Layer: test (plain node --test).

  Flow: node --test -> [posterWiring.test.mjs] -> reads files from apps/web as text -> asserts.

  Layer: test. It must never change files or call the network.
  It must never fetch private data or change anything.

---

## RULES

1. Comment lines are removed before checking code, so comments can mention banned words.

  2. One reason per test with a REAL LIFE comment.

  3. File paths are written once at the top.

---

## WHY IT IS USED

Used by Runs with the whole web suite: cd apps/web; npm test.

---

## PRACTICAL EXAMPLE

Test 8 reads PosterCell.js and fails if the file contains the word 'card' in quotes, which would mean the cell has started deciding things the table should decide.

---

## DECISIONS

Text checks instead of rendering the page: rendering needs the whole Next.js runtime and a database; the facts we guard (imports, one source of truth, safety) are visible in the text.

---

## WHERE USED

Runs with the whole web suite: cd apps/web; npm test.

---

## TRADEOFFS

Gain: fast and catches drift. Cost: text checks can be satisfied by wrong code that merely contains the right words, so they are paired with the behaviour tests in posterView.test.mjs and qrMatrix.test.mjs.

---

## HOW TO USE

cd apps/web; node --test tests/posterWiring.test.mjs
  When you add a new poster file, add its path to the constants at the top and one test for what it must never do.

---

## REUSE IN FUTURE PROJECTS

1. Any feature with a shared table: copy tests 8, 11 and 15 to keep components from copying facts.

  2. Any private page: copy tests 4 and 5 to keep it outside the public layout and out of search.

  Copy checklist: copy the file, change the path constants to your files, run node --test tests/posterWiring.test.mjs. Rahisisha-specific: the wording and brand colours. General: the structure.

---

## WHEN SOMETHING GOES WRONG

Test 1: run npm install in apps/web and commit package.json and package-lock.json together.
  Test 4: the page was moved into the (authed) folder; move it back to src/app/print/poster.
  Test 8: the cell has a hard-coded size or size name, or knows about plans; read sizes from posterSize and leave plans to the page. Test 7: the plan rule left the server page or ownerShop stopped returning the plan.
  Test 15: a second file contains a fact that belongs in lib/posterView.js or lib/shareMeta.js; import it instead.

---

## EXPLAINED PIECE BY PIECE

code() reads a file without its comment lines. allSource() lists every source file the same way. Each test then checks a single promise about how the files fit together.

---

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
const here = (rel) => fileURLToPath(new URL('../' + rel, import.meta.url));
```

WHAT THIS IS: finds a path inside apps/web from the tests folder.

```js
const code = (rel) => readFileSync(here(rel), 'utf8').split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');
```

WHAT THIS IS: reads a file and drops the comment lines (// lines and the * lines of block comments), so the checks look only at real code (comments may mention words we ban or file paths).

```js
function allSource(dir = 'src', out = []) {
  for (const name of readdirSync(here(dir))) {
    const rel = `${dir}/${name}`;
    if (statSync(here(rel)).isDirectory()) allSource(rel, out);
    else if (name.endsWith('.js')) out.push({ rel, text: code(rel) });
  }
  return out;
}
```

WHAT THIS IS: every .js file under src, as { rel, text } with comment lines removed. Used by the "written once" checks.

```js
const PAGE = 'src/app/print/poster/page.js';
const CELL = 'src/components/owner/PosterCell.js';
const SHEET = 'src/components/owner/PosterSheet.js';
const QR = 'src/components/shared/QrCode.js';
const PRINT = 'src/components/shared/PrintButton.js';
const CARD = 'src/components/owner/ShopLinkCard.js';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
test('1. the qrcode package is listed in package.json and in the lock file', () => {
  const pkg = JSON.parse(readFileSync(here('package.json'), 'utf8'));
  const lock = JSON.parse(readFileSync(here('package-lock.json'), 'utf8'));
  assert.ok(pkg.dependencies.qrcode, 'qrcode missing from dependencies');
  assert.ok(lock.packages['node_modules/qrcode'], 'qrcode missing from package-lock.json');
  assert.equal(lock.packages[''].dependencies.qrcode, pkg.dependencies.qrcode);
});
```

REAL LIFE: if this fails, the build on the host cannot find the QR package and the whole website fails to deploy.

```js
test('2. the print page uses the shared pieces and the seller\'s own shop', () => {
  const src = code(PAGE);
  for (const name of ['readPosterParams', 'qrPath', 'PRINT_CSS', 'FilterPills', 'PageHeader', 'PrintButton', 'PosterSheet', 'ownerShop', 'brandingOn', 'canHideBranding', 'posterParts']) {
    assert.match(src, new RegExp(`import[^;]*\\b${name}\\b`), `page does not import ${name}`);
  }
  assert.match(src, /qrPath\(shop\.url\)/);
});
```

REAL LIFE: if this fails, the print page no longer reads the seller's own shop or the shared pieces, so it may show the wrong shop or a copy of code that drifts.

```js
test('3. the join code is built from joinUrl and only when the band is printed', () => {
  const src = code(PAGE);
  assert.match(src, /parts\.band \? qrPath\(joinUrl\(\)\) : null/);
  assert.equal((src.match(/qrPath\(/g) || []).length, 2);
});

// REAL LIFE: if this fails, the sidebar and header could print onto the paper, because the page was moved inside the owner layout.
test('4. the print page lives outside the owner layout', () => {
  assert.ok(existsSync(here(PAGE)));
  assert.equal(existsSync(here('src/app/(authed)/print')), false);
});

// REAL LIFE: if this fails, Google could list a private seller page in search results.
test('5. the print page is hidden from search engines', () => {
  assert.match(code(PAGE), /robots:\s*{\s*index:\s*false/);
});

// REAL LIFE: if this fails, the pills and buttons print onto the paper along with the poster.
test('6. the controls are hidden when printing', () => {
  const src = code(PAGE);
  assert.match(src, /max-w-3xl space-y-4 print:hidden/);
  assert.match(src, /<style>\{PRINT_CSS\}<\/style>/);
});

// REAL LIFE: if this fails, the plan rule moved out of the server page (for example into a link a seller can edit) and a starter shop could hide the Rahisisha branding.
test('7. the plan rule is decided on the server from the shop\'s plan, and the hide pills only show for a plan that may hide it', () => {
  const src = code(PAGE);
  assert.match(src, /canHideBranding\(shop\.plan\)/);
  assert.match(src, /brandingOn\(shop\.plan, brand\)/);
  assert.match(src, /canHide \? \(/);
  // The plan must come from the signed-in session's tenant, never be typed in.
  const owner = code('src/lib/ownerShop.js');
  assert.match(owner, /plan: typeof tenant\?\.plan === 'string' \? tenant\.plan : ''/);
  assert.doesNotMatch(owner, /'pro'|"pro"|'growth'|'starter'/);
});

// REAL LIFE: if this fails, the cell has its own copy of sizes or size names, so a new size would look wrong or be forgotten. This is the DRY check.
test('8. the cell reads the sizes table and does not name any size itself', () => {
  const src = code(CELL);
  assert.match(src, /posterSize\(sizeKey\)/);
  assert.match(src, /cfg\.cellMm/);
  assert.match(src, /titlePt\(/);
  assert.doesNotMatch(src, /'(poster|card|sticker)'/);
  assert.doesNotMatch(src, /\b(210|297)\b/);
  // The cell only draws what it is told (parts). The plan rule belongs to the page, never to the cell.
  assert.doesNotMatch(src, /shop\.plan|canHideBranding|brandingOn/);
  assert.match(src, /parts\.strip/);
  assert.match(src, /cfg\.stripLogoPx/);
});

// REAL LIFE: if this fails, the logo in the band is no longer your exact artwork through the shared logo component, or the codes are drawn some other way.
test('9. the cell uses the shared logo and the shared code components', () => {
  const src = code(CELL);
  assert.match(src, /import BrandLogo from '..\/shared\/BrandLogo'/);
  assert.match(src, /import QrCode from '..\/shared\/QrCode'/);
  assert.match(src, /variant="lockup"/);
});

// REAL LIFE: if this fails, the sheet is not exactly one A4 page and the printer makes a second, blank page.
test('10. the sheet is exactly 210 by 297 millimetres and repeats cols x rows', () => {
  const src = code(SHEET);
  assert.match(src, /id=\{POSTER_SHEET_ID\}/);
  assert.doesNotMatch(src, /id="poster-sheet"/);
  assert.match(src, /width: '210mm'/);
  assert.match(src, /height: '297mm'/);
  assert.match(src, /cfg\.cols \* cfg\.rows/);
});

// REAL LIFE: if this fails, raw HTML is being written into a page that prints a QR from a link, which is exactly how injection bugs start.
test('11. none of the new files writes raw HTML', () => {
  for (const rel of [PAGE, CELL, SHEET, QR, PRINT, 'src/lib/qrMatrix.js', 'src/lib/posterView.js']) {
    assert.doesNotMatch(code(rel), /dangerouslySetInnerHTML/, rel);
  }
});

// REAL LIFE: if this fails, the Print button throws a build error or does nothing.
test('12. the print button is a client component and calls window.print', () => {
  const src = readFileSync(here(PRINT), 'utf8');
  assert.match(src, /^(\/\/.*\n)+'use client';/m);
  assert.match(code(PRINT), /window\.print\(\)/);
});

// REAL LIFE: if this fails, the shop link card lost a button the owner already uses, or the new button points somewhere else.
test('13. the shop link card gained a Print poster button and kept every old button', () => {
  const src = code(CARD);
  assert.match(src, /import \{ POSTER_PAGE_HREF \} from '..\/..\/lib\/posterView'/);
  assert.match(src, /posterHref = POSTER_PAGE_HREF/);
  assert.match(src, /Print poster/);
  for (const old of ['Copy link', 'Open', 'WhatsApp']) assert.ok(src.includes(old), `lost the ${old} button`);
});

// REAL LIFE: if this fails, the printed code is blurry at the edges, or has no white border, or no longer uses one colour class, and phones scan it less reliably.
test('14. the code component draws crisp squares on a white square in one colour', () => {
  const src = code(QR);
  assert.match(src, /shapeRendering="crispEdges"/);
  assert.match(src, /<rect width=\{qr\.size\} height=\{qr\.size\} fill="#ffffff"/);
  assert.match(src, /fill="currentColor"/);
  assert.match(src, /if \(!qr\) return null/);
  assert.match(src, /\$\{mm\}mm/);
});

// REAL LIFE: if this fails, a fact that must live in one place (the page address, the poster tag, the sentence) was copied into another file and will drift.
test('15. the page address, the poster tag and the Rahisisha sentence are each written once', () => {
  const files = allSource();
  const owners = (needle) => files.filter((f) => f.text.includes(needle)).map((f) => f.rel);
  assert.deepEqual(owners("'/print/poster'"), ['src/lib/posterView.js']);
  assert.deepEqual(owners('ref=poster'), []);
  assert.deepEqual(owners('Business management for Kenyan SMEs.').filter((r) => r !== 'src/lib/shareMeta.js' && !r.includes('sellContent')), []);
});

// REAL LIFE: if this fails, some file links to a poster address that does not exist (for example /setup/poster). The seller taps Print poster and lands on a 404 page.
test('16. nothing in src still links to a different poster address', () => {
  const files = allSource().filter((f) => /poster/i.test(f.text) && !f.rel.includes('posterView') );
  for (const f of files) assert.doesNotMatch(f.text, /\/setup\/poster|\/poster\b(?!-)/, f.rel);
});

const HOOK = 'src/hooks/useSheetDownload.js';
const DLBTN = 'src/components/shared/DownloadPdfButton.js';
const PDFLIB = 'src/lib/pdfFromJpeg.js';

// REAL LIFE: if this fails, every seller downloads the picture package with the first page they open, which slows the whole website on a mobile connection.
test('17. the picture package is loaded only when Download is tapped', () => {
  const src = code(HOOK);
  assert.match(src, /await import\('html-to-image'\)/);
  assert.doesNotMatch(src, /^import .*html-to-image/m);
  for (const f of allSource().filter((x) => x.rel !== HOOK)) assert.doesNotMatch(f.text, /html-to-image/, f.rel);
});

// REAL LIFE: if this fails, a double tap draws two huge pictures at once and a low-memory phone closes the tab, or a failure leaves the button stuck.
test('18. the hook blocks a second tap, always clears busy, and shows one friendly error', () => {
  const src = code(HOOK);
  assert.match(src, /if \(busy\) return;/);
  assert.match(src, /finally \{\s*setBusy\(false\);/);
  assert.match(src, /catch \{\s*setError\('We could not make your PDF\. Use Print, then choose Save as PDF\.'\)/);
  assert.match(src, /URL\.revokeObjectURL/);
  // Nothing leaves the browser.
  assert.doesNotMatch(src, /fetch\(|XMLHttpRequest|sendBeacon/);
});

// REAL LIFE: if this fails, the sharpness is typed in two places and a later change to one leaves the PDF blurry or too heavy.
test('19. the hook takes the sharpness and the PDF writer from the shared files', () => {
  const src = code(HOOK);
  assert.match(src, /pixelRatio: pixelRatioFor\(DOWNLOAD_DPI\)/);
  assert.match(src, /import \{ jpegToPdf \} from '\.\.\/lib\/pdfFromJpeg\.js'/);
  assert.match(src, /image\/jpeg/);
  assert.doesNotMatch(src, /\b300\b|\b96\b/);
});

// REAL LIFE: if this fails, the Download button looks different from the other buttons, or it does its own PDF work and the hook is bypassed.
test('20. the button is a thin shell: shared hook, shared look, error announced', () => {
  const src = code(DLBTN);
  assert.match(src, /import \{ useSheetDownload \} from '\.\.\/\.\.\/hooks\/useSheetDownload'/);
  assert.match(src, /buttonClass\('primary', !busy\)/);
  assert.match(src, /role="alert"/);
  assert.match(src, /disabled=\{busy\}/);
  assert.doesNotMatch(src, /html-to-image|jpegToPdf/);
  // The Print button uses the same shared look as well, so no copy of its classes exists.
  assert.match(code(PRINT), /buttonClass\('neutral'\)/);
});

// REAL LIFE: if this fails, the seller sees only Print on the poster page (the exact complaint that started this change), or Download is shown before there is a code to download.
test('21. the page shows Download PDF and Print side by side, for the sheet and a safe file name', () => {
  const src = code(PAGE);
  assert.match(src, /<DownloadPdfButton targetId=\{POSTER_SHEET_ID\} fileName=\{posterFileName\(shop\.name, size\)\} \/>/);
  assert.match(src, /<PrintButton label="Print" \/>/);
  assert.match(src, /\{shopQr && \(/);
  // The PDF writer is pure: no browser objects, so it can be tested and reused.
  assert.doesNotMatch(code(PDFLIB), /window|document|fetch\(/);
});
```

REAL LIFE: if this fails, the join code no longer points at the seller page with the poster tag.

---

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Test 1: run npm install in apps/web and commit package.json and package-lock.json together.
  Test 4: the page was moved into the (authed) folder; move it back to src/app/print/poster.
  Test 8: the cell has a hard-coded size or size name, or knows about plans; read sizes from posterSize and leave plans to the page. Test 7: the plan rule left the server page or ownerShop stopped returning the plan.
  Test 15: a second file contains a fact that belongs in lib/posterView.js or lib/shareMeta.js; import it instead.

---

## If you only read this part

- **Why This File Exists:**   The poster is made of several files. This test reads them as text and proves they use the shared table, the shared logo and the shared pill component, that nothing writes raw HTML, that the page stays outside the owner layout, and that the old shop link buttons still exist. It is the DRY guard for this batch.
- **What It Solves:**   Real life: a month from now someone adds a second 'Print poster' button and types the page address by hand. Test 15 fails and points at the new file.
- **How To Use:**   cd apps/web; node --test tests/posterWiring.test.mjs   When you add a new poster file, add its path to the constants at the top and one test for what it must never do.
