# csv.js

**FILE: apps/api/src/utils/csv.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/utils/csv.js](../../../src/utils/csv.js) : the code itself.
- [apps/api/docs/src/utils/csv.md](csv.md) : its own guide
- [apps/api/tests/csv.test.js](../../../tests/csv.test.js) : tested by
- [apps/api/src/controllers/reportsMoney.controller.js](../../../src/controllers/reportsMoney.controller.js) : the only caller: builds the Payments and Unpaid orders downloads

## WHY THIS FILE EXISTS

An owner wants to open a report in Excel or Google Sheets, send it to an accountant, or keep it. A CSV is the plain file every spreadsheet opens.

## WHY IMPORTANT

A customer's name is typed by a stranger. If a name like =HYPERLINK("http://bad") goes into a CSV unchanged, a spreadsheet may run it as a formula
  when the owner opens the file. Quoting commas and quotes wrongly also shifts every column and makes the totals wrong.

## DANGER

1. Without the formula guard, a hostile customer name can run in the owner's spreadsheet. 2. Without quote escaping, a name such as Mama "Joy" breaks the row.
  3. Without the byte order mark, Excel shows Swahili names with broken letters.

## WHAT IT SOLVES

Real life: Amina downloads the Payments report for November and opens it in Excel; every amount is in its own column and a customer called "Mama, Joy" stays in one cell.

## SYSTEM DESIGN PRINCIPLE

Functional core: same input, same output, easy to test. Defence in depth: the formula guard is here, so no caller can forget it.

## SYSTEM DESIGN

Architecture: pure helper (utils layer), no database, no HTTP. Flow: reportsMoney.controller -> [toCsv] -> text sent as a file.
  In: a list of columns and rows. Out: one string. Must never: read the database or know about Express.
  Scale: reports are capped by the date range (at most 366 days) and 200 unpaid rows, so building the string in memory is safe for 10,000 shops.

## RULES

1. Every cell is text. 2. A cell starting with = + - @ tab or carriage return gets a leading apostrophe. 3. A cell with a comma, quote or line break is wrapped in quotes and its quotes are doubled.
  4. Lines end with CRLF (what Excel expects). 5. The file starts with a byte order mark.

## WHY IT IS USED

Called each time an owner presses Download CSV on a report.

## PRACTICAL EXAMPLE

toCsv([{ key: 'name', label: 'Customer' }, { key: 'kes', label: 'Amount (KES)' }], [{ name: 'Mama, Joy', kes: '3500.00' }])
  -> '﻿Customer,Amount (KES)\r\n"Mama, Joy",3500.00\r\n'

## DECISIONS

Hand-written (about twenty lines) instead of a library: the rules are small, and a library is one more thing to keep updated.
  The apostrophe prefix (not a tab) is the usual safe choice: Excel shows the text as typed.

## WHERE USED

apps/api/src/controllers/reportsMoney.controller.js.

## TRADEOFFS

Gain: safe, tiny, tested. Cost: a name that really starts with a dash shows a leading apostrophe in some tools. Change this only if you move to a library.

## HOW TO USE

1. import { toCsv, csvFileName } from '../utils/csv.js'. 2. Make columns [{ key, label }]. 3. Pass rows as plain objects. 4. Send the string with Content-Type text/csv.

## REUSE IN FUTURE PROJECTS

1. A salon booking app: export bookings for the month. Copy this file as it is; only the columns change.
  2. A school fee tracker: export who has not paid. Same file, same tests.
  Nothing here is specific to Rahisisha. Copy checklist: this file and csv.test.js; first test to run: csv.test.js.

## WHEN SOMETHING GOES WRONG

Symptom: columns shift in Excel. Cause: a value has a comma or quote that was not wrapped. Look at csvCell and the test for commas.
  Symptom: a name shows an apostrophe at the front. Cause: it started with = + - or @ on purpose of the guard; that is expected.

## EXPLAINED PIECE BY PIECE

csvCell makes one cell safe. toCsv joins cells into lines and lines into a file. csvFileName builds a tidy file name.

The byte order mark tells Excel the file is UTF-8, so names like "Wanjiru Njoroge" and Swahili letters show correctly.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
const BOM = '﻿';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export function csvCell(value) {
  if (value === null || value === undefined) return '';
  let text = String(value);
  // Formula guard: these first characters make a spreadsheet treat the cell as a formula.
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  // Wrap when the cell has a comma, a quote or a line break, and double the quotes inside.
  if (/[",\r\n]/.test(text)) text = `"${text.replace(/"/g, '""')}"`;
  return text;
}
```

csvCell(value) -> one safe cell of text. Real life: null becomes an empty cell; 3500 becomes 3500; "=SUM(A1)" becomes '=SUM(A1) so it is never run as a formula.

```js
export function toCsv(columns, rows) {
  const header = columns.map((c) => csvCell(c.label)).join(',');
  const lines = (rows || []).map((r) => columns.map((c) => csvCell(r[c.key])).join(','));
  return `${BOM}${[header, ...lines].join('\r\n')}\r\n`;
}
```

toCsv(columns, rows) -> the whole file as text. columns = [{ key, label }]; rows = [{ [key]: value }]. Real life: three columns and two rows give one header line and two data lines.

```js
export function csvFileName(name, from, to) {
  const safe = (x) => String(x ?? '').replace(/[^A-Za-z0-9_-]/g, '');
  return from && to ? `${safe(name)}_${safe(from)}_to_${safe(to)}.csv` : `${safe(name)}.csv`;
}
```

csvFileName(name, from, to) -> a tidy download name. Only letters, numbers, dash and underscore are kept. Real life: ('payments', '2026-12-01', '2026-12-09') -> payments_2026-12-01_to_2026-12-09.csv

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: columns shift in Excel. Cause: a value has a comma or quote that was not wrapped. Look at csvCell and the test for commas.
  Symptom: a name shows an apostrophe at the front. Cause: it started with = + - or @ on purpose of the guard; that is expected.

## If you only read this part

- **Why This File Exists:**   An owner wants to open a report in Excel or Google Sheets, send it to an accountant, or keep it. A CSV is the plain file every spreadsheet opens.
- **What It Solves:**   Real life: Amina downloads the Payments report for November and opens it in Excel; every amount is in its own column and a customer called "Mama, Joy" stays in one cell.
- **How To Use:**   1. import { toCsv, csvFileName } from '../utils/csv.js'. 2. Make columns [{ key, label }]. 3. Pass rows as plain objects. 4. Send the string with Content-Type text/csv.
