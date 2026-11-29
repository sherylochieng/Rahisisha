# StockPanel.js: the Update stock panel

**FILE:** `apps/web/src/components/owner/StockPanel.js`   **Added in:** Week 30 Day 3, Products page, step 2a
**RELATED FILES:** [StockPanel.md](StockPanel.md) (its guide) · [useQuickStock.js](../../../../src/hooks/useQuickStock.js) (the state it draws) · [quickStock.js](../../../../src/lib/quickStock.js) (choiceStatus and rules) · [sizesTable.js](../../../../src/lib/sizesTable.js) (MAX_STOCK) · [buttonStyles.js](../../../../src/components/owner/buttonStyles.js) (button look) · [ProductRow.js](../../../../src/components/owner/ProductRow.js) (opens it)

## 1. WHY THIS FILE EXISTS
The panel that opens under a product when you press Update stock (or Count stock): a − / number / + box for each choice, then Save stock and Cancel.

## 2. WHY IMPORTANT
Restocking is the most common change an owner makes. This lets you do it in seconds without opening the whole Edit form.

## 3. DANGER
1. It must show the server's refusal (someone changed the product) and box errors; never close silently.
2. It must not offer to create new sizes or prices (that is Edit): only stock numbers change.

## 4. WHAT IT SOLVES
Real life: you sold 3 blouses, press Update stock, tap − three times next to "M, Red", press Save stock.

## 5. SYSTEM DESIGN
Layer: component (drawing only). Flow: ProductRow -> useQuickStock -> StockPanel. In: product, quick (the hook's object), counted. Out: a panel.
Must never: call the API (the hook does). Scale: at most 30 boxes.

## 6. SYSTEM DESIGN PRINCIPLE
Separation of concerns: rules in lib/quickStock.js, state in the hook, drawing here.

## 7. RULES
1. Digits only (the hook cleans them). 2. − and + stop at 0 and 100000. 3. Save is off until something changed.

## 8. WHY IT IS USED
Inside ProductRow when quick.open is true.

## 9. PRACTICAL EXAMPLE
{quick.open && <StockPanel product={product} quick={quick} counted={counted} />}

## 10. DECISIONS
- Failed load shows a sentence and Cancel; reopening tries again (no hidden retry loop).
- A choice with sold-out or low numbers shows a soft word under its box.

## 11. WHERE USED
components/owner/ProductRow.js.

## 12. TRADEOFFS
+ Fast. - One extra read each time it opens (so numbers are never old).

## 13. HOW TO USE
  <StockPanel product={{ id, name }} quick={quick} counted />

## 14. REUSE IN FUTURE PROJECTS
(a) A hotel: "rooms left" per room type. (b) A pharmacy: quick restock per medicine. Copy StockPanel with useQuickStock and lib/quickStock.

## 15. WHEN SOMETHING GOES WRONG
- Save stock stays grey: nothing changed (dirty false) or it is saving.
- Red message under a box: that number is not allowed (whole numbers 0 to 100000).
- "Someone changed this product": reopen the panel and repeat.

## 16. LINE BY LINE
```jsx
const { phase, model, values, errors, message, dirty, toggle, setValue, bump, save } = quick;
```
Everything the hook holds. `phase` says loading / ready / saving / failed.
```jsx
{phase === 'loading' && <p>Loading the current numbers...</p>}
{phase === 'failed' && <p role="alert">...</p>}
```
Words for the two waiting states; `role="alert"` makes a screen reader read the failure.
```jsx
{model && model.kind === 'needs-choices' && <p>This product has choices ... Press Edit ...</p>}
```
Choices named but not listed: we cannot invent rows, so we point to Edit.
```jsx
model.items.map((item) => ... bump(item.key, -1) ... <input value={values[item.key] ?? ''} onChange={(e) => setValue(item.key, e.target.value)} /> ... bump(item.key, 1))
```
One card per choice: − lowers by one, the input shows the typed number, + raises by one. `aria-label`s name each box ("Stock for M, Red"). `aria-invalid` marks a wrong box.
```jsx
{errors[item.key] && <span>{errors[item.key]}</span>}
{!errors[item.key] && status && <span>{status.text}</span>}
```
A red sentence if the number is wrong, otherwise a soft word ("Sold out", "Only 2 left") for low numbers.
```jsx
<button onClick={save} disabled={!dirty || saving} className={buttonClass('primary', dirty && !saving)}>
```
Save is only possible after a change and not while saving.

## 17. IF YOU ONLY READ THIS PART
A panel with a − / number / + box per choice, Save stock and Cancel; it draws state from useQuickStock and never calls the API.
