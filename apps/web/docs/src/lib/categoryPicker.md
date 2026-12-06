**FILE: apps/web/src/lib/categoryPicker.js** (Week 30 Day 5, Batch C1b)

## RELATED FILES
- [apps/web/src/lib/categoryPicker.js](../../../src/lib/categoryPicker.js) (the code)
- [categoryPicker.test.md](../../tests/categoryPicker.test.md) (tests)
- [CategoryPicker.md](../components/shared/CategoryPicker.md) (the dropdown)

## WHY THIS FILE EXISTS
What the category list shows when you type, and what the closed box says, are plain rules.

## WHY IMPORTANT / DANGER
If the label said All categories while a filter was on, you would think you were seeing everything.

## WHAT IT SOLVES
Type men and see Men's fashion with its count; the closed box then says Men's fashion.

## SYSTEM DESIGN
Pure lib layer used by the CategoryPicker component.

## RULES
All categories first when nothing is typed; typing filters by name, case-insensitive; `''` is All categories, `none` is No category, an unknown slug is shown with spaces.

## LINE BY LINE
`ALL_CATEGORIES` is the frozen first choice `{ slug: '', name: 'All categories', count: null }`.
`categoryOptions(categories, text)` returns All first when text is empty, otherwise only the categories whose name contains the text.
`categoryLabel(categories, slug)` returns the name for the closed button, with the special cases above.

## HOW TO USE
`categoryLabel(categories, 'none')` gives `No category`.

## REUSE IN FUTURE PROJECTS
Any type-to-filter list of `{ slug, name, count }`.

## WHEN SOMETHING GOES WRONG
Wrong label for an old link: the slug no longer exists, so the label shows the slug; this is intended.

## IF YOU ONLY READ THIS PART
Two functions, four tests.
