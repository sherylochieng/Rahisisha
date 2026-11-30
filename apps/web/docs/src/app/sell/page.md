**FILE: apps/web/src/app/sell/page.js**

## RELATED FILES

- [apps/web/src/app/sell/page.js](../../../../src/app/sell/page.js) (the page itself)
- [apps/web/src/components/site/Navbar.js](../../../../src/components/site/Navbar.js) (its section links now start with /sell)
- [apps/web/src/components/site/Footer.js](../../../../src/components/site/Footer.js) (same)
- [apps/web/src/app/(market)/page.js](../../../../src/app/%28market%29/page.js) (the marketplace home that took over the address /)

## WHY THIS FILE EXISTS

This is the owner landing page (features, services, about, Sign up). It used to be `src/app/page.js` at the address `/`. The marketplace home now owns `/`, so the landing page moved here and is reached by Start selling, Become a seller and See all prices.

## WHAT CHANGED WHEN IT MOVED

Only the position and the import paths: `../components/site/...` became `../../components/site/...`, because the file is one folder deeper. A three-line comment at the top says so. The page body is unchanged. It was moved with `git mv`, so its history is kept.

## WHEN SOMETHING GOES WRONG

Symptom: the landing page shows but section links jump to the marketplace. Cause: a link still says `/#features`. Fix: it must say `/sell#features`.

## IF YOU ONLY READ THIS PART

Owners and sellers land on `/sell`. Shoppers land on `/`.
