# ToggleSwitch.js: an on/off switch that only draws

**FILE:** `apps/web/src/components/shared/ToggleSwitch.js`   **Added in:** Week 30 Day 3, Products page, step 2a
**RELATED FILES:** [ToggleSwitch.md](ToggleSwitch.md) (its guide) · [ProductRow.js](../../../../src/components/owner/ProductRow.js) (uses it twice per row) · [useProductSwitch.js](../../../../src/hooks/useProductSwitch.js) (provides on, busy, toggle)

## 1. WHY THIS FILE EXISTS
The Products page has two switches per product. This is the one drawing of a switch. It knows nothing about products.

## 2. WHY IMPORTANT
A switch drawn twice with small differences ends up looking different on each screen. One piece keeps them identical and accessible.

## 3. DANGER
1. It must be role="switch" with aria-checked, otherwise a screen reader announces a plain button and the owner cannot tell on from off.
2. It must be disabled while saving so two taps cannot send two requests.

## 4. WHAT IT SOLVES
Real life: "Visible to buyers" shows an orange switch with the knob on the right; tapping it flips it.

## 5. SYSTEM DESIGN
Layer: shared component (drawing only). Flow: ProductRow -> useProductSwitch -> ToggleSwitch. In: on, busy, onToggle, labelId. Out: a button.
Must never: save anything or decide what on means. Scale: one tiny element per switch.

## 6. SYSTEM DESIGN PRINCIPLE
Separation of concerns (the hook decides, the component draws); accessibility by design.

## 7. RULES
1. Orange when on, grey when off. 2. 40 x 22 px track, 16 px knob. 3. labelId points to the words beside it.

## 8. WHY IT IS USED
ProductRow draws it twice per product. It lives in components/shared so any other screen can use it.

## 9. PRACTICAL EXAMPLE
<ToggleSwitch on={vis.on} busy={vis.busy} onToggle={vis.toggle} labelId="vis-123" />

## 10. DECISIONS
- Colour plus knob position: the state is clear without colour (colour-blind owners).
- A real <button>: works with keyboard (Space or Enter) for free.

## 11. WHERE USED
components/owner/ProductRow.js (two per row).

## 12. TRADEOFFS
+ Tiny and accessible. - No label of its own; the caller supplies words and labelId.

## 13. HOW TO USE
  <span id="x">Accept online bookings</span>
  <ToggleSwitch on={on} busy={busy} onToggle={toggle} labelId="x" />

## 14. REUSE IN FUTURE PROJECTS
(a) A salon app: "Accept online bookings" per service. (b) A school app: "Show to parents" per notice. Copy the file; change the brand colours only.

## 15. WHEN SOMETHING GOES WRONG
- The switch does not move: the parent is not passing a changing `on` (use useProductSwitch).
- Screen reader says only "button": role or aria-checked was removed.
- Switch looks faded and does nothing: `busy` is stuck true because the save never finished.

## 16. LINE BY LINE
```jsx
<button type="button" role="switch" aria-checked={on} aria-labelledby={labelId} disabled={busy} onClick={onToggle} className=...>
```
A real button (keyboard works). `role="switch"` and `aria-checked` say it is an on/off switch and its state. `aria-labelledby` points to the words beside it. `disabled={busy}` stops taps while saving. `onClick` calls the caller's toggle.
```jsx
${on ? 'bg-brand-orange' : 'bg-gray-300'}
```
Orange track when on, grey when off.
```jsx
<span aria-hidden="true" className="absolute top-[3px] h-4 w-4 rounded-full bg-white shadow transition-all ${on ? 'left-[21px]' : 'left-[3px]'}" />
```
The knob: 16 px round, 3 px from the top; `left` 21 px puts it at the right end of a 40 px track, 3 px puts it at the left. `aria-hidden` because the state is already announced by the button.

## 17. IF YOU ONLY READ THIS PART
A drawing of an on/off switch: pass `on`, `busy`, `onToggle` and the id of its words. It never saves anything.
