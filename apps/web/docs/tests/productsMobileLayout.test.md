**FILE: apps/web/tests/productsMobileLayout.test.mjs**

*(Week 30 Day 7, Products page on the shared UI kit)*

**RELATED FILES**
- [the test](../../tests/productsMobileLayout.test.mjs)
- [ProductRow](../src/components/owner/ProductRow.md) | [ProductsToolbar](../src/components/owner/ProductsToolbar.md) | [products page](../src/app/products.page.md)
- [stockMobileLayout test](./stockMobileLayout.test.md): the Stock page twin

## WHY THIS FILE EXISTS
The Products row and toolbar only break on a phone (the same trap that hit the Stock page), so nothing else fails. This test reads the source and checks the classes that make the phone layout work.

## WHY IMPORTANT / DANGER
Shop owners mostly use phones. If `w-full` is removed while tidying, only a phone shows the damage.

## SYSTEM DESIGN
Web test layer, plain `node --test`, no browser: source file, `readFileSync`, text check. It guards the cause (the classes), not the picture.

## HOW TO USE
`node --test tests/productsMobileLayout.test.mjs`

## LINE BY LINE
- `read(path)`: loads a file as text.
- Test 1: ProductRow keeps `w-full ... sm:w-auto` on the name cell, `w-full ... sm:justify-end` on the buttons, and still uses PRODUCTS_GRID.
- Test 2: the toolbar wraps the search box in `w-full ... sm:flex-1`.
- Test 3: the page draws the shared ColumnHeaderBar with the shared grid.

## How to use this when a test fails
Read the test name as a sentence. Test 1 red: names squeeze and buttons squash on phones, fix first. Test 2 red: the search box hides on phones. Test 3 red: titles may drift from their columns. Open the named file, read the comment above the element, put the class back, look at the page at 360px width.

## REUSE IN FUTURE PROJECTS
A salon booking app or a school fee tracker: list the files and the class names that stack the row on a phone, assert they exist. Copy the file and change the paths.

## IF YOU ONLY READ THIS PART
Phone layout classes of the Products page are guarded by text checks; a red test names the class to restore.
