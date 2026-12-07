/**
 * FILE: apps/api/src/services/todayParams.js   (Week 31 Day 1, Today page: search, sort, pills, category and pages, API part)
 *
 * RELATED FILES:
 *  - apps/api/docs/src/services/todayParams.md : the guide for this file.
 *  - apps/api/src/services/today.service.js : builds the SQL from the options this file returns.
 *  - apps/api/src/controllers/today.controller.js : calls parseTodayQuery with req.query.
 *  - apps/api/tests/todayParams.test.js : checks every rule here.
 *  - apps/web/src/lib/todayView.js : the web copy of the allowed words (filters, sorts, pills); tests keep both in step.
 * UPDATE (Week 31 Day 1, All tile): ALL_SORTS (kind, newest, oldest) and ALL_PILLS (all, today, overdue, big) are the words the All tile
 *      accepts; parseTodayQuery keeps them on filter=all (category and page are still ignored there). Added, nothing removed.
 *
 * WHY THIS FILE EXISTS: GET /v1/today now takes ?filter=&q=&sort=&pill=&category=&page=. Anything typed in an address bar
 *      is untrusted. This ONE pure file turns it into a small safe set of options, so the SQL only ever sees allowed words.
 * WHY IMPORTANT: sort words go into the ORDER BY of a query. If a visitor's own text reached the SQL, that would be an injection hole.
 *      Here every sort and pill is picked from a fixed list; the search word is only ever passed as a query parameter.
 * DANGER: never put a raw query value into SQL text. Add a new sort or pill HERE (the list), then map it to SQL in today.service.js.
 * WHAT IT SOLVES: Real life: ?filter=pack&sort=newest&pill=old&q=%25mary&page=2 -> { filter:'pack', sort:'newest', pill:'old', q:'%mary', page:2 }.
 *
 * SYSTEM DESIGN: layer = service helper (pure, no database). Flow: address -> web page -> GET /v1/today?... -> controller -> [parseTodayQuery]
 *      -> options -> today.service SQL. In: req.query (any shape). Out: the options object. Never: throws, reads the clock, or touches the database.
 * SYSTEM DESIGN PRINCIPLE: allow-list validation (only known words pass); lenient parsing (a bad word falls back to the default, because
 *      addresses are typed or old bookmarks); functional core.
 * RULES: 1) unknown filter means all. 2) q is trimmed and cut to 60 characters. 3) sort and pill count only if they belong to the chosen kind,
 *      otherwise the kind's default. 4) category counts only for orders to pack, low stock and missing costs (not chats). 5) page counts only for a specific filter and must be a whole
 *      number from 1 to 1000; anything else is 1. 6) filter=all never pages (each kind shows its first 20).
 * DECISIONS: lenient (no 400 errors) so an old bookmark still opens; the per-kind lists of sorts and pills are the single source of truth.
 * WHERE USED: today.controller.js and today.service.js. TRADEOFFS: a typo in an address silently shows the default instead of an error.
 *
 * HOW TO USE: const options = parseTodayQuery(req.query);   // { filter, q, sort, pill, category, page }
 * REUSE IN FUTURE PROJECTS: any list endpoint with filter, search, sort and pages: copy the allow-list tables and the parse function.
 *      Salon app: kinds = bookings, clients; sorts = soonest, newest. Checklist: this file, its test, the service that uses it.
 * WHEN SOMETHING GOES WRONG: a sort has no effect -> its word is missing from SORTS for that kind (or the service map). Page always 1 ->
 *      the filter was all, or page was not a whole number.
 *
 * EXPLAINED PIECE BY PIECE: allow-lists first, then small helpers, then parseTodayQuery.
 */

// The page size: how many rows one page shows. Same number the first version capped each kind at.
export const PAGE_SIZE = 20;

// The most characters of a search word we keep. Real life: nobody types a 200 letter customer name.
export const MAX_Q = 60;

// The most pages we allow (a safety stop; 1000 pages of 20 is 20,000 jobs).
export const MAX_PAGE = 1000;

// The kinds, in page order.
export const KINDS = ['pack', 'reply', 'low', 'cost'];

// FILTERS: 'all' plus the kinds.
export const FILTERS = ['all', ...KINDS];

// SORTS: the sort words each kind accepts. The FIRST word is that kind's default.
//   pack/reply: oldest (waited longest), newest, name. low: emptiest first, name. cost: most units first, name.
export const SORTS = {
  pack: ['oldest', 'newest', 'name'],
  reply: ['oldest', 'newest', 'name'],
  low: ['emptiest', 'name'],
  cost: ['units', 'name'],
};

// PILLS: the pill words each kind accepts. The FIRST word ('all') means "no extra filter".
//   pack:  today = paid today; old = waiting 2 days or more; big = KES 5,000 or more.
//   reply: hour = waiting over an hour; today = wrote today; old = waiting over a day.
//   low:   out = sold out only; low = running low only; last = exactly 1 left.
//   cost:  many = 3 or more sold; week = sold in the last 7 days.
export const PILLS = {
  pack: ['all', 'today', 'old', 'big'],
  reply: ['all', 'hour', 'today', 'old'],
  low: ['all', 'out', 'low', 'last'],
  cost: ['all', 'many', 'week'],
};

// CATEGORY_KINDS: the kinds a category can narrow. A chat has no product, so replies take none.
//   pack = orders with at least one item from that category; low = products; cost = sold items.
export const CATEGORY_KINDS = ['pack', 'low', 'cost'];

// (Week 31 Day 1, All tile) ALL_SORTS / ALL_PILLS: the words the All tile offers. The first sort is the default.
//   kind = the old order (orders, messages, stock, costs). newest / oldest mix orders and messages by time (stock and costs go last).
//   Pills cut across kinds: today (orders + messages from today), overdue (orders 2+ days, messages over a day, sold-out stock),
//   big (orders from KES 5,000). Real life: "Overdue" is the one tap that shows everything that is late.
export const ALL_SORTS = ['kind', 'newest', 'oldest'];
export const ALL_PILLS = ['all', 'today', 'overdue', 'big'];

// first(value): Express gives an array when a word repeats (?q=a&q=b); take the first.
const first = (value) => (Array.isArray(value) ? value[0] : value);

// text(value): a trimmed string, or '' when it is not text.
const text = (value) => (typeof first(value) === 'string' ? first(value).trim() : '');

// parseTodayQuery(query): the safe options for one request. Never throws.
// Real life: ?filter=low&pill=out&category=womens-fashion -> { filter:'low', pill:'out', category:'womens-fashion', sort:'emptiest', page:1, q:'' }.
export function parseTodayQuery(query = {}) {
  const q = query ?? {};
  const filterWord = text(q.filter);
  const filter = FILTERS.includes(filterWord) ? filterWord : 'all';
  const search = text(q.q).slice(0, MAX_Q);

  // On "all" the extra controls do not apply: every kind shows its first page in its default order.
  if (filter === 'all') {
    // (Week 31 Day 1) The All tile has its own sort and pill words; category and page still do not apply.
    const allSort = text(q.sort);
    const allPill = text(q.pill);
    return {
      filter,
      q: search,
      sort: ALL_SORTS.includes(allSort) ? allSort : ALL_SORTS[0],
      pill: ALL_PILLS.includes(allPill) ? allPill : 'all',
      category: '',
      page: 1,
    };
  }

  const sortWord = text(q.sort);
  const pillWord = text(q.pill);
  const pageNumber = Number(text(q.page));
  const slug = text(q.category).slice(0, 80);

  return {
    filter,
    q: search,
    sort: SORTS[filter].includes(sortWord) ? sortWord : SORTS[filter][0],
    pill: PILLS[filter].includes(pillWord) ? pillWord : 'all',
    // A category only means something where a job is tied to a product (orders, low stock, sold items), never for chats.
    category: CATEGORY_KINDS.includes(filter) ? slug : '',
    page: Number.isInteger(pageNumber) && pageNumber >= 1 && pageNumber <= MAX_PAGE ? pageNumber : 1,
  };
}

// likePattern(word): turns a search word into a safe LIKE pattern. % and _ and \ typed by a visitor are treated as plain letters.
// Real life: someone searches "100%" and must find "100%" and not everything.
export function likePattern(word) {
  return `%${String(word).replace(/[\\%_]/g, '\\$&')}%`;
}
