**FILE: apps/web/tests/stockMobileLayout.test.mjs**

RELATED FILES: [the test](../../tests/stockMobileLayout.test.mjs) | [StockRow](../src/components/owner/StockRow.md) | [StockToolbar](../src/components/owner/StockToolbar.md) | [CategoryPicker](../src/components/shared/CategoryPicker.md) | [SortSelect](../src/components/shared/SortSelect.md) | [FilterPills](../src/components/shared/FilterPills.md) | [tailwindContent test](./tailwindContent.test.md)

## Why this file exists
The Stock page looked right on a computer and broke on a phone: the name "Dress" printed one letter per line, and the search box hid under the category picker. No test failed because nothing crashed. This test reads the source and checks that the classes that make the phone layout work are still there.

## Why important, and the danger
Shop owners mostly use phones. If someone removes `w-full` while tidying, only a phone shows it. This test turns that silent break into a red test before you push.

## System design
Web tests layer, plain `node --test`, no browser: source file, then `readFileSync`, then a text check. It guards the cause (the classes), not the picture.

## How to use
Run `node --test tests/stockMobileLayout.test.mjs`. It also runs with the rest of `tests/*.test.mjs` and in the pre-push hook.

## Line by line
- `read(path)` loads a file as text, relative to the tests folder.
- Test 1 checks StockRow has `w-full ... sm:w-auto` on the photo and name box (so it gets a whole line on a phone) and `w-full` on the buttons box.
- Test 2 checks StockToolbar wraps the search box in `w-full ... sm:flex-1`.
- Test 3 checks the category picker and the sort box use `flex-1` on a phone and their fixed widths from `sm` up.
- Test 4 checks FilterPills hides the sideways scrollbar.

## How to use this when a test fails
Read the test name as a sentence. Row 1 or 2 red: names or the search box break on phones, fix first. Row 3 red: the two boxes overlap on phones. Row 4 red: only a cosmetic grey bar, fix when you can. Open the named file, read the `(6 Dec, phone fix)` comment above the element, put the class back, then look at the page at 360px width.

## Reuse in future projects
A salon booking app: list the booking card's file and the classes that stack it on a phone, assert they exist. A school fee tracker: same for the fee table row. Copy the file, change the paths and the class strings.

## If you only read this part
Phone layout classes are guarded by text checks; a red test names the file and the class to restore.
