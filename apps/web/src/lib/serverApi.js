// =============================================================================
// serverApi.js — call the API from a server page, carrying the login cookie
// =============================================================================
//
// WHY THIS FILE EXISTS:
// - Dashboard pages run on the website's server. To get data they must call the
//   API AND show it the visitor's login cookie, or the API answers 401
//
// WHY IMPORTANT:
// - It is the only way private pages get their data. The data always comes from
//   the API, which uses the tenant-scoped connection (req.db)
//
// DANGER (if this file does not exist):
// - Every page repeats the cookie-forwarding code, and one gets it wrong
// - Or a page is tempted to read the database directly and skip the tenant lock
//
// WHAT IT SOLVES:
// - serverGet('/dashboard') returns the data, or sends a logged-out visitor to /login
//
// SYSTEM DESIGN PRINCIPLE: One door to the API
// - Pages never talk to the database. They call the API through this helper
//
// RULES:
// - Server only (it uses next/headers). Never import it into a 'use client' file
// - 401 means "not logged in": redirect to /login. Any other failure THROWS, so
//   a broken API shows an error and never a fake empty page
// - Do not wrap redirect() in try/catch
//
// PRACTICAL EXAMPLE:
//   const data = await serverGet('/dashboard');
//   // data.ordersToday, data.balanceCents, data.latestProducts
//
// WHERE YOU WILL USE THIS IN FUTURE PROJECTS:
// - Every server-rendered page that needs private data from a separate API
//
// TRADEOFFS:
// + One place for cookie forwarding and error rules
// - Only handles GET for now. Add serverPost when a page needs to write
//
// HOW TO USE:
//   import { serverGet } from '../../../lib/serverApi';
// =============================================================================

// cookies: lets a server file read the cookie jar of the current visit
import { cookies } from 'next/headers';

// redirect: sends the visitor to another page
import { redirect } from 'next/navigation';

// The API address (it already ends in /v1)
const API_URL = process.env.NEXT_PUBLIC_API_URL;

// -----------------------------------------------------------------------------
// serverGet — GET something from the API as the logged-in visitor
// path: for example '/dashboard'. Returns the "data" part of the API's answer
// -----------------------------------------------------------------------------
export async function serverGet(path) {

  // STEP 1: take the login note out of this visit's cookie jar
  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;

  // STEP 2: no note at all means not logged in
  if (!token) redirect('/login');

  // STEP 3: call the API, showing the note exactly like a browser would
  const res = await fetch(`${API_URL}${path}`, {
    headers: { Cookie: `token=${token}` },
    cache: 'no-store', // always fresh numbers, never an old copy
  });

  // STEP 4: the API says the note is not valid (expired, fake): go to login
  if (res.status === 401) redirect('/login');

  // STEP 5: any other failure is a real problem. Throw, so we never show a
  // page full of zeros that look real
  if (!res.ok) {
    throw new Error(`API ${path} failed with status ${res.status}`);
  }

  // STEP 6: the API answers { data: ... }. Hand back just the data
  const json = await res.json();
  return json.data;
}


// =============================================================================
// serverGetPage  (Week 29 Day 4, ADDED below the original serverGet)
// =============================================================================
// WHY IT EXISTS
//   serverGet hands back only the "data" part of the API's answer. A paged list
//   (inbox, payments) ALSO needs "nextCursor" (the bookmark for the next page).
//   serverGet throws that away, so this sibling returns both.
//
// RETURNS   { data, nextCursor }   (nextCursor is null on the last page)
//
// RULES: identical to serverGet. 401 -> /login. Any other failure THROWS, so a
// broken API shows the error page and never an empty list that looks real.
// Real life: serverGet is "give me the shop's numbers"; serverGetPage is "give
// me this page of the register AND the bookmark to the next page".
// =============================================================================
export async function serverGetPage(path) {
  // STEP 1: same login-cookie handling as serverGet
  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;
  if (!token) redirect('/login');

  // STEP 2: call the API as the logged-in visitor, never cached
  const res = await fetch(`${API_URL}${path}`, {
    headers: { Cookie: `token=${token}` },
    cache: 'no-store',
  });

  // STEP 3: 401 = not logged in (redirect); anything else not OK = throw
  if (res.status === 401) redirect('/login');
  if (!res.ok) {
    throw new Error(`API ${path} failed with status ${res.status}`);
  }

  // STEP 4: return the list AND the bookmark
  const json = await res.json();
  // (Week 31 Day 3) totals is sent only by GET /v1/payments ({ count, totalCents }); every other list gets null, so older callers are unchanged.
  return { data: json.data, nextCursor: json.nextCursor ?? null, totals: json.totals ?? null };
}

// -----------------------------------------------------------------------------
// serverGetOptional: like serverGet, but "not found" is an answer, not a crash
// -----------------------------------------------------------------------------
// WHY: the Edit page asks for ONE product. If the id is wrong, or the product
// was deleted, or it belongs to another shop, the API says 404 (or 400 for a
// badly shaped id). serverGet throws on that, which shows the scary error page.
// Here we return null instead, so the page can show the friendly "not found".
//
// REAL LIFE: asking the shopkeeper for a dress that is not in stock. "We don't
// have it" is a normal answer, not a fire.
//
// Everything else behaves like serverGet: no login -> /login, 401 -> /login,
// any other failure throws, so real problems are still loud.
export async function serverGetOptional(path) {
  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;
  if (!token) redirect('/login');

  const res = await fetch(`${API_URL}${path}`, {
    headers: { Cookie: `token=${token}` },
    cache: 'no-store',
  });

  if (res.status === 401) redirect('/login');
  if (res.status === 404 || res.status === 400) return null;
  if (!res.ok) {
    throw new Error(`API ${path} failed with status ${res.status}`);
  }

  const json = await res.json();
  return json.data;
}