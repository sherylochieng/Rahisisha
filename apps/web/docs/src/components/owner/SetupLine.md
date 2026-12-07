**FILE: apps/web/src/components/owner/SetupLine.js (Week 31 Day 2, thin reminder line)**

RELATED FILES
- [SetupLine.js](../../../../src/components/owner/SetupLine.js) : the code.
- [setupView.md](../../lib/setupView.md) : `setupLineView`, `hideSetupLine`.
- [layout.md](../../app/%28authed%29/layout.md) : fetches the data and places it.
- [setupLayout.test.md](../../../tests/setupLayout.test.md) : checks it.

## WHY THIS FILE EXISTS
Overview has the full card. Every other page gets a thin line so the reminder stays in view without taking over.

## WHY IMPORTANT / DANGER
It is a client piece only because it needs the current address (`usePathname`) to hide itself on /setup pages. Keep it tiny.

## WHAT IT SOLVES
"Finish setting up your shop (2 of 4) - Set up my shop" above every private page until the setup is complete.

## SYSTEM DESIGN
Layer: component (client). `layout (server) -> setupLineView -> [SetupLine] -> Link`. Principles: data on the server, only "where am I" in the browser; one next-step rule shared with the card.

## RULES
No `line` means nothing drawn. Hidden only on `/setup` and its sub-pages. Overview shows it like every other page. One link, to the Set up my shop page (/setup).

## HOW TO USE
`<SetupLine line={setupLineView(setup)} />`

## REUSE IN FUTURE PROJECTS
Any "finish your profile" banner: copy and change the hiding rule.

## LINE BY LINE
`usePathname()` gives the address. `if (!line || hideSetupLine(pathname)) return null`. Then an orange-tinted row with the text and an underlined Continue link.

## WHEN SOMETHING GOES WRONG
Line on Overview too: `hideSetupLine` does not match the address. Never shows: the layout got no data (a failed request is caught on purpose).

## IF YOU ONLY READ THIS PART
A reminder that hides itself where the full card is.
