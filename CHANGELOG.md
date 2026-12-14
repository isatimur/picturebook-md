# Changelog

All notable changes to this project are listed here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.0] - 2026-12-14

First release.

### Added

- Agent skill `picturebook-md` for Claude Code, Cursor, Codex and other agents. The skill asks for the story and the pictures, writes a JSON file, validates it, shows theme previews and renders the book.
- Zero-dependency Node CLI (Node 20 or newer) with the commands `validate`, `render`, `preview`, `spine`, `pdf` and `themes`.
- Three outputs per book: a print-ready interior with bleed and trim marks, a cover wrap whose spine width comes from the page count and the paper, and a screen reading view.
- Four page layouts (full bleed, split, text over a picture, vignette) and four trim sizes (8x8, 8.5x8.5, 10x8, A4 landscape).
- Text stays inside the safe zone and out of the gutter, checked by unit tests and by `npm run print-check`.
- Five themes: `meadow`, `storybook`, `crayon`, `bedtime` and `paperboard`.
- Pictures from SVG, PNG, JPEG or WebP files, embedded in the HTML, or flat colour fields.
- Right-to-left books for Arabic, Hebrew, Persian and Urdu. All user text is escaped.
- Six example books with invented stories and plain SVG pictures, including Arabic and Portuguese.
- Website on GitHub Pages, built from real engine output.

[Unreleased]: https://github.com/isatimur/picturebook-md/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/isatimur/picturebook-md/releases/tag/v0.1.0
