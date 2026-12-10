# csvProxy.js

**FILE: apps/web/src/lib/csvProxy.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/lib/csvProxy.js](../../../src/lib/csvProxy.js) : the code itself.
- [apps/web/docs/src/lib/csvProxy.md](csvProxy.md) : its own guide
- [apps/web/src/app/(authed)/reports/payments/csv/route.js](../../../src/app/%28authed%29/reports/payments/csv/route.js) : uses it
- [apps/web/src/app/(authed)/reports/unpaid/csv/route.js](../../../src/app/%28authed%29/reports/unpaid/csv/route.js) : uses it
- [apps/web/src/lib/reportsView.js](../../../src/lib/reportsView.js) : reportApiPath builds the API address this adds format=csv to
- [apps/api/src/controllers/reportsMoney.controller.js](../../../../api/src/controllers/reportsMoney.controller.js) : the endpoints that answer ?format=csv
- [apps/api/src/utils/csv.js](../../../../api/src/utils/csv.js) : makes the file text on the API

## WHY THIS FILE EXISTS

The browser cannot download a CSV straight from the API: the login cookie belongs to this website. So a web route asks the API for you (sending the cookie) and hands the file on.

## WHY IMPORTANT

Without it, Download CSV would open the API address with no login and fail, or you would have to expose the token to the browser.

## DANGER

1. Forwarding more than the cookie would leak headers. 2. A failed API call must not download a file that says "error". 3. The file name must come from the API, not from user input.

## WHAT IT SOLVES

Real life: Amina taps Download CSV on the November Payments report and her phone saves payments-2026-11-01-to-2026-11-30.csv, opened in Excel for her accountant.

## SYSTEM DESIGN PRINCIPLE

DRY (two routes share one helper); least privilege (only the cookie is forwarded); fail loud (an API error becomes an error response).

## SYSTEM DESIGN

Layer: server helper. Flow: phone -> route.js -> [csvProxy] -> API /reports/... ?format=csv -> file -> phone.
  In: an API path. Out: a Response with the file. Must never: parse or change the CSV, or show a token.

## RULES

1. Not logged in -> /login. 2. API 401 -> /login. 3. API 400 -> a 400 with the reason. 4. Any other failure -> 502. 5. Success streams the bytes with the API content type and file name.

## WHY IT IS USED

Both CSV routes (payments and unpaid) call csvProxy(apiPath).

## PRACTICAL EXAMPLE

export async function GET(request) { return csvProxy(reportApiPath("payments", state) + "&format=csv"); }

## DECISIONS

A route handler in the web app instead of exposing the API cookie to the browser: the cookie stays httpOnly.

## WHERE USED

See RELATED FILES.

## TRADEOFFS

Gain: safe and simple. Cost: the file passes through the web server (fine for 200 to a few thousand rows). Change it if files grow to tens of thousands of rows.

## HOW TO USE

return csvProxy("/reports/unpaid?format=csv");

## REUSE IN FUTURE PROJECTS

1. A salon booking app: Takings and Unpaid deposits reports. 2. A school fee tracker: Fees received and Outstanding. Copy this file, change the words and the API path.

## WHEN SOMETHING GOES WRONG

Download opens the login page -> the token cookie is missing or expired. 502 -> the API is down or the path is wrong; open the API path in a tool and read the error.

## EXPLAINED PIECE BY PIECE

Read the cookie, call the API, check the answer, return the same bytes with the same name.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
const API_URL = process.env.NEXT_PUBLIC_API_URL;
```

The API address (it already ends in /v1).

```js
export async function csvProxy(apiPath) {
  // STEP 1: the login note. No note means not logged in.
  const token = (await cookies()).get('token')?.value;
  if (!token) redirect('/login');

  // STEP 2: ask the API as the owner, never cached.
  const res = await fetch(`${API_URL}${apiPath}`, { headers: { Cookie: `token=${token}` }, cache: 'no-store' });

  // STEP 3: the API says the note is not valid -> login. Other failures are loud, never a file full of an error message.
  if (res.status === 401) redirect('/login');
  if (res.status === 400) return new Response('That date range is not valid.', { status: 400 });
  if (!res.ok) return new Response('The report could not be made right now. Please try again.', { status: 502 });

  // STEP 4: hand the file on unchanged, with the name the API chose.
  const headers = new Headers();
  headers.set('Content-Type', res.headers.get('content-type') || 'text/csv; charset=utf-8');
  const disposition = res.headers.get('content-disposition');
  if (disposition) headers.set('Content-Disposition', disposition);
  headers.set('Cache-Control', 'no-store');
  return new Response(res.body, { status: 200, headers });
}
```

csvProxy(apiPath) -> a Response that downloads the file. apiPath already includes format=csv. Real life: Amina taps Download CSV; this runs on the server and returns the file to her phone.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Download opens the login page -> the token cookie is missing or expired. 502 -> the API is down or the path is wrong; open the API path in a tool and read the error.

## If you only read this part

- **Why This File Exists:**   The browser cannot download a CSV straight from the API: the login cookie belongs to this website. So a web route asks the API for you (sending the cookie) and hands the file on.
- **What It Solves:**   Real life: Amina taps Download CSV on the November Payments report and her phone saves payments-2026-11-01-to-2026-11-30.csv, opened in Excel for her accountant.
- **How To Use:**   return csvProxy("/reports/unpaid?format=csv");
