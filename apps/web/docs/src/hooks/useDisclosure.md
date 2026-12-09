# useDisclosure.js

**FILE: apps/web/src/hooks/useDisclosure.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/hooks/useDisclosure.js](../../../src/hooks/useDisclosure.js) : the code itself.
- [apps/web/docs/src/hooks/useDisclosure.md](useDisclosure.md) : the guide for this file.
- [apps/web/tests/setupLayout.test.mjs](../../../tests/setupLayout.test.mjs) : checks that BuyingForm uses this hook for the Automatic M-Pesa panel.
- [apps/web/src/components/owner/BuyingForm.js](../../../src/components/owner/BuyingForm.js) : first user (opens and closes the Automatic M-Pesa panel).
- [apps/web/src/components/owner/AutoMpesaPanel.js](../../../src/components/owner/AutoMpesaPanel.js) : the panel that is shown or hidden.

## WHY THIS FILE EXISTS

"a panel that is open or closed" is needed again and again (help panels, filters, "more details"). One hook, written once.

## WHY IMPORTANT

without it each component repeats useState plus three small functions, and they drift (one forgets to close on Escape, one never resets).

## DANGER

none for data (it holds one true/false in the browser only). If the hook is skipped, the only cost is repeated code.

## WHAT IT SOLVES

the owner taps "Automatic M-Pesa (premium)" and the help panel opens; taps "Use a till for now" and it closes.

## SYSTEM DESIGN PRINCIPLE

separation of concerns (the hook only remembers open or closed), DRY.

## SYSTEM DESIGN

layer = hook (browser state). Flow: component -> [useDisclosure] -> { open, show, hide, toggle }. In: the starting state. Out: the state and three
     functions. Must never: fetch, save, or know what it is opening. One boolean per panel, so 10,000 shops make no difference.

## RULES

1) 'use client' (it uses state). 2) the three functions keep the same identity between renders, so they are safe in effects and memoised children.

## PRACTICAL EXAMPLE

const panel = useDisclosure(); <button onClick={panel.toggle}>Help</button>{panel.open && <HelpPanel onClose={panel.hide} />}

## HOW TO USE

1) import { useDisclosure } from '../../hooks/useDisclosure'; 2) const d = useDisclosure(false); 3) read d.open; call d.show(), d.hide() or d.toggle().

## REUSE IN FUTURE PROJECTS

1) Salon app: a "How deposits work" panel on the booking form. 2) School fee app: a "What is a fee item?" help box.
     Copy the file as it is; nothing in it is specific to Rahisisha. First test: render the component, click, check the panel appears.

## WHEN SOMETHING GOES WRONG

panel will not close -> the close button calls the wrong function (use hide, not show). Panel flashes open on every page load -> the starting value is true.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import { useState, useCallback } from 'react';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export function useDisclosure(initial = false) {
  const [open, setOpen] = useState(Boolean(initial));
  const show = useCallback(() => setOpen(true), []);
  const hide = useCallback(() => setOpen(false), []);
  const toggle = useCallback(() => setOpen((o) => !o), []);
  return { open, show, hide, toggle };
}
```

useDisclosure(initial) -> { open, show, hide, toggle }. Real life: one light switch. show turns it on, hide turns it off, toggle flips it. useCallback keeps the three functions the same between renders.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

panel will not close -> the close button calls the wrong function (use hide, not show). Panel flashes open on every page load -> the starting value is true.

## If you only read this part

- **Why This File Exists:** "a panel that is open or closed" is needed again and again (help panels, filters, "more details"). One hook, written once.
- **What It Solves:** the owner taps "Automatic M-Pesa (premium)" and the help panel opens; taps "Use a till for now" and it closes.
- **How To Use:** 1) import { useDisclosure } from '../../hooks/useDisclosure'; 2) const d = useDisclosure(false); 3) read d.open; call d.show(), d.hide() or d.toggle().

## Week 31 Day 4 update

Header completion (Week 31 Day 4): this file's header was topped up with the missing sections (WHY IT IS USED, PRACTICAL EXAMPLE, DECISIONS, WHERE USED, TRADEOFFS, EXPLAINED PIECE BY PIECE); nothing was removed.
