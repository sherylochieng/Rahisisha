# BestEarners.js: the Best earners card

**File:** `apps/web/src/components/owner/BestEarners.js`
**Guide:** `apps/web/docs/src/components/owner/BestEarners.md`
**Added:** Week 31 Day 1 (Batch C3, web part)

**RELATED FILES**
- [BestEarners.js](../../../../src/components/owner/BestEarners.js): the code
- [profitView.js](../../../../src/lib/profitView.js) and [its guide](../../lib/profitView.md): decides the state and the sentences
- [dashboard.page.md](../../app/dashboard.page.md): the Overview that fetches the answer and draws this card
- [BestSellers.md](BestSellers.md): the sister list (by units sold), same row look
- [bestEarnersLayout.test.md](../../../tests/bestEarnersLayout.test.md): guards this file's wiring

## WHY THIS FILE EXISTS
Best sellers say what sells most. This card says what EARNS most, which can be a different product. It shows this month's profit and margin and the top five earners, and tells the owner honestly when some sales have no cost yet.

## WHY IMPORTANT
It is the first place owners see the value of typing a cost price. If it lies or crashes, they stop trusting it.

## DANGER
- Private numbers: the signed-in owner's Overview only.
- It never fetches. The page fetches and passes the answer in, so a slow or failed request cannot freeze the card.
- Product names are database text. React escapes them; never use `dangerouslySetInnerHTML`.

## WHAT IT SOLVES
"Floral dress sells 16 a month, but the Linen set earns more per sale" becomes visible.

## SYSTEM DESIGN
Component layer, server-safe and presentational. `Overview page -> BestEarners -> profitCardView (lib) -> markup`. In: `profit` (the API data object or null). Out: a titled card. Must never fetch, save or decide money rules. Five rows at most.

## SYSTEM DESIGN PRINCIPLE
Thin component, rules in a pure lib. DRY: the same peach number circle and row look as Best sellers.

## RULES
1. Title "Best earners", label "This month".
2. Four states from `profitCardView`.
3. A loss row shows in orange. The note is orange and links to Products.
4. Each row links to that product in the Products list.

## LINE BY LINE
```js
const view = profitCardView(profit);
```
All words and the state are decided once, in the lib. The component only draws.

```jsx
{view.message && (<p ...>{view.message}</p>)}
```
The quiet states (unavailable, empty, needsCost) show one grey sentence.

```jsx
{view.state !== 'unavailable' && view.state !== 'empty' && ( ...Profit and Margin boxes... )}
```
The two big numbers appear only when there is a real answer (ready, or needsCost where margin shows a dash).

```jsx
<ol> {view.rows.map((row) => (<li key={row.name}><Link href={row.href}> ...
```
The top five. Each row is a link to the product in your Products list. The rank sits in the peach circle, the name takes the free space and truncates, and the profit and margin sit on the right.

```jsx
<span className={`shrink-0 font-semibold ${row.isLoss ? 'text-orange-700' : 'text-brand-navy'}`}>
```
A loss row is orange so it stands out.

```jsx
{view.note && (<p ... role="status">...<Link href={view.note.href}>{view.note.linkText}</Link></p>)}
```
The orange note with an "Add costs" link. `role="status"` lets a screen reader announce it.

## HOW TO USE
```jsx
const profit = await serverGet(profitPath()).catch(() => null);
<BestEarners profit={profit} />
```

## REUSE IN FUTURE PROJECTS
1. Salon booking app: "Top services by profit". Copy this card and `profitView.js`.
2. Farm marketplace: "Top crops by profit".
Checklist: `BestEarners.js`, `profitView.js`, `salesView.js`, both test files.

## WHEN SOMETHING GOES WRONG
| Symptom | Cause | Fix |
|---|---|---|
| "Profit is not available right now" | the request failed | check the API deploy and your sign-in |
| Margin shows `-` | nothing sold has a cost | add costs and sell |
| Rows empty but you had sales | none of the sold products has a cost | follow the note, Add costs |

## IF YOU ONLY READ THIS PART
A thin card: the page fetches, the lib decides, this file draws. Four states, an orange note, rows that link to Products.

## UPDATE (Week 31 Day 1, Overview in the shared look)
The card now sits in the shared [SectionCard](../shared/SectionCard.md); "This month" is a blue tag; Profit and Margin are shared [StatTile](../shared/StatTile.md)s with orange numbers; the list has the grey title bar (PRODUCT ... PROFIT AND MARGIN, from `EARNERS_COLUMNS` in [overviewView.md](../../lib/overviewView.md)). The words, the rows, the links and the orange note still come from `profitView.js` exactly as before; the `profitCardView` states (unavailable, empty, needsCost, ready) are unchanged. Before: a white shadow card with grey boxes. Tested in `overviewLayout.test.mjs` (test 10) and the old `bestEarnersLayout.test.mjs` (still passes).
When something goes wrong: no grey bar -> you are on a phone (bars hide below the small breakpoint by design).
