# csv.test.js

**FILE: apps/api/tests/csv.test.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [tests/csv.test.js](../../tests/csv.test.js) : the code itself.
- [apps/api/docs/tests/csv.test.md](csv.test.md) : its own guide
- [apps/api/src/utils/csv.js](../../src/utils/csv.js) : the code under test
- [apps/api/src/controllers/reportsMoney.controller.js](../../src/controllers/reportsMoney.controller.js) : the caller

## WHY THIS FILE EXISTS

The CSV helper writes files owners open in Excel. These tests pin quoting, the formula guard, the byte order mark and the file name.

## WHY IMPORTANT

A wrong quote shifts every column; a missing guard lets a customer name run as a spreadsheet formula on the owner's computer.

## DANGER

If the formula-guard test is removed, a change could drop the guard and nobody would notice until a hostile name was downloaded.

## WHAT IT SOLVES

Real life: a customer called =HYPERLINK("http://bad") orders. The owner downloads Unpaid orders; the cell must be plain text.

## SYSTEM DESIGN PRINCIPLE

Test the pure core directly; one behaviour per test.

## SYSTEM DESIGN

Layer: test (pure unit tests, no database, no server). Flow: test -> csv.js. Nothing is mocked.

## RULES

1. Each test has a REAL LIFE line. 2. Expected text is written out in full so a change is visible. 3. Never edit an expectation to fit the code before asking who it hurts.

## WHY IT IS USED

Run with every API test run before a push.

## PRACTICAL EXAMPLE

Test 2: the name Mama, Joy must stay in one cell, so it is wrapped in quotes.

## DECISIONS

No database here on purpose: these run in milliseconds and cannot fail because Postgres is stopped.

## WHERE USED

npm test in apps/api.

## TRADEOFFS

Gain: fast and exact. Cost: it does not prove Excel opens the file; open one download by hand once.

## HOW TO USE

cd apps/api && node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/csv.test.js --runInBand

THIS WHEN A TEST FAILS
  Read the test name as a sentence, find its REAL LIFE line. 1-2 columns break (owner sees wrong numbers), 3 formula guard (security), 4 file opens with wrong letters, 5 download name.

## REUSE IN FUTURE PROJECTS

1. A salon booking app: same file shape for its own money report. 2. A school fee tracker: same shape for fees. Copy this file, rename the tables and keep the isolation test; first test to run: this file.

## WHEN SOMETHING GOES WRONG

A test fails after you edit csv.js: compare the received text with the expected text in the failure; the difference shows which rule changed.

## EXPLAINED PIECE BY PIECE

Five tests, one per rule: plain cells, quoting, the guard, the file start, the file name.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import { csvCell, toCsv, csvFileName } from '../src/utils/csv.js';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
describe('csv helper', () => {
  // REAL LIFE: an ordinary row (a number and a null) must stay as plain cells, empty where there is no value.
  test('1. plain values and empty values', () => {
    expect(csvCell('Wanjiru')).toBe('Wanjiru');
    expect(csvCell(3500)).toBe('3500');
    expect(csvCell(null)).toBe('');
    expect(csvCell(undefined)).toBe('');
  });

  // REAL LIFE: a customer called Mama, Joy (or with a quote in the name) must not push the amount into the wrong column.
  test('2. commas, quotes and line breaks are wrapped and quotes doubled', () => {
    expect(csvCell('Mama, Joy')).toBe('"Mama, Joy"');
    expect(csvCell('Mama "Joy"')).toBe('"Mama ""Joy"""');
    expect(csvCell('a\nb')).toBe('"a\nb"');
  });

  // REAL LIFE: a hostile name that starts like a formula must not run when the owner opens the file.
  test('3. a cell that starts like a formula gets a leading apostrophe', () => {
    expect(csvCell('=HYPERLINK("http://bad")')).toBe('"\'=HYPERLINK(""http://bad"")"');
    expect(csvCell('+254712345678')).toBe("'+254712345678");
    expect(csvCell('-5')).toBe("'-5");
    expect(csvCell('@cmd')).toBe("'@cmd");
  });

  // REAL LIFE: Excel must read Swahili letters, and the file must have one header line then the rows, ending with a new line.
  test('4. the file starts with a byte order mark and uses CRLF lines', () => {
    const text = toCsv([{ key: 'a', label: 'Customer' }, { key: 'b', label: 'Amount (KES)' }], [{ a: 'Mama, Joy', b: '3500.00' }, { a: 'Amina', b: '10.00' }]);
    expect(text).toBe('\uFEFFCustomer,Amount (KES)\r\n"Mama, Joy",3500.00\r\nAmina,10.00\r\n');
    expect(toCsv([{ key: 'a', label: 'A' }], [])).toBe('\uFEFFA\r\n');
  });

  // REAL LIFE: the download name is tidy and cannot carry odd characters into a header.
  test('5. csvFileName keeps only safe characters', () => {
    expect(csvFileName('payments', '2026-12-01', '2026-12-09')).toBe('payments_2026-12-01_to_2026-12-09.csv');
    expect(csvFileName('unpaid-orders')).toBe('unpaid-orders.csv');
    expect(csvFileName('a"b\r\nc', '2026-12-01', '2026-12-09')).toBe('abc_2026-12-01_to_2026-12-09.csv');
  });
});
```

Plain words: this block is explained by the comments written inside it (see the code above).

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

A test fails after you edit csv.js: compare the received text with the expected text in the failure; the difference shows which rule changed.

## If you only read this part

- **Why This File Exists:**   The CSV helper writes files owners open in Excel. These tests pin quoting, the formula guard, the byte order mark and the file name.
- **What It Solves:**   Real life: a customer called =HYPERLINK("http://bad") orders. The owner downloads Unpaid orders; the cell must be plain text.
- **How To Use:**   cd apps/api && node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/csv.test.js --runInBand THIS WHEN A TEST FAILS   Read the test name as a sentence, find its REAL LIFE line. 1-2 columns break (owner sees wrong numbers), 3 formula guard (security), 4 file opens with wrong letters, 5 download name.
