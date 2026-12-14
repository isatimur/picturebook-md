// Engine tests: validation, rendering, RTL, images, schema agreement.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validate, LIMITS, REQUIRED } from '../skills/picturebook-md/scripts/lib/validate.mjs';
import { renderInterior, renderCover, renderReading, renderPreview, renderBook } from '../skills/picturebook-md/scripts/lib/render.mjs';
import { storyHtml, textDir, langDir, esc } from '../skills/picturebook-md/scripts/lib/text.mjs';
import { TRIMS, TRIM_IDS, STOCK_IDS } from '../skills/picturebook-md/scripts/lib/papers.mjs';
import { SLUG, spineWidth } from '../skills/picturebook-md/scripts/lib/geometry.mjs';
import { THEMES, THEME_IDS } from '../skills/picturebook-md/scripts/themes/index.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const exDir = path.join(root, 'examples');
const examples = fs.readdirSync(exDir).filter((f) => f.endsWith('.json'));
const load = (f) => JSON.parse(fs.readFileSync(path.join(exDir, f), 'utf8'));
const O = { baseDir: exDir, webfonts: false };
const base = { title: 'Fenn', author: 'Mira Alder', pages: [{ text: 'One.', color: '#fff6e5' }, { text: 'Two.' }] };
const count = (html, re) => (html.match(re) || []).length;

test('there are at least five examples, and every example is valid', () => {
  assert.ok(examples.length >= 5);
  for (const f of examples) assert.deepEqual(validate(load(f)).errors, [], f);
});

test('validate: required fields, unknown fields, limits, enums', () => {
  assert.deepEqual(validate(base), { errors: [], warnings: validate(base).warnings });
  assert.match(validate({ ...base, title: '' }).errors.join(), /"title" is required/);
  assert.match(validate({ title: 'x', pages: [] }).errors.join(), /"author" is required/);
  assert.match(validate({ ...base, pages: [] }).errors.join(), /"pages" is required/);
  assert.match(validate({ ...base, colour: 'red' }).errors.join(), /unknown field "colour"/);
  assert.match(validate({ ...base, title: 'x'.repeat(81) }).errors.join(), /81 characters; the limit is 80/);
  assert.match(validate({ ...base, theme: 'neon' }).errors.join(), /"theme" is "neon"/);
  assert.match(validate({ ...base, trim: '5x7' }).errors.join(), /"trim" is "5x7"/);
  assert.match(validate({ ...base, paper: 'gold' }).errors.join(), /"paper" is "gold"/);
  assert.match(validate({ ...base, age: 'tiny' }).errors.join(), /"age" is "tiny"/);
  assert.match(validate({ ...base, bleed: 30 }).errors.join(), /"bleed" must be/);
  assert.match(validate({ ...base, lang: 'english!' }).errors.join(), /"lang"/);
  assert.match(validate({ ...base, pages: [{ text: 'x', layout: 'wide' }] }).errors.join(), /page 1: "layout" is "wide"/);
  assert.match(validate({ ...base, pages: [{ image: '../secret.txt' }] }).errors.join(), /page 1: "image" must be a file path ending/);
  assert.match(validate({ ...base, pages: [{ color: 'red' }] }).errors.join(), /page 1: "color" must be a hex colour/);
  assert.match(validate({ ...base, pages: [{ text: 'x', mood: 1 }] }).errors.join(), /page 1: unknown field "mood"/);
  assert.match(validate({ ...base, cover: { blurb: 'x'.repeat(421) } }).errors.join(), /cover: "blurb" has 421/);
  assert.match(validate([]).errors.join(), /one JSON object/);
  const w = validate({ ...base, pages: [{ text: 'x'.repeat(210) }, {}, {}] }).warnings.join('\n');
  assert.match(w, /picture-book text is short/);
  assert.match(w, /odd number of pages/);
  assert.match(w, /at least 24/);
  assert.match(w, /page 2: has no text/);
});

test('limits count characters, not UTF-16 units', () => {
  assert.deepEqual(validate({ ...base, title: '🌱'.repeat(80) }).errors, []);
  assert.equal(validate({ ...base, title: '🌱'.repeat(81) }).errors.length, 1);
});

test('the skill copy of the schema matches schema/, and both match the engine', () => {
  const a = fs.readFileSync(path.join(root, 'schema/picturebook-md.schema.json'), 'utf8');
  const b = fs.readFileSync(path.join(root, 'skills/picturebook-md/schema.json'), 'utf8');
  assert.equal(b, a, 'copy schema/picturebook-md.schema.json to skills/picturebook-md/schema.json');
  const schema = JSON.parse(a);
  assert.deepEqual(schema.properties.theme.enum, THEME_IDS);
  assert.deepEqual(schema.properties.trim.enum, TRIM_IDS);
  assert.deepEqual(schema.properties.paper.enum, STOCK_IDS);
  assert.deepEqual(schema.required, REQUIRED);
  for (const k of ['title', 'subtitle', 'author', 'illustrator']) assert.equal(schema.properties[k].maxLength, LIMITS[k], k);
  assert.equal(schema.properties.cover.properties.blurb.maxLength, LIMITS.blurb);
  assert.equal(schema.properties.pages.items.properties.text.maxLength, LIMITS.text);
  assert.equal(schema.properties.pages.items.properties.alt.maxLength, LIMITS.alt);
});

test('story text: paragraphs and line breaks, escaped', () => {
  assert.equal(storyHtml('A\nB\n\nC <i>'), '<p dir="auto">A<br>B</p><p dir="auto">C &lt;i&gt;</p>');
  assert.equal(storyHtml('a\r\n\r\nb'), '<p dir="auto">a</p><p dir="auto">b</p>');
  assert.equal(storyHtml(''), '');
});

test('interior: one sheet per page, trim plus bleed plus marks, eight marks each', () => {
  const doc = load('little-fox.json');
  const html = renderInterior(doc, O);
  const trim = TRIMS['8x8'];
  const side = trim.w + 2 * (3 + SLUG);
  assert.equal(count(html, /<section class="sheet /g), 24);
  assert.match(html, new RegExp(`@page\\{size:${side}mm ${side}mm;margin:0\\}`));
  assert.equal(count(html, /<i class="mk"/g), 24 * 8);
  const bare = renderInterior(doc, { ...O, marks: false });
  assert.equal(count(bare, /<i class="mk"/g), 0);
  assert.match(bare, new RegExp(`@page\\{size:${Math.round((trim.w + 6) * 1000) / 1000}mm`));
  assert.match(renderInterior(doc, { ...O, bleed: 5 }), new RegExp(`@page\\{size:${Math.round((trim.w + 2 * (5 + SLUG)) * 1000) / 1000}mm`));
});

test('interior: an odd page count gets a blank last page', () => {
  const doc = { ...base, pages: [{ text: 'a' }, { text: 'b' }, { text: 'c' }] };
  assert.equal(count(renderInterior(doc, O), /<section class="sheet /g), 4);
});

test('cover: one wrap, spine from the page count and the paper', () => {
  const doc = load('little-fox.json');
  const html = renderCover(doc, O);
  const spine = spineWidth(24, 'cream');
  assert.equal(spine, 1.52);
  assert.match(html, /data-spine="1.52"/);
  const w = 2 * TRIMS['8x8'].w + spine + 2 * (3 + SLUG);
  assert.match(html, new RegExp(`@page\\{size:${Math.round(w * 1000) / 1000}mm `));
  assert.equal(count(html, /<section class="sheet /g), 1);
  assert.doesNotMatch(html, /class="text cv-spine"/, 'a spine this thin carries no text');
  const thick = { ...doc, pages: Array.from({ length: 120 }, () => ({ text: 'x' })) };
  assert.match(renderCover(thick, O), /class="text cv-spine"/);
  assert.match(renderCover(doc, { ...O, paper: 'white' }), /data-spine="1.37"/);
  assert.match(html, /Ages <bdi dir="ltr">3-5<\/bdi>/);
  assert.match(html, /Fenn is a little fox/);
});

test('reading view: both covers and the spreads', () => {
  const html = renderReading(load('little-fox.json'), O);
  assert.equal(count(html, /class="spread /g), 13);
  assert.equal(count(html, /class="clip /g), 2);
  assert.equal(count(html, /<i class="mk"/g), 0, 'no marks on screen');
});

test('pictures are embedded once, as data URIs; a missing picture is a clear error', () => {
  const html = renderInterior(load('little-fox.json'), O);
  assert.equal(count(html, /data:image\/svg\+xml;base64,/g), 4, 'four distinct pictures');
  assert.match(html, /class="pic im\d/);
  assert.throws(() => renderInterior({ ...base, pages: [{ image: 'nope.svg' }] }, O), /cannot read picture nope\.svg/);
});

test('all three parts render for every example in its own theme', () => {
  for (const f of examples) {
    const parts = renderBook(load(f), O);
    for (const [name, html] of Object.entries(parts)) assert.match(html, new RegExp(`data-part="${name}"`), `${f} ${name}`);
  }
});

test('options override the document; unknown values throw', () => {
  assert.match(renderInterior(base, { theme: 'crayon', webfonts: false }), /sheet zoomme theme-crayon/);
  assert.match(renderInterior({ ...base, theme: 'bedtime' }, { theme: 'crayon', webfonts: false }), /theme-crayon/);
  assert.throws(() => renderInterior(base, { theme: 'neon' }), /unknown theme/);
  assert.throws(() => renderInterior(base, { trim: '5x7' }), /unknown trim/);
  assert.throws(() => renderCover(base, { paper: 'gold' }), /unknown paper/);
  assert.doesNotMatch(renderInterior(base, { webfonts: false }), /fonts\.googleapis/);
  assert.match(renderInterior(base), /fonts\.googleapis/);
});

test('preview: the cover and a spread for each theme', () => {
  const html = renderPreview(load('moon-boat.json'), O);
  assert.equal(count(html, /<figure class="preview">/g), 3);
  assert.equal(count(renderPreview(load('moon-boat.json'), { ...O, themes: ['crayon'] }), /<figure/g), 1);
  for (const id of THEME_IDS.slice(0, 3)) assert.match(html, new RegExp(`${id} <span>· ${esc(THEMES[id].label)}`));
});

test('right-to-left and non-Latin text', () => {
  assert.equal(textDir('مرحبا'), 'rtl');
  assert.equal(textDir('שלום'), 'rtl');
  assert.equal(textDir('123 hello'), 'ltr');
  assert.equal(langDir('ar'), 'rtl');
  assert.equal(langDir('fa-IR'), 'rtl');
  assert.equal(langDir('pt-BR'), 'ltr');
  const ar = load('rabbit-and-moon-ar.json');
  const html = renderReading(ar, O);
  assert.match(html, /<html lang="ar" dir="rtl"/);
  assert.match(html, /<h1 dir="auto">الأرنب والقمر<\/h1>/);
  assert.match(html, /الأعمار <bdi dir="ltr">3-6<\/bdi>/);
  const first = html.indexOf('data-spread="0"');
  assert.ok(first > 0);
  assert.match(html.slice(first, first + 600), /id="p1"/, 'the first spread of a right-to-left book opens with page 1 on the left');
  const pt = renderReading(load('caracol-corajoso-pt.json'), O);
  assert.match(pt, /<html lang="pt-PT" dir="ltr"/);
  assert.match(pt, /— Vou até lá acima — disse o caracol\./);
  assert.match(renderReading({ ...base, title: '種の本', pages: [{ text: '土曜日の十時から。' }, {}] }, O), /土曜日の十時から。/);
});

test('every theme has an id, label, mood, fonts and scoped CSS', () => {
  assert.equal(THEME_IDS.length, 5);
  for (const [id, t] of Object.entries(THEMES)) {
    assert.equal(t.id, id);
    for (const k of ['label', 'mood', 'css']) assert.equal(typeof t[k], 'string', `${id}.${k}`);
    assert.ok(Array.isArray(t.fonts) && t.fonts.length >= 2);
    for (const rule of t.css.split('}').map((r) => r.trim()).filter(Boolean)) {
      assert.match(rule, new RegExp(`^\\.theme-${id}`), `${id}: scope every rule to .theme-${id}: ${rule.slice(0, 60)}`);
    }
  }
});
