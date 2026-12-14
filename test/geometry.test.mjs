// Geometry tests: the spine formula, and the safe-zone and gutter rules.
// Text never leaves the safe zone and never sits on the gutter.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  SAFE, GUTTER, HINGE, SPINE_TEXT_MIN, evenPages, spineWidth, innerSide, safeBox, pageRects, layoutOf, coverRects,
} from '../skills/picturebook-md/scripts/lib/geometry.mjs';
import { TRIMS, STOCKS, STOCK_IDS } from '../skills/picturebook-md/scripts/lib/papers.mjs';
import { LAYOUTS } from '../skills/picturebook-md/scripts/lib/validate.mjs';

const EPS = 1e-9;

test('spine width: even page count times paper thickness, to 0.01 mm', () => {
  assert.equal(spineWidth(32, 'cream'), 2.03);
  assert.equal(spineWidth(24, 'white'), 1.37);
  assert.equal(spineWidth(100, 'cream'), 6.35);
  assert.equal(spineWidth(40, 'premium'), 2.38);
  assert.equal(spineWidth(31, 'cream'), spineWidth(32, 'cream'), 'an odd count is padded to even');
  for (const stock of STOCK_IDS) {
    for (const n of [8, 24, 60, 150]) assert.equal(spineWidth(n, stock), Math.round(n * STOCKS[stock].mm * 100) / 100);
  }
  assert.throws(() => spineWidth(24, 'gold'), /unknown paper stock/);
  assert.equal(evenPages(7), 8);
  assert.equal(evenPages(8), 8);
});

test('the binding edge alternates, and flips for right-to-left books', () => {
  assert.deepEqual([1, 2, 3, 4].map((i) => innerSide(i, false)), ['left', 'right', 'left', 'right']);
  assert.deepEqual([1, 2, 3, 4].map((i) => innerSide(i, true)), ['right', 'left', 'right', 'left']);
});

test('page text stays in the safe zone and off the gutter: every trim, layout, side, position and direction', () => {
  let checked = 0;
  for (const trim of Object.values(TRIMS)) {
    for (const layout of LAYOUTS) {
      for (const side of ['left', 'right']) {
        for (const at of ['top', 'middle', 'bottom']) {
          for (const rtl of [false, true]) {
            for (const index of [1, 2]) {
              for (const image of ['a.svg', undefined]) {
                const page = { layout, side, at, text: 'Some words.', image };
                const inner = innerSide(index, rtl);
                const R = pageRects(page, trim, inner, { bleed: 3, rtl });
                const sb = safeBox(trim, inner);
                const t = R.text;
                const label = `${trim.w}x${trim.h} ${layout} ${side} ${at} rtl=${rtl} page ${index} image=${!!image}`;
                assert.ok(t, label);
                assert.ok(t.x >= sb.x0 - EPS && t.x + t.w <= sb.x1 + EPS, `${label}: inside the safe width`);
                assert.ok(t.y >= SAFE - EPS && t.y + t.h <= trim.h - SAFE + EPS, `${label}: inside the safe height`);
                const gutterEdge = inner === 'left' ? t.x : trim.w - (t.x + t.w);
                const outerEdge = inner === 'left' ? trim.w - (t.x + t.w) : t.x;
                assert.ok(gutterEdge >= GUTTER - EPS, `${label}: ${gutterEdge} mm from the binding, needs ${GUTTER}`);
                assert.ok(outerEdge >= SAFE - EPS, `${label}: ${outerEdge} mm from the outer edge`);
                assert.ok(t.w > 20 && t.h > 15, `${label}: the box is big enough to hold text`);
                checked++;
              }
            }
          }
        }
      }
    }
  }
  assert.equal(checked, 4 * 4 * 2 * 3 * 2 * 2 * 2);
});

test('a vignette picture also stays in the safe zone', () => {
  for (const trim of Object.values(TRIMS)) {
    for (const inner of ['left', 'right']) {
      const { pic, text } = pageRects({ layout: 'vignette', image: 'a.svg', text: 'x' }, trim, inner, { bleed: 3 });
      const sb = safeBox(trim, inner);
      assert.ok(pic.x >= sb.x0 - EPS && pic.x + pic.w <= sb.x1 + EPS && pic.y >= sb.y0 - EPS);
      assert.ok(pic.y + pic.h <= text.y, 'the picture ends above the text');
    }
  }
});

test('full-bleed pictures reach the bleed on every side', () => {
  const trim = TRIMS['8x8'];
  const { pic } = pageRects({ layout: 'over', image: 'a.svg', text: 'x' }, trim, 'left', { bleed: 3 });
  assert.deepEqual(pic, { x: -3, y: -3, w: trim.w + 6, h: trim.h + 6 });
  const split = pageRects({ layout: 'split', side: 'left', image: 'a.svg', text: 'x' }, trim, 'left', { bleed: 3 });
  assert.equal(split.pic.x, -3);
  assert.equal(split.pic.x + split.pic.w, trim.w / 2, 'the picture ends at the middle, where the text half starts');
});

test('default layouts', () => {
  assert.equal(layoutOf({ text: 'x', image: 'a.svg' }), 'over');
  assert.equal(layoutOf({ text: 'x' }), 'vignette');
  assert.equal(layoutOf({ image: 'a.svg' }), 'full');
  assert.equal(layoutOf({ layout: 'split' }), 'split');
});

test('cover text stays on its panel, off the spine folds and clear of the barcode', () => {
  for (const trim of Object.values(TRIMS)) {
    for (const spine of [1.37, 2.03, 6.35, 12]) {
      for (const rtl of [false, true]) {
        const Z = coverRects(trim, spine, rtl);
        const label = `${trim.w}x${trim.h} spine ${spine} rtl=${rtl}`;
        const g = Z.g;
        const within = (r, p) => r.x >= p.x - EPS && r.x + r.w <= p.x + p.w + EPS && r.y >= SAFE - EPS && r.y + r.h <= trim.h - SAFE + EPS;
        for (const k of ['title', 'author']) assert.ok(within(Z[k], g.front), `${label}: ${k} on the front`);
        for (const k of ['blurb', 'age']) assert.ok(within(Z[k], g.back), `${label}: ${k} on the back`);
        const folds = [g.spineX, g.spineX + spine];
        for (const k of ['title', 'author', 'blurb', 'age']) {
          for (const f of folds) {
            const clear = Z[k].x >= f + HINGE - EPS || Z[k].x + Z[k].w <= f - HINGE + EPS;
            assert.ok(clear, `${label}: ${k} keeps ${HINGE} mm from the fold at ${f}`);
          }
        }
        for (const k of ['blurb', 'age']) {
          const apart = Z[k].y + Z[k].h <= Z.barcode.y + EPS || Z[k].x + Z[k].w <= Z.barcode.x + EPS;
          assert.ok(apart, `${label}: ${k} stays off the barcode zone`);
        }
        if (spine >= SPINE_TEXT_MIN) {
          assert.ok(Z.spineText.x >= g.spineX && Z.spineText.x + Z.spineText.w <= g.spineX + spine, `${label}: spine text inside the spine`);
        } else assert.equal(Z.spineText, null, `${label}: no text on a thin spine`);
      }
    }
  }
});
