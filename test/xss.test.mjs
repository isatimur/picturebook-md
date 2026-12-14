// Every piece of user text must reach the page escaped. Two layers:
//   1. known attack strings in every field, theme and part;
//   2. a seeded property test with random hostile text (replay with the seed).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderInterior, renderCover, renderReading, renderPreview } from '../skills/picturebook-md/scripts/lib/render.mjs';
import { THEME_IDS } from '../skills/picturebook-md/scripts/themes/index.mjs';

const ATTACKS = [
  '<script>alert(1)</script>',
  '<img src=x onerror=alert(1)>',
  '"><svg onload=alert(1)>',
  "'><iframe src=javascript:alert(1)>",
  '</title><script>alert(1)</script>',
  '</style><script>alert(1)</script>',
  '- <b onmouseover=alert(1)>list item</b>',
  '&lt;script&gt; already escaped &amp; stays text',
];
const O = { webfonts: false };
const PARTS = { interior: renderInterior, cover: renderCover, reading: renderReading };

/** The only <script> in a page is the fit script; no tag carries an on* handler. */
function assertSafe(html, label) {
  assert.equal((html.match(/<script\b/gi) || []).length, 1, `${label}: one script only`);
  for (const [tag] of html.matchAll(/<[a-z][^>]*>/gi)) {
    const bare = tag.replace(/"[^"]*"/g, '""');
    assert.doesNotMatch(bare, /\son[a-z]+\s*=/i, `${label}: event handler attribute in ${tag.slice(0, 80)}`);
    assert.doesNotMatch(bare, /javascript:/i, `${label}: javascript: URL in a tag`);
  }
  assert.doesNotMatch(html, /<(img|svg|iframe|b)\b/i, `${label}: injected tag`);
}

function hostile(field, attack) {
  const doc = {
    title: 'T', author: 'A', age: '3-5', illustrator: 'I', subtitle: 'S',
    cover: { blurb: 'B' },
    pages: [{ text: 'one', alt: 'a' }, { text: 'two', alt: 'b' }],
  };
  if (field === 'blurb') doc.cover.blurb = attack;
  else if (field === 'text') doc.pages[0].text = attack;
  else if (field === 'alt') doc.pages[0].alt = attack;
  else doc[field] = attack;
  return doc;
}
const FIELDS = ['title', 'subtitle', 'author', 'illustrator', 'age', 'blurb', 'text', 'alt'];

test('attack strings in every field, theme and part are escaped', () => {
  for (const attack of ATTACKS) {
    for (const field of FIELDS) {
      for (const theme of THEME_IDS) {
        for (const [part, render] of Object.entries(PARTS)) assertSafe(render(hostile(field, attack), { ...O, theme }), `${field}/${theme}/${part}: ${attack}`);
      }
    }
  }
});

test('the lang attribute and the colour fields cannot break out of their quotes', () => {
  const html = renderInterior({ title: 'T', author: 'A', lang: 'en" onload="alert(1)', pages: [{ text: 'x', color: 'red" onmouseover="alert(1)' }, {}], cover: { color: '#fff" onclick="x' } }, O);
  assert.match(html, /lang="en&quot; onload=&quot;alert\(1\)"/);
  assert.match(html, /background:red&quot; onmouseover=&quot;alert\(1\)/);
  assertSafe(html, 'lang and colour');
  assertSafe(renderCover({ title: 'T', author: 'A', lang: 'en', pages: [{}, {}], cover: { color: '#fff" onclick="x' } }, O), 'cover colour');
});

test('a hostile picture path never reaches the page', () => {
  for (const image of ['"><script>alert(1)</script>.svg', '../../etc/passwd.svg', 'x" onerror="alert(1).png']) {
    assert.throws(() => renderInterior({ title: 'T', author: 'A', pages: [{ image }, {}] }, O), /cannot read picture/);
  }
});

test('preview escapes too', () => {
  assertSafe(renderPreview(hostile('title', ATTACKS[0]), O), 'preview title');
  assertSafe(renderPreview(hostile('text', ATTACKS[1]), O), 'preview text');
});

// mulberry32: small, fast, deterministic.
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PIECES = ['<', '>', '"', "'", '&', '/', '=', 'script', 'onerror', ' ', '\n', '\n\n', 'مرحبا', 'שלום', '種', '🌱', 'é', 'x', String.fromCharCode(0x202e), String.fromCharCode(0)];

test('property: random hostile text never injects markup', () => {
  const SEED = 20261214;
  const CASES = 200;
  const r = rng(SEED);
  const text = (max) => Array.from({ length: 1 + Math.floor(r() * max) }, () => PIECES[Math.floor(r() * PIECES.length)]).join('');
  for (let i = 0; i < CASES; i++) {
    const doc = {
      title: text(10), author: text(6), subtitle: text(6), illustrator: text(4), age: text(3),
      cover: { blurb: text(20) },
      pages: [{ text: text(30), alt: text(8) }, { text: text(30), layout: 'split' }],
    };
    const theme = THEME_IDS[i % THEME_IDS.length];
    const [part, render] = Object.entries(PARTS)[i % 3];
    try {
      assertSafe(render(doc, { ...O, theme }), `case ${i} ${part}`);
    } catch (e) {
      e.message += `\n(seed ${SEED}, case ${i}, doc ${JSON.stringify(doc)})`;
      throw e;
    }
  }
});
