# **apps/web/tests/tailwindContent.test.mjs**: guards that Tailwind scans every folder with class names

*(Week 30 Day 5, shared UI kit v1 fix)*

**RELATED FILES**
- [apps/web/tests/tailwindContent.test.mjs](../../tests/tailwindContent.test.mjs): the tests.
- [apps/web/tailwind.config.js](../../tailwind.config.js): the file it reads (`content` list).
- [apps/web/src/lib/theme.js](../../src/lib/theme.js) and [apps/web/src/lib/stockColumns.js](../../src/lib/stockColumns.js): the files whose classes were not being built on 6 Dec.
- [apps/web/docs/src/lib/theme.md](../src/lib/theme.md): the guide for the recipes.

## WHAT HAPPENED (so you never lose time on it again)
Tailwind does not know your class names in advance. It reads your source files and makes CSS only for the class names it finds. The `content` list in `tailwind.config.js` says which folders to read. It listed `src/app` and `src/components` only. On 6 Dec we put the Stock grid (`sm:grid sm:grid-cols-[...]`) and the theme recipes in `src/lib`. Tailwind never read that folder, so the grid CSS did not exist, and the title bar and every row stacked in one column. The fix is one line: `'./src/lib/**/*.{js,jsx,ts,tsx}'` in `content`. After changing the config, **restart `npm run dev`**.

## HOW TO RUN
`cd apps/web` then `node --test tests/tailwindContent.test.mjs`. Expect **2 passed**.

## THE TESTS (read the name as a sentence)
| # | Test | REAL LIFE: who is hurt if it fails |
|---|---|---|
| 1 | Tailwind scans app, components and lib | The Stock page, and any page using THEME or the grid, shows unstyled, stacked rows |
| 2 | no unscanned folder under src/ holds Tailwind class strings in code | A future folder (for example `src/styles`) breaks the look the same way, and nobody knows why |

## How to use this when a test fails
1. Read the failure message: it names the folder or the files. 2. Add that folder to `content` in `tailwind.config.js` as `'./src/<folder>/**/*.{js,jsx,ts,tsx}'`. 3. Run the test again. 4. Restart `npm run dev`.

| Symptom | Cause | Where to look | Fix |
|---|---|---|---|
| Layout stacked or a colour missing, but the class is in the code | The folder is not in `content` | `tailwind.config.js` | Add the folder, restart the dev server |
| Test 2 names a file | That file holds class names in an unscanned folder | the named file | Add its folder to `content`, or move the classes into `components/` |
| Test passes but the page is still wrong | The dev server cached the old CSS | the terminal running `npm run dev` | Stop it and start it again |

## REUSE IN FUTURE PROJECTS
Any Tailwind project with a theme file outside `components/`: copy this test, list your folders. Example: a school fee tracker with `src/ui/theme.js` adds `ui` to `content`, and the test keeps it honest.

## IF YOU ONLY READ THIS PART
Tailwind only builds classes from folders listed in `content`. `src/lib` is now listed. If a style is missing but the class is in the code, check `content` first, then restart `npm run dev`.
