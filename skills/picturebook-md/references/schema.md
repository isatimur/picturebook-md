# Book JSON

One book is one JSON object. The JSON Schema is in [../schema.json](../schema.json).

## Book fields

| Field | Required | Type | Limit | What it holds |
| --- | --- | --- | --- | --- |
| `title` | yes | text | 80 characters | The book title. |
| `author` | yes | text | 60 characters | The author's name. |
| `pages` | yes | list | 1 to 200 pages | The pages, in reading order. See below. |
| `subtitle` | no | text | 90 characters | A short line under the title on the cover. |
| `illustrator` | no | text | 60 characters | Shown with the age band on the back cover. |
| `age` | no | text | | An age band such as `"3-5"` or `"6+"`. |
| `theme` | no | `meadow`, `storybook`, `crayon`, `bedtime` or `paperboard` | | Default `meadow`. See [themes.md](themes.md). |
| `trim` | no | `8x8`, `8.5x8.5`, `10x8` or `a4l` | | Page size. Default `8x8`. See [print.md](print.md). |
| `bleed` | no | number | 0 to 10 mm | Default 3. |
| `paper` | no | `white`, `cream` or `premium` | | Paper stock. It sets the spine width. Default `cream`. |
| `lang` | no | language tag | | Default `en`. `ar`, `he`, `fa` and `ur` set the book right to left. |
| `cover` | no | object | | `image`, `color` and `blurb`. See below. |
| `$schema` | no | URL | | Lets editors check the file. |

Any other field is an error.

## Cover

| Field | Type | What it holds |
| --- | --- | --- |
| `image` | path | The front cover picture. |
| `color` | hex colour | The back cover and spine colour, such as `"#f6e7c8"`. Default: the theme's colour. |
| `blurb` | text, 420 characters | The text on the back cover. A blank line starts a paragraph. |

## Page fields

| Field | Type | What it holds |
| --- | --- | --- |
| `text` | text, 320 characters | The story text. A blank line starts a paragraph; a single line break stays. Over 200 characters `validate` warns. |
| `image` | path | A picture file: `.svg`, `.png`, `.jpg` or `.webp`. The path is relative to the JSON file. |
| `alt` | text, 160 characters | What the picture shows. Give one for every picture. |
| `color` | hex colour | A colour field for the page, such as `"#cfe8d8"`. |
| `layout` | `full`, `split`, `over` or `vignette` | See below. The default is `over` for a picture and text, `vignette` for text alone, `full` for a picture alone. |
| `side` | `left` or `right` | The `split` layout: which half holds the picture. Default `left` (`right` in a right-to-left book). |
| `at` | `top`, `middle` or `bottom` | The `over` layout: where the text card sits. Default `bottom`. |

## Layouts

- `full`: the picture bleeds off every edge. Any text sits in a caption card at the bottom.
- `split`: the picture fills one half and bleeds off three edges. The text sits in the other half.
- `over`: the picture bleeds off every edge. The text sits in a card inside the safe zone.
- `vignette`: a framed picture floats on the page colour, with the text below it.

An empty page (no text, picture or colour) prints blank. The engine adds one blank page at the end when the count is odd.

## Example

```json
{
  "title": "Fenn Finds a Friend",
  "author": "Mira Alder",
  "age": "3-5",
  "theme": "meadow",
  "trim": "8x8",
  "cover": { "image": "art/fox-hill.svg", "blurb": "Fenn is a little fox with a big wish." },
  "pages": [
    { "layout": "over", "image": "art/meadow.svg", "alt": "A sunny meadow", "text": "One sunny morning, a little fox named Fenn went for a walk." },
    { "layout": "vignette", "image": "art/fox-hill.svg", "alt": "Fenn on a hill", "text": "Up the hill she climbed." }
  ]
}
```
