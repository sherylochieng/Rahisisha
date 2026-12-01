# **OrderTracker.js**

**FILE:** `apps/web/src/components/shop/OrderTracker.js`

## RELATED FILES

- [src/components/shop/OrderTracker.js](../../../../src/components/shop/OrderTracker.js) : the code itself
- [src/lib/orderSteps.js](../../../../src/lib/orderSteps.js) : the rules it draws
- [src/components/shop/ReceiptProgress.js](../../../../src/components/shop/ReceiptProgress.js) : receipt
- [src/components/market/MyOrdersView.js](../../../../src/components/market/MyOrdersView.js) : orders page
- [src/components/owner/OrderActions.js](../../../../src/components/owner/OrderActions.js) : owner screen

## IF YOU ONLY READ THIS PART

Three small drawings of the same four steps: the big tracker, the mini bar and the pill. No fetching, no state.

## THE HEADER, EXPLAINED

Everything below is the header comment of the file, in the same words, so this guide can be used alone.

FILE: apps/web/src/components/shop/OrderTracker.js   (Delivery tracker: the four-step picture)


### RELATED FILES

  apps/web/docs/src/components/shop/OrderTracker.md  (its guide, line by line)
  apps/web/src/lib/orderSteps.js  (STEPS, stepIndex, stepWords, progressSegments: every rule; this file only draws)
  apps/web/src/components/shop/ReceiptProgress.js  (uses OrderTracker on the receipt)
  apps/web/src/components/market/MyOrdersView.js  (uses MiniProgress and StatusPill on each order)
  apps/web/src/components/owner/OrderActions.js  (uses OrderTracker on the owner order screen)
  apps/web/tests/orderSteps.test.mjs  (tests the rules this file draws)


### WHY THIS FILE EXISTS

  Three screens show "where is this order?". The drawing lives here once: a big tracker (four dots joined by a line),
  a mini progress bar (four small bars) and a small coloured pill with the step name.


### WHY IMPORTANT

  If each screen drew its own, the colours and words would drift apart and shoppers would doubt the status.


### DANGER

  1. No state and no fetching here: it only draws what it is given. A wrong status in means a wrong picture out.
  2. Colour must never be the only signal: every step also has its word, and the current step is marked for screen readers.


### WHAT IT SOLVES

  Wanjiru glances at her phone: "Step 3 of 4: Sent". Green dots up to Sent, a grey dot for Delivered.


### SYSTEM DESIGN

  Architecture: presentational components (pure drawing) over the functional core orderSteps.js. Layer: component.
  Flow: status text -> orderSteps rules -> OrderTracker / MiniProgress / StatusPill -> HTML.
  In: status text. Out: markup. Must never: fetch, store, or decide the status.
  Scaling: tiny markup, one per order row; 100 rows cost nothing noticeable.


### SYSTEM DESIGN PRINCIPLE

  Separation of concerns (rules in a lib, drawing here), DRY (one drawing for three screens), accessibility first.


### RULES

  1. Reached steps are green, the current step has a ring, future steps are grey.
  2. The caption always reads "Step n of 4: Word".
  3. Unknown status draws as step 1 (Paid).


### DECISIONS

  Three small exports in one file because they are one job (draw the steps) and share the colours.


### WHERE USED

  See RELATED FILES.


### TRADEOFFS

  Gain: one look everywhere. Cost: a change of colour affects every screen (that is the point).


### HOW TO USE

  <OrderTracker status="packed" />        // big tracker with caption
  <MiniProgress status="sent" />          // four little bars
  <StatusPill status="delivered" />       // "Delivered" pill


### REUSE IN FUTURE PROJECTS

  1. Salon app: swap STEPS in orderSteps.js to booked / confirmed / arrived / done; this file needs no change.
  2. Farm marketplace: same, with its own step words.
  Checklist: copy this file + orderSteps.js + orderSteps.test.mjs; keep the Tailwind green/grey classes or change them here only.


### WHEN SOMETHING GOES WRONG

  - Symptom: tracker stuck on step 1. Cause: status prop missing or not one of the four words. Fix: log the prop.
  - Symptom: no colour. Cause: Tailwind class names changed. Fix: check the classes below.


### EXPLAINED PIECE BY PIECE

  OrderTracker: a list of four items; each has a dot and a word; the line joins the dots.
  MiniProgress: four bars, filled up to the current step.
  StatusPill: a rounded label with the step word, coloured by step.

## LINE BY LINE

Each block is a piece of the file, followed by what it does, why it is there and a real-life picture.

```js
import { STEPS, progressSegments, stepIndex, stepLabel, stepWords } from '../../lib/orderSteps';
```

In plain words: Part of the piece above: it continues the same job, line by line as written.

```js
export function OrderTracker({ status }) {
  const at = stepIndex(status);
  return (
    <div>
      {/* The four steps, in order. aria-label lets a screen reader say the caption. */}
      <ol className="flex items-start justify-between" aria-label={stepWords(status)}>
        {STEPS.map((step, i) => {
          const reached = i <= at;
          const current = i === at;
          return (
            <li key={step.status} className="relative flex flex-1 flex-col items-center text-center" aria-current={current ? 'step' : undefined}>
              {/* The line to the NEXT dot (not drawn after the last one). Green when that next step is reached. */}
              {i < STEPS.length - 1 && (
                <span
                  aria-hidden="true"
                  className={`absolute left-1/2 top-3 h-0.5 w-full ${i < at ? 'bg-green-600' : 'bg-gray-200'}`}
                />
              )}
              {/* The dot: green tick when reached, grey when not, a ring around the current one. */}
              <span
                aria-hidden="true"
                className={`relative z-10 flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                  reached ? 'bg-green-600 text-white' : 'bg-gray-200 text-gray-500'
                } ${current ? 'ring-4 ring-green-100' : ''}`}
              >
                {reached ? '✓' : i + 1}
              </span>
              <span className={`mt-2 text-xs ${current ? 'font-bold text-brand-navy' : 'text-gray-500'}`}>{step.label}</span>
            </li>
          );
        })}
      </ol>
      {/* The caption in words. */}
      <p className="mt-3 text-center text-sm font-semibold text-brand-navy">{stepWords(status)}</p>
    </div>
  );
}
```

In plain words: OrderTracker({ status }): the big tracker. Real life: the top of the receipt.

```js
export function MiniProgress({ status }) {
  return (
    <div className="flex gap-1" role="img" aria-label={stepWords(status)}>
      {progressSegments(status).map((on, i) => (
        <span key={STEPS[i].status} className={`h-1.5 flex-1 rounded-full ${on ? 'bg-green-600' : 'bg-gray-200'}`} />
      ))}
    </div>
  );
}
```

In plain words: MiniProgress({ status }): four small bars for the orders list. Real life: under each order card.

```js
const PILL = {
  paid: 'bg-orange-100 text-orange-800',
  packed: 'bg-blue-100 text-blue-800',
  sent: 'bg-blue-100 text-blue-800',
  delivered: 'bg-green-100 text-green-800',
};
```

In plain words: PILL: colours per step. Paid is orange (brand), packed and sent are blue, delivered is green.

```js
export function StatusPill({ status }) {
  const word = stepLabel(status);
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${PILL[STEPS[stepIndex(status)].status]}`}>
      {word}
    </span>
  );
}
```

In plain words: StatusPill({ status }): the small label with the step word.

## WHEN SOMETHING GOES WRONG

- Symptom: stuck on step 1. Cause: status prop missing or unknown. Fix: log the prop.
- Symptom: no colour. Cause: Tailwind class names changed. Fix: check the classes in the file.
