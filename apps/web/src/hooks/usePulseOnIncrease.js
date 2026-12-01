'use client';
// =============================================================================
// FILE: apps/web/src/hooks/usePulseOnIncrease.js   (Batch 1, single-shop flow)
// =============================================================================
// RELATED FILES
//   - apps/web/docs/src/hooks/usePulseOnIncrease.md      its guide
//   - apps/web/src/lib/basketPanel.js                     shouldPulse: the pure rule used here
//   - apps/web/src/components/shop/BasketBar.js           the bar that flashes
//   - apps/web/tests/basketFold.test.mjs                  tests shouldPulse
//
// WHY THIS FILE EXISTS: tells a component "the number just went up, flash for a moment".
// WHY IMPORTANT: the shopper must SEE that tapping Add worked, even when the item is off screen.
// DANGER: without the "known earlier number" rule the bar would flash every time the page loads.
// WHAT IT SOLVES: Real life: a till light that blinks once when you scan an item.
// SYSTEM DESIGN: hook layer. Shopper taps Add -> CartProvider count changes -> this hook -> BasketBar.
//   Decision in lib (shouldPulse), timing here. Never touches storage or the network.
// SYSTEM DESIGN PRINCIPLE: functional core (lib), imperative shell (hook); one job per hook.
// RULES: first value is only remembered, never pulses; the timer is cleared on unmount.
// HOW TO USE: const pulse = usePulseOnIncrease(count, ready); className={pulse ? 'animate-pulse' : ''}
// REUSE IN FUTURE PROJECTS: a salon app can flash the "Bookings (3)" tab when a booking arrives;
//   a school fee tracker can flash the receipts total. Copy the hook + shouldPulse, rename the value.
// WHEN SOMETHING GOES WRONG: flashes on load -> `ready` is passed true too early; never flashes ->
//   value is not a number or the component remounts on each change.
// =============================================================================
import { useEffect, useRef, useState } from 'react';

import { shouldPulse } from '../lib/basketPanel';

// How long the flash lasts, in milliseconds. Long enough to notice, short enough not to nag.
const PULSE_MS = 900;

export function usePulseOnIncrease(value, ready = true) {
  // Is the flash on right now?
  const [pulsing, setPulsing] = useState(false);
  // The number we saw last time. null = we have not seen a real number yet.
  const previous = useRef(null);

  useEffect(() => {
    // Still loading the saved basket: do not remember or flash anything yet.
    if (!ready) return undefined;
    // Compare with the number before. First time this is null, so no flash.
    const flash = shouldPulse(previous.current, value);
    previous.current = value;
    if (!flash) return undefined;
    setPulsing(true);
    // Switch it off again; the cleanup stops a late timer after leaving the page.
    const timer = setTimeout(() => setPulsing(false), PULSE_MS);
    return () => clearTimeout(timer);
  }, [value, ready]);

  return pulsing;
}
