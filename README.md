# picturebook-md

[![CI](https://github.com/isatimur/picturebook-md/actions/workflows/ci.yml/badge.svg)](https://github.com/isatimur/picturebook-md/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Release](https://img.shields.io/github/v/release/isatimur/picturebook-md)](https://github.com/isatimur/picturebook-md/releases)
[![Website](https://img.shields.io/badge/site-isatimur.github.io-ef8a2b)](https://isatimur.github.io/picturebook-md/)

Give your agent a short story and pictures, get a print-ready picture book.

![An open spread of the example book in the meadow theme: Fenn the fox beside a caption card, and a framed picture of Fenn on a hill](site/shots/spread-meadow.jpg)

picturebook-md is an agent skill for Claude Code, Cursor, Codex and other coding agents, with a zero-dependency Node CLI. Website: https://isatimur.github.io/picturebook-md/

## What it does

- Turns a story into a small JSON file, and the JSON into three HTML files: an interior with bleed and trim marks, a cover wrap, and a reading view for the screen.
- Lays out each page in one of four ways: full bleed, picture beside text, text over a picture, or a vignette.
- Keeps text inside the safe zone and out of the gutter. Tests check every layout and trim size.
- Works out the spine width from the page count and the paper stock.
- Ships five themes, each with its own lettering and cover. Trims: 8x8, 8.5x8.5, 10x8 and A4 landscape.
- Escapes all user text, and turns Arabic, Hebrew, Persian and Urdu books right to left.
- Runs on Node 20 or newer with no dependencies. Playwright is optional, for PDF export.

## Install

Claude Code:

```text
/plugin marketplace add isatimur/picturebook-md
/plugin install picturebook-md@picturebook-md
```

Cursor, Codex and other agents ([skills.sh](https://skills.sh)):

```bash
npx skills add isatimur/picturebook-md
```

Command line (Node 20 or newer):

```bash
npx github:isatimur/picturebook-md render story.json --out-dir book
```

## Ask your agent

> Make a bedtime book about a small boat that sails to meet the moon. Eight inches square, cream paper.

The skill will:

1. Ask for the words, the title, the author and the pictures it does not have yet.
2. Write a `book.json` next to your pictures.
3. Validate it and fix every problem it finds.
4. Show your story in three themes, so you can pick one.
5. Render the interior, the cover wrap and the reading view, and report the trim, the paper and the spine width.

The skill never invents your story, your author name or your pictures.

## Themes

| | | |
| --- | --- | --- |
| ![Meadow cover](site/shots/cover-meadow.jpg) **meadow**: sunny and soft | ![Storybook cover](site/shots/cover-storybook.jpg) **storybook**: parchment and gold | ![Crayon cover](site/shots/cover-crayon.jpg) **crayon**: loud and hand-made |
| ![Bedtime cover](site/shots/cover-bedtime.jpg) **bedtime**: indigo night | ![Paperboard cover](site/shots/cover-paperboard.jpg) **paperboard**: mid-century flat colour | |

More in [skills/picturebook-md/references/themes.md](skills/picturebook-md/references/themes.md).

## Use the CLI

From a clone, run `node cli/picturebook-md.mjs <command>`.

```text
picturebook-md validate <book.json>
picturebook-md render   <book.json> [--part interior|cover|reading|all] [--theme <id>] [--trim <id>]
                        [--paper white|cream|premium] [--bleed <mm>] [--no-marks] [--out-dir <folder>]
picturebook-md preview  <book.json> [--themes a,b,c] [--out previews.html]
picturebook-md spine    --pages <n> [--paper <stock>] [--trim <id>]
picturebook-md pdf      <file.html> [--out file.pdf]    # only when Playwright is installed
picturebook-md themes
```

The input format is in [skills/picturebook-md/references/schema.md](skills/picturebook-md/references/schema.md) and [schema/picturebook-md.schema.json](schema/picturebook-md.schema.json). Print facts (trim sizes, bleed, safe zone, spine formula) are in [skills/picturebook-md/references/print.md](skills/picturebook-md/references/print.md). The examples in [examples/](examples/) are short original stories, with pictures drawn as plain SVG.

## Develop

Run `npm install` once. It fetches [skill-kit](https://github.com/isatimur/skill-kit), which runs the checks below.

```bash
npm test             # engine, geometry, XSS, CLI and repo tests (node --test)
npm run check        # manifests, versions, layout, site links, npm pack contents
npm run print-check  # every example x theme x part prints to the right page count, text in the safe zone (needs Playwright)
npm run site         # rebuild site/examples, site/shots and the sitemap (needs Playwright)
npm run og           # rebuild og.png, the favicons and the plugin icon (needs Playwright)
npm run shots        # screenshot the site at 1440, 768 and 390 px (needs Playwright)
```

Set `PLAYWRIGHT_PATH` if Playwright is installed where Node cannot find it. See [CONTRIBUTING.md](CONTRIBUTING.md).

## More agent skills

[presentation-md](https://github.com/isatimur/presentation-md) (slide decks), [menu-md](https://github.com/isatimur/menu-md) (menus), [invoice-md](https://github.com/isatimur/invoice-md) (invoices) and [certificate-md](https://github.com/isatimur/certificate-md) (certificates).

## License

MIT. See [LICENSE](LICENSE). Report security problems in private, as [SECURITY.md](SECURITY.md) explains.
