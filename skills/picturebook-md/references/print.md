# Print facts

All numbers are millimetres. Printers differ: check them against your printer's own template before you order.

## Trim sizes

| `trim` | Page | Good for |
| --- | --- | --- |
| `8x8` | 203.2 x 203.2 (8 x 8 in) | The default square book. |
| `8.5x8.5` | 215.9 x 215.9 | A roomier square book. |
| `10x8` | 254 x 203.2 | A landscape book with wide pictures. |
| `a4l` | 297 x 210 | A4 landscape, the European large format. |

## Bleed and marks

- Pictures that reach the edge extend into the bleed, 3 mm by default (`bleed`, 0 to 10).
- The interior sheet is trim plus bleed plus a 7 mm slug that holds the trim marks. `--no-marks` removes the slug, so the sheet is exactly trim plus bleed.
- The cover wrap has trim marks, and fold marks at both edges of the spine.

## Safe zone and gutter

- Text keeps 10 mm from the top, the bottom and the outer edge.
- Text keeps 16 mm from the binding edge (the gutter). Odd pages bind on the left, even pages on the right. A right-to-left book flips this.
- On the cover, text keeps 10 mm from the outer edges and 8 mm from the spine folds. The bottom right of the back cover stays clear for the printer's barcode (52 x 34 mm).
- A test checks these limits for every trim size and layout, and `npm run print-check` measures them in the printed pages.

## Spine width

```text
spine = page count (rounded up to even) x paper thickness per page
```

| `paper` | Thickness per page |
| --- | --- |
| `white` | 0.0572 mm (0.002252 in) |
| `cream` | 0.0635 mm (0.0025 in) |
| `premium` | 0.0596 mm (0.002347 in) |

Example: 32 pages on cream paper give 2.03 mm. The wrap is `2 x trim width + spine + 2 x bleed` wide and `trim height + 2 x bleed` tall.

`node "ENGINE" spine --pages 32 --paper cream --trim 8x8` prints the spine and the wrap size.

Spines under 6 mm carry no text. At cream paper that means books under about 95 pages.

## Page count

Print-on-demand services want an even count, usually at least 24 pages. `validate` warns below 24 and for an odd count. The engine pads an odd count with one blank page.
