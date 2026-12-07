**FILE: apps/web/src/app/%28authed%29/setup/loading.js (Week 31 Day 2, grey boxes for /setup)**

RELATED FILES
- [loading.js](../../../src/app/%28authed%29/setup/loading.js) : the code.
- [setup.page.md](setup.page.md) : the page it stands in for.

## WHY THIS FILE EXISTS
Next shows it at once while the server page fetches, so the screen never looks frozen.

## WHY IMPORTANT / DANGER
A blank screen on a slow phone feels broken. Keep it light (no data) and match the page's shapes.

## WHAT IT SOLVES
A grey title, a grey card and a grey link card.

## SYSTEM DESIGN
Layer: page (loading boundary). Principle: perceived speed; no logic.

## RULES
`role="status"` and a hidden sentence for screen readers.

## HOW TO USE
Nothing to do; Next uses it for `/setup`.

## REUSE IN FUTURE PROJECTS
Copy beside any page and match its shapes.

## LINE BY LINE
A pulsing wrapper with a screen-reader sentence, a title bar, a tall card and a shorter card.

## WHEN SOMETHING GOES WRONG
The page jumps when it loads: the grey shapes differ from the real sizes.

## IF YOU ONLY READ THIS PART
Grey placeholders, nothing else.
