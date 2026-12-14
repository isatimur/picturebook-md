#!/usr/bin/env node
// picturebook-md engine. Zero runtime dependencies. Node 20 or newer.
// The engine lives inside the skill folder, so a skill installed on its own
// (skills.sh or the plugin) carries the whole CLI.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validate } from './lib/validate.mjs';
import { renderInterior, renderCover, renderReading, renderPreview, PARTS } from './lib/render.mjs';
import { TRIMS, TRIM_IDS, STOCKS, STOCK_IDS, DEFAULT_TRIM, DEFAULT_STOCK } from './lib/papers.mjs';
import { spineWidth, evenPages, SPINE_TEXT_MIN } from './lib/geometry.mjs';
import { THEMES, THEME_IDS, DEFAULT_THEME } from './themes/index.mjs';

export const VERSION = '0.1.0';

const HELP = `picturebook-md ${VERSION}: a short story and pictures to a print-ready picture book

Usage:
  picturebook-md validate <book.json>
  picturebook-md render   <book.json> [--part interior|cover|reading|all] [--theme <id>]
                          [--trim <id>] [--paper <stock>] [--bleed <mm>] [--no-marks]
                          [--out-dir <folder>] [--out <file>]
  picturebook-md preview  <book.json> [--themes a,b,c] [--out previews.html]
  picturebook-md spine    --pages <n> [--paper <stock>] [--trim <id>] [--bleed <mm>]
  picturebook-md pdf      <file.html> [--out file.pdf]      (needs Playwright)
  picturebook-md themes
  picturebook-md help | --version

Parts:  interior (pages with bleed and trim marks), cover (wrap with spine), reading (screen view)
Themes: ${THEME_IDS.join(', ')} (default ${DEFAULT_THEME})
Trim:   ${TRIM_IDS.join(', ')} (default ${DEFAULT_TRIM})
Paper:  ${STOCK_IDS.join(', ')} (default ${DEFAULT_STOCK})
Options:
  --no-webfonts   Do not link Google Fonts; use local fonts only.
  --no-marks      Leave out the trim marks; the sheet is then trim plus bleed exactly.

Exit codes: 0 ok, 1 invalid input or failed command, 2 usage error.
`;

const FLAGS = new Set(['help', 'version', 'no-webfonts', 'no-marks', 'json']);

export function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h') out.help = true;
    else if (a === '-v') out.version = true;
    else if (a.startsWith('--')) {
      const eq = a.indexOf('=');
      const key = eq === -1 ? a.slice(2) : a.slice(2, eq);
      if (eq !== -1) out[key] = a.slice(eq + 1);
      else if (!FLAGS.has(key) && argv[i + 1] !== undefined && !argv[i + 1].startsWith('--')) out[key] = argv[++i];
      else out[key] = true;
    } else out._.push(a);
  }
  return out;
}

class UsageError extends Error {}

function readDoc(file) {
  if (!file) throw new UsageError('Missing the book JSON file.');
  let text;
  try {
    text = fs.readFileSync(file, 'utf8');
  } catch (e) {
    throw new Error(`cannot read ${file}: ${e.code === 'ENOENT' ? 'no such file' : e.message}`);
  }
  try {
    return JSON.parse(text.charCodeAt(0) === 0xfeff ? text.slice(1) : text);
  } catch (e) {
    throw new Error(`${file} is not valid JSON: ${e.message}`);
  }
}

/** Validate and print warnings; throw with every error listed. */
function checked(file) {
  const doc = readDoc(file);
  const { errors, warnings } = validate(doc);
  for (const w of warnings) process.stderr.write(`warning: ${w}\n`);
  if (errors.length) {
    throw new Error(`${file}: ${errors.length} problem${errors.length > 1 ? 's' : ''}\n${errors.map((e) => `  - ${e}`).join('\n')}`);
  }
  return doc;
}

function write(out, content) {
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  fs.writeFileSync(out, content);
}

/** The output path next to the input: notes.json -> notes.html. */
const nextTo = (file, suffix) => path.join(path.dirname(file), path.basename(file).replace(/\.json$/i, '') + suffix);

function option(value, allowed, name) {
  if (value === undefined) return undefined;
  if (value === true || !allowed.includes(value)) throw new UsageError(`--${name} needs one of: ${allowed.join(', ')}`);
  return value;
}

export async function run(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  const [cmd, file] = args._;
  if (args.version || cmd === 'version') return void process.stdout.write(`${VERSION}\n`);
  if (!cmd || args.help || cmd === 'help') return void process.stdout.write(HELP);
  const webfonts = !args['no-webfonts'];
  switch (cmd) {
    case 'validate': {
      checked(file);
      process.stdout.write(`ok: ${file} is valid\n`);
      return;
    }
    case 'render': {
      const doc = checked(file);
      const part = option(args.part, [...PARTS, 'all'], 'part') || 'all';
      const bleed = args.bleed === undefined ? undefined : Number(args.bleed);
      if (bleed !== undefined && !(bleed >= 0 && bleed <= 10)) throw new UsageError('--bleed needs a number of millimetres from 0 to 10');
      const opts = {
        theme: option(args.theme, THEME_IDS, 'theme'),
        trim: option(args.trim, TRIM_IDS, 'trim'),
        paper: option(args.paper, STOCK_IDS, 'paper'),
        bleed,
        marks: !args['no-marks'],
        webfonts,
        baseDir: path.dirname(path.resolve(file)),
      };
      if (typeof args.out === 'string' && part === 'all') throw new UsageError('--out writes one file; pick one --part, or use --out-dir for all three.');
      const base = path.basename(file).replace(/\.json$/i, '');
      const dir = typeof args['out-dir'] === 'string' ? args['out-dir'] : path.dirname(file);
      const make = { interior: renderInterior, cover: renderCover, reading: renderReading };
      for (const p of part === 'all' ? PARTS : [part]) {
        const out = typeof args.out === 'string' ? args.out : path.join(dir, `${base}-${p}.html`);
        write(out, make[p](doc, opts));
        const t = opts.trim || doc.trim || DEFAULT_TRIM;
        const s = opts.paper || doc.paper || DEFAULT_STOCK;
        process.stdout.write(`wrote ${out}: ${p}, theme ${opts.theme || doc.theme || DEFAULT_THEME}, trim ${TRIMS[t].label}, ${STOCKS[s].label.toLowerCase()}\n`);
      }
      return;
    }
    case 'preview': {
      const doc = checked(file);
      const themes = typeof args.themes === 'string' ? args.themes.split(',').map((s) => s.trim()).filter(Boolean) : THEME_IDS.slice(0, 3);
      if (!themes.length) throw new UsageError('--themes needs at least one theme id.');
      for (const t of themes) option(t, THEME_IDS, 'themes');
      const out = typeof args.out === 'string' ? args.out : nextTo(file, '-previews.html');
      write(out, renderPreview(doc, { themes, webfonts, baseDir: path.dirname(path.resolve(file)) }));
      process.stdout.write(`wrote ${out}: ${themes.length} theme preview${themes.length === 1 ? '' : 's'} (${themes.join(', ')})\n`);
      return;
    }
    case 'spine': {
      const pages = Number(args.pages);
      if (!Number.isInteger(pages) || pages < 1) throw new UsageError('--pages needs a whole number, such as --pages 32.');
      const stock = option(args.paper, STOCK_IDS, 'paper') || DEFAULT_STOCK;
      const trim = TRIMS[option(args.trim, TRIM_IDS, 'trim') || DEFAULT_TRIM];
      const bleed = args.bleed === undefined ? 3 : Number(args.bleed);
      const spine = spineWidth(pages, stock);
      const w = Math.round((2 * trim.w + spine + 2 * bleed) * 100) / 100;
      const h = Math.round((trim.h + 2 * bleed) * 100) / 100;
      const text = spine >= SPINE_TEXT_MIN ? 'spine text fits' : `too narrow for spine text (needs ${SPINE_TEXT_MIN} mm)`;
      process.stdout.write(`${evenPages(pages)} pages on ${STOCKS[stock].label.toLowerCase()}: spine ${spine} mm (${(spine / 25.4).toFixed(4)} in), ${text}\ncover wrap with ${bleed} mm bleed: ${w} x ${h} mm\n`);
      return;
    }
    case 'pdf': {
      if (!file) throw new UsageError('Missing the HTML file.');
      if (!fs.existsSync(file)) throw new Error(`cannot read ${file}: no such file`);
      const { htmlToPdf } = await import('./lib/pdf.mjs');
      const out = typeof args.out === 'string' ? args.out : file.replace(/\.html?$/i, '') + '.pdf';
      const { pages } = await htmlToPdf(file, out);
      process.stdout.write(`wrote ${out}: ${pages} page${pages === 1 ? '' : 's'}\n`);
      return;
    }
    case 'themes': {
      if (args.json) {
        const list = THEME_IDS.map((id) => ({ id, label: THEMES[id].label, mood: THEMES[id].mood }));
        process.stdout.write(JSON.stringify(list, null, 2) + '\n');
      } else {
        for (const id of THEME_IDS) process.stdout.write(`${id.padEnd(10)} ${THEMES[id].label}: ${THEMES[id].mood}\n`);
      }
      return;
    }
    default:
      throw new UsageError(`Unknown command "${cmd}".`);
  }
}

/** Run the CLI and turn errors into exit codes. */
export async function main(argv) {
  process.stdout.on('error', (e) => {
    if (e.code === 'EPIPE') process.exit(0);
    throw e;
  });
  try {
    await run(argv);
  } catch (e) {
    if (e instanceof UsageError) {
      process.stderr.write(`${e.message}\n\n${HELP}`);
      process.exitCode = 2;
    } else {
      process.stderr.write(`error: ${e.message}\n`);
      process.exitCode = 1;
    }
  }
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
