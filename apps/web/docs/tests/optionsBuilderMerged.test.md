**FILE: apps/web/tests/optionsBuilderMerged.test.mjs**

RELATED FILES: [optionsBuilderMerged.test.mjs](../../tests/optionsBuilderMerged.test.mjs), code [optionsBuilder.js](../../src/lib/optionsBuilder.js), guide [optionsBuilder.md](../src/lib/optionsBuilder.md), screen [SizesTable.md](../src/components/owner/SizesTable.md)

## WHAT THE TESTS DO
Six tests for the one first question ("What do buyers choose from? Tap all that fit."). Run: `node --test tests/optionsBuilderMerged.test.mjs`.

## HOW TO USE THIS WHEN A TEST FAILS
| Test read as a sentence | Who is hurt | Urgency | Fix first |
|---|---|---|---|
| merged cards: four kinds and one exclusive card | owners see wrong boxes | medium | `MERGED_CARDS`, `ONE_KIND_CARD` |
| tapping Colour from none switches choices on with colour only | owner selling same-size items in many colours cannot do it | high | `tapKindCard` first branch |
| tapping a second kind adds it | owner cannot pick Size and Colour | high | `toggleKind` |
| tapping the last kind off switches choices off | stock stays in a broken state | high | `switchOptions(sizes,false)` |
| old table products return null | old products could lose their rows | high | `builderFromSizes` returning null |
| normalizeValue lowercases the rest | colours look uneven ("BLUE") | low | `normalizeValue` |

## WHEN SOMETHING GOES WRONG
Fixture error "reading trim": the sizes object is missing `option1Name`. Build it from `emptySizes()`.

## IF YOU ONLY READ THIS PART
Tap a kind: on. Tap again: off. Last one off: back to "Only one kind". Old tables: do nothing (null).
