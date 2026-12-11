# rahisisha-share.png (the default share picture)

**FILE: apps/web/public/share/rahisisha-share.png**

RELATED FILES

- [src/lib/shareMeta.js](../../../src/lib/shareMeta.js) : points every link-preview card at this picture ([guide](../../src/lib/shareMeta.md)).
- [tests/shareMeta.test.mjs](../../../tests/shareMeta.test.mjs) : checks the file exists and is 1200 by 630 pixels.

## WHY THIS FILE EXISTS

When a link to Rahisisha Biashara is pasted in WhatsApp, Facebook or X, the app shows a card. This is the picture on that card whenever a page has no better one (a product page uses its own photo instead).

## WHAT IT LOOKS LIKE

White background with an orange bar on top, your own Rahisisha Biashara.com logo in the middle (bag, R with the cart, the name and your tagline "Join the market . Grow your business"), and under it two lines: "Business management for Kenyan SMEs." in navy and "Your shop, open 24 hours, even when you’re not." in orange. The logo is your exact artwork with the orange swoosh removed.

## HOW TO REPLACE IT

1. Make your own picture, exactly 1200 x 630 pixels, PNG, under 300 KB (Canva or your design tools).
2. Save it over `apps/web/public/share/rahisisha-share.png` with the same name.
3. Run `npm test`. The test fails if the size is not 1200 x 630.
4. After deploying, paste a link in the Facebook Sharing Debugger and press Scrape Again, because WhatsApp keeps an old copy for a while.

## WHEN SOMETHING GOES WRONG

- Card shows no picture: the file is missing or renamed (the test names it), or the site address is wrong (NEXT_PUBLIC_SITE_URL).
- Picture looks cut off: it is not 1200 x 630; apps crop other shapes.
- Keep the important words in the middle. Some apps trim the edges.

## REUSE IN FUTURE PROJECTS

Any project: one 1200 x 630 picture in public/, one helper that points to it. For a salon app use the salon's photo and name; for a school portal use the crest.
