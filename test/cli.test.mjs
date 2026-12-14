// CLI tests: run the real entry point as a user would and check exit codes and files.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { VERSION } from '../skills/picturebook-md/scripts/picturebook-md.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CLI = path.join(root, 'cli', 'picturebook-md.mjs');
const ENGINE = path.join(root, 'skills', 'picturebook-md', 'scripts', 'picturebook-md.mjs');
const example = path.join(root, 'examples', 'little-fox.json');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'picturebook-md-cli-'));
const run = (args, bin = CLI) => spawnSync(process.execPath, [bin, ...args], { encoding: 'utf8', cwd: tmp });
const write = (name, value) => {
  const p = path.join(tmp, name);
  fs.writeFileSync(p, typeof value === 'string' ? value : JSON.stringify(value));
  return p;
};
const book = { title: 'T', author: 'A', pages: [{ text: 'One.' }, { text: 'Two.' }] };

test('help and version', () => {
  const r = run(['help']);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /Usage:/);
  assert.equal(run([]).status, 0);
  assert.equal(run(['--version']).stdout.trim(), VERSION);
});

test('the wrapper and the engine inside the skill give the same result', () => {
  assert.equal(run(['themes'], ENGINE).stdout, run(['themes']).stdout);
  const list = JSON.parse(run(['themes', '--json']).stdout);
  assert.equal(list.length, 5);
  assert.ok(list.every((t) => t.id && t.label));
});

test('validate: ok exits 0; a bad file exits 1 and lists every problem', () => {
  const ok = run(['validate', example]);
  assert.equal(ok.status, 0, ok.stderr);
  assert.match(ok.stdout, /is valid/);
  const bad = run(['validate', write('bad.json', { title: '', author: 'x', pages: [{ text: 'a' }], theme: 'neon', extra: 1 })]);
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /3 problems/);
  const broken = run(['validate', write('broken.json', '{ "title": ')]);
  assert.equal(broken.status, 1);
  assert.match(broken.stderr, /not valid JSON/);
  assert.match(run(['validate', 'missing.json']).stderr, /no such file/);
  const bom = run(['validate', write('bom.json', String.fromCharCode(0xfeff) + JSON.stringify(book))]);
  assert.equal(bom.status, 0, bom.stderr);
});

test('render writes the three parts; theme, trim and paper flags apply', () => {
  const dir = path.join(tmp, 'out');
  const r = run(['render', example, '--theme', 'crayon', '--trim', '10x8', '--paper', 'white', '--out-dir', dir]);
  assert.equal(r.status, 0, r.stderr);
  for (const part of ['interior', 'cover', 'reading']) assert.ok(fs.existsSync(path.join(dir, `little-fox-${part}.html`)), part);
  assert.match(fs.readFileSync(path.join(dir, 'little-fox-interior.html'), 'utf8'), /theme-crayon/);
  assert.match(fs.readFileSync(path.join(dir, 'little-fox-cover.html'), 'utf8'), /data-spine="1.37"/);
  assert.match(r.stdout, /trim 10 x 8 in, white paper/);
});

test('render one part to one file; --no-marks and --bleed apply', () => {
  const out = path.join(tmp, 'one.html');
  const r = run(['render', example, '--part', 'interior', '--no-marks', '--bleed', '5', '--out', out]);
  assert.equal(r.status, 0, r.stderr);
  const html = fs.readFileSync(out, 'utf8');
  assert.doesNotMatch(html, /class="mk"/);
  assert.match(html, /@page\{size:213.2mm 213.2mm/);
});

test('render defaults the output next to the input file', () => {
  const input = write('note.json', book);
  assert.equal(run(['render', input]).status, 0);
  for (const part of ['interior', 'cover', 'reading']) assert.ok(fs.existsSync(path.join(tmp, `note-${part}.html`)), part);
  assert.ok(fs.existsSync(input), 'keeps the input');
});

test('pictures resolve relative to the book file', () => {
  fs.mkdirSync(path.join(tmp, 'pics'), { recursive: true });
  fs.writeFileSync(path.join(tmp, 'pics', 'dot.svg'), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><circle cx="5" cy="5" r="4"/></svg>');
  const input = write('pics-book.json', { ...book, pages: [{ image: 'pics/dot.svg', text: 'A dot.' }, { text: 'Two.' }] });
  const r = run(['render', input, '--part', 'reading', '--out', path.join(tmp, 'pics-book.html')]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(fs.readFileSync(path.join(tmp, 'pics-book.html'), 'utf8'), /data:image\/svg\+xml;base64,/);
  const missing = run(['render', write('missing-pic.json', { ...book, pages: [{ image: 'gone.svg' }, {}] })]);
  assert.equal(missing.status, 1);
  assert.match(missing.stderr, /cannot read picture gone\.svg/);
});

test('preview renders the chosen themes', () => {
  const out = path.join(tmp, 'prev.html');
  const r = run(['preview', example, '--themes', 'meadow,crayon', '--out', out]);
  assert.equal(r.status, 0, r.stderr);
  assert.equal((fs.readFileSync(out, 'utf8').match(/<figure/g) || []).length, 2);
});

test('spine prints the width from the page count and the paper', () => {
  const r = run(['spine', '--pages', '32', '--paper', 'cream']);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /spine 2\.03 mm/);
  assert.match(r.stdout, /too narrow for spine text/);
  assert.match(run(['spine', '--pages', '120', '--paper', 'white']).stdout, /spine 6\.86 mm .*spine text fits/);
  assert.equal(run(['spine']).status, 2);
});

test('usage errors exit 2', () => {
  assert.equal(run(['bogus']).status, 2);
  assert.equal(run(['render']).status, 2);
  assert.equal(run(['render', example, '--theme', 'neon']).status, 2);
  assert.equal(run(['render', example, '--part', 'back']).status, 2);
  assert.equal(run(['render', example, '--paper']).status, 2);
  assert.equal(run(['render', example, '--bleed', '99']).status, 2);
  assert.equal(run(['render', example, '--out', 'x.html']).status, 2);
  assert.equal(run(['pdf']).status, 2);
});

test('pdf of a missing file exits 1 with a clear message', () => {
  const r = run(['pdf', 'nope.html']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /no such file/);
});
