# loading.js

**FILE: apps/web/src/app/(authed)/setup/buying/loading.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/app/(authed)/setup/buying/loading.js](../../../src/app/%28authed%29/setup/buying/loading.js) : the code itself.
- [apps/web/docs/src/app/setup.buying.loading.md](setup.buying.loading.md) : the guide for this file.
- [apps/web/src/app/(authed)/setup/buying/page.js](../../../src/app/%28authed%29/setup/buying/page.js) : the page it stands in for.

## WHY THIS FILE EXISTS

Next shows it instantly while the server page fetches.

## WHY IMPORTANT

a blank screen on a slow phone feels broken.

## DANGER

keep it light and match the page's two columns so nothing jumps.

## WHAT IT SOLVES

a grey form card and a grey preview card.

## SYSTEM DESIGN

layer = page (loading boundary). SYSTEM DESIGN PRINCIPLE: perceived speed; no logic.

## RULES

role="status" and a hidden sentence for screen readers.

## HOW TO USE

nothing to do; Next uses it for /setup/buying.

## REUSE IN FUTURE PROJECTS

copy beside any two-column page.

## WHEN SOMETHING GOES WRONG

layout jumps on load -> shapes differ from the page.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
export default function BuyingLoading() {
  return (
    <div role="status" aria-busy="true" className="animate-pulse space-y-4 p-4">
      <span className="sr-only">Loading how customers buy...</span>
      <div className="h-8 w-64 rounded bg-gray-200" />
      <div className="grid gap-3 lg:grid-cols-2">
        <div className="h-96 rounded-2xl bg-gray-200" />
        <div className="h-64 rounded-2xl bg-gray-200" />
      </div>
    </div>
  );
}
```

Plain words: this block is explained by the comments written inside it (see the code above).

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

layout jumps on load -> shapes differ from the page.

## If you only read this part

- **Why This File Exists:** Next shows it instantly while the server page fetches.
- **What It Solves:** a grey form card and a grey preview card.
- **How To Use:** nothing to do; Next uses it for /setup/buying.
