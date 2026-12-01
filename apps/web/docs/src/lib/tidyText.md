**FILE: apps/web/src/lib/tidyText.js**

## RELATED FILES

- [apps/web/src/lib/tidyText.js](../../../src/lib/tidyText.js) the file itself
- [apps/web/docs/src/lib/tidyText.md](tidyText.md) its guide
- [apps/web/tests/tidyText.test.mjs](../../../tests/tidyText.test.mjs) tests it
- [apps/web/src/components/shop/ShopAbout.js](../../../src/components/shop/ShopAbout.js) cleans the About text
- [apps/web/src/components/shop/ShopContactTab.js](../../../src/components/shop/ShopContactTab.js) cleans the hours, areas and delivery note
- [apps/web/src/app/shop/[slug]/page.js](../../../src/app/shop/%5Bslug%5D/page.js) cleans the one-line description in the header

## WHY THIS FILE EXISTS

shows what the owner wrote in a clean, readable form, however they typed it.

## WHY IMPORTANT

owners type on phones: ALL CAPS, no capitals, double spaces, "hello.we sell dresses". The shop page is the shop's face and must look tidy.

## DANGER

it only changes how the text is SHOWN. Never save the cleaned text back: the owner's own words stay as they typed them. It must never delete words or change meaning; it only fixes spaces, capitals and spacing after punctuation.

## WHAT IT SOLVES

Real life: a shopkeeper writes "WE SELL DRESSES.OPEN MON-SAT   8 TO 6" and the shop page shows "We sell dresses. Open mon-sat 8 to 6".

## SYSTEM DESIGN

lib layer, pure functions. Component -> tidyText(raw) -> clean text. No network, no database.

## SYSTEM DESIGN PRINCIPLE

clean at the edge when displaying (the stored data stays the owner's), functional core, easy to test.

## RULES

tidyText: trim, one space between words, at most one blank line in a row, space after . , ! ? ; when most letters are capitals the text is lowercased first; every sentence starts with a capital. tidyLine: the same for a single line and capitalises each comma-separated item (areas, hours).

## HOW TO USE (worked example)

```js
<p>{tidyText(shop.about)}</p>   <dd>{tidyLine(shop.area)}</dd>
```

## REUSE IN FUTURE PROJECTS

any site where non-technical people type their own descriptions: a farm marketplace, a salon page, a school notice board. Copy the file (and its test), rename the words, run the test first.

## LINE BY LINE

```js
function isShouting(text) {
  const letters = text.replace(/[^A-Za-z]/g, '');
  if (letters.length < 6) return false;
  const upper = letters.replace(/[^A-Z]/g, '').length;
  return upper / letters.length > 0.7;
}
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

```js
function capitaliseSentences(text) {
  return text.replace(/(^|[.!?]\s+|\n)([a-z])(?![a-z]*[A-Z])/g, (m, lead, ch) => lead + ch.toUpperCase());
}
```
Capital letter at the start and after . ! ? (and after a new line). A word with a capital inside (iPhone, eBay) is left alone.

```js
export function tidyLine(raw) {
  if (typeof raw !== 'string') return '';
  let t = raw.replace(/\s+/g, ' ').trim();
  if (!t) return '';
  if (isShouting(t)) t = t.toLowerCase();
  t = t.replace(/([,;!?])(?=[A-Za-z])/g, '$1 ').replace(/([a-zA-Z])\.(?=[A-Za-z]{2})/g, '$1. ');
  t = t.replace(/\s+([,;.!?])/g, '$1');
  t = capitaliseSentences(t);
  t = t.replace(/(^|,\s+)([a-z])(?![a-z]*[A-Z])/g, (m, lead, ch) => lead + ch.toUpperCase());
  return t;
}
```
tidyLine(raw) -> one clean line ('' for nothing). a space after , ; . ! ? when a letter follows straight away ("Nairobi,Kitengela" -> "Nairobi, Kitengela"); keeps 8.30 and 0722 numbers no space before , ; . ! ? each comma item starts with a capital: "nairobi, kitengela" -> "Nairobi, Kitengela"

```js
export function tidyText(raw) {
  if (typeof raw !== 'string') return '';
  const lines = raw.replace(/\r\n/g, '\n').split('\n').map((l) => l.replace(/[ \t]+/g, ' ').trim());
  const joined = lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  if (!joined) return '';
  let t = isShouting(joined) ? joined.toLowerCase() : joined;
  t = t.replace(/([,;!?])(?=[A-Za-z])/g, '$1 ').replace(/([a-zA-Z])\.(?=[A-Za-z]{2})/g, '$1. ');
  t = t.replace(/ +([,;.!?])/g, '$1');
  return capitaliseSentences(t);
}
```
tidyText(raw) -> clean paragraphs (blank lines the owner typed are kept, but never more than one in a row).

## WHEN SOMETHING GOES WRONG

a brand name like "iPhone" becomes "Iphone" in an all-caps text -> expected only for ALL-CAPS input; mixed-case text keeps its own capitals.

## IF YOU ONLY READ THIS PART

owners type on phones: ALL CAPS, no capitals, double spaces, "hello.we sell dresses". The shop page is the shop's face and must look tidy.

Use it like this: `<p>{tidyText(shop.about)}</p>   <dd>{tidyLine(shop.area)}</dd>`
