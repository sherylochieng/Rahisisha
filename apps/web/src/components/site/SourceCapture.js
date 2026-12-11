// =============================================================================
// FILE: apps/web/src/components/site/SourceCapture.js   (Week 31 Day 5, remembers where a visitor came from)
// =============================================================================
//
// RELATED FILES
//
//   apps/web/docs/src/components/site/SourceCapture.md  .. the guide for this file
//   apps/web/src/lib/signupSource.js  .. all the rules it uses
//   apps/web/src/app/sell/page.js  .. the page that contains it
//   apps/web/src/app/signup/SignupForm.js  .. reads what this remembers
//   apps/web/tests/signupSourceWiring.test.mjs  .. checks it is placed and thin
//
// -----------------------------------------------------------------------------
//
// WHY THIS FILE EXISTS
//
//   Next.js renders /sell once as a static page, so the server never sees ?ref=poster. This tiny client component reads the address in the browser and remembers the word.
//   Real life: a poster scan opens /sell?ref=poster; this component writes 'poster' in the browser notebook.
//
// -----------------------------------------------------------------------------
//
// WHY IMPORTANT
//
//   Without it the word dies on the first page and signups from posters can never be counted.
//
// -----------------------------------------------------------------------------
//
// DANGER
//
//   If it is removed from /sell, posters stop being counted and nothing else looks broken. If it reads the address on the server, the static page becomes slow and the word is empty.
//
// -----------------------------------------------------------------------------
//
// WHAT IT SOLVES
//
//   Real life: the page stays as fast as before for every visitor, and only people who came with a word are remembered.
//
// -----------------------------------------------------------------------------
//
// SYSTEM DESIGN
//
//   Layer: component (client).
//
//   Flow: /sell?ref=poster -> [SourceCapture] -> lib/signupSource -> browser notebook.
//
//   Layer: component (client, draws nothing).
//   It must never draw anything, call the API or block the page.
//   It must never fetch private data or change anything.
//
// -----------------------------------------------------------------------------
//
// SYSTEM DESIGN PRINCIPLE
//
//   Single source of truth, separation of concerns, DRY (one place for each job).
//
// -----------------------------------------------------------------------------
//
// RULES
//
//   1. It draws nothing (returns null).
//
//   2. It runs only in the browser, once.
//
//   3. All rules live in lib/signupSource.js, none here.
//
// -----------------------------------------------------------------------------
//
// WHY IT IS USED
//
//   Used by app/sell/page.js.
//
// -----------------------------------------------------------------------------
//
// PRACTICAL EXAMPLE
//
//   <SourceCapture />  // once, inside the seller page
//
// -----------------------------------------------------------------------------
//
// DECISIONS
//
//   A component versus a hook: only this one component needs it, so a hook would be an empty wrapper (your rule: create a hook only when two or more components share behaviour). A client component versus making /sell dynamic: the static page stays fast.
//
// -----------------------------------------------------------------------------
//
// WHERE USED
//
//   app/sell/page.js.
//
// -----------------------------------------------------------------------------
//
// TRADEOFFS
//
//   Gain: no cost to the page speed. Cost: the word is only remembered when scripts run. Change when: a second page needs the same, then create a useRememberSource hook.
//
// -----------------------------------------------------------------------------
//
// HOW TO USE
//
//   1. import SourceCapture from '../../components/site/SourceCapture';
//   2. Put <SourceCapture /> anywhere inside the page.
//
// -----------------------------------------------------------------------------
//
// REUSE IN FUTURE PROJECTS
//
//   1. Salon booking app: put it on the landing page to remember ?ref=instagram.
//
//   2. School fee tracker: put it on the parent invitation page.
//
//   Copy checklist: copy this file and lib/signupSource.js, first test: node --test tests/signupSourceWiring.test.mjs. Rahisisha-specific: the wording and brand colours. General: the structure.
//
// -----------------------------------------------------------------------------
//
// WHEN SOMETHING GOES WRONG
//
//   Symptom: the word is not remembered. Cause: the component is not on the page, or the address has no ?ref=. Fix: check the page and the link.
//
// -----------------------------------------------------------------------------
//
// EXPLAINED PIECE BY PIECE
//
//   One effect that reads the address and remembers the word. It returns null.
//
// =============================================================================
'use client';

import { useEffect } from 'react';

import { browserStorage, rememberSource, sourceFromSearch } from '../../lib/signupSource';

// SourceCapture = draws nothing. When the page opens with ?ref=poster in the address, it remembers the word so the signup page can send it.
// It is a separate small component so the seller page itself stays a fast, static server page.
// Real life: put <SourceCapture /> once inside /sell; a visitor who came from a poster QR is then remembered.
export default function SourceCapture() {
  // useEffect runs once in the browser after the page shows, so the server never needs the address query.
  useEffect(() => {
    rememberSource(browserStorage(), sourceFromSearch(window.location.search));
  }, []);

  return null;
}
