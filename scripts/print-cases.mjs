// What `npm run print-check` prints. The kit (skill-kit) does the rest:
// it opens each case in Chromium, prints it to PDF, and checks the page count and the text scale.
// Cases: every example x theme x part (interior, cover), plus one example in every trim size.
// `measure` reads the printed layout: every text box stays in its safe zone, off the gutter and the
// spine folds, and no text box overflows.
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderInterior, renderCover } from '../skills/picturebook-md/scripts/lib/render.mjs';
import { validate } from '../skills/picturebook-md/scripts/lib/validate.mjs';
import { evenPages } from '../skills/picturebook-md/scripts/lib/geometry.mjs';
import { TRIM_IDS } from '../skills/picturebook-md/scripts/lib/papers.mjs';
import { THEME_IDS } from '../skills/picturebook-md/scripts/themes/index.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const exDir = path.join(root, 'examples');

export function* cases() {
  const examples = readdirSync(exDir).filter((f) => f.endsWith('.json')).sort();
  for (const file of examples) {
    const name = path.basename(file, '.json');
    const doc = JSON.parse(readFileSync(path.join(exDir, file), 'utf8'));
    const { errors } = validate(doc);
    if (errors.length) throw new Error(`${file}: ${errors.join('; ')}`);
    const pages = evenPages(doc.pages.length);
    for (const theme of THEME_IDS) {
      yield { name: `${name}-${theme}-interior`, html: renderInterior(doc, { theme, baseDir: exDir }), pages };
      yield { name: `${name}-${theme}-cover`, html: renderCover(doc, { theme, baseDir: exDir }), pages: 1 };
    }
    if (name === 'little-fox') {
      for (const trim of TRIM_IDS.filter((t) => t !== doc.trim)) {
        yield { name: `${name}-${trim}-interior`, html: renderInterior(doc, { trim, baseDir: exDir }), pages };
        yield { name: `${name}-${trim}-cover`, html: renderCover(doc, { trim, baseDir: exDir }), pages: 1 };
      }
    }
  }
}

// Below this the fit script has shrunk the text too far to read.
export const minScale = 0.7;

export async function measure(page) {
  const bad = await page.evaluate(() => {
    const problems = [];
    const TOL = 0.35; // mm
    for (const sheet of document.querySelectorAll('.sheet')) {
      const trim = sheet.querySelector('.trim').getBoundingClientRect();
      const tw = Number(sheet.dataset.tw);
      const k = trim.width / tw; // px per mm
      const safe = Number(sheet.dataset.safe);
      const where = sheet.id || `page ${sheet.dataset.page}`;
      for (const t of sheet.querySelectorAll('.text')) {
        const r = t.getBoundingClientRect();
        const x0 = (r.left - trim.left) / k;
        const x1 = (r.right - trim.left) / k;
        const y0 = (r.top - trim.top) / k;
        const y1 = (r.bottom - trim.top) / k;
        const th = Number(sheet.dataset.th);
        const zone = t.dataset.zone;
        if (t.scrollHeight > t.clientHeight + 1 || t.scrollWidth > t.clientWidth + 1) problems.push(`${where}: text overflows its box`);
        if (y0 < safe - TOL || y1 > th - safe + TOL) problems.push(`${where}: ${zone} text leaves the safe zone (y ${y0.toFixed(1)}-${y1.toFixed(1)})`);
        if (zone === 'page') {
          const gutter = Number(sheet.dataset.gutter);
          const left = sheet.dataset.inner === 'left';
          if (x0 < (left ? gutter : safe) - TOL || x1 > tw - (left ? safe : gutter) + TOL) problems.push(`${where}: text sits in the gutter or leaves the safe zone (x ${x0.toFixed(1)}-${x1.toFixed(1)})`);
        } else {
          const sx = Number(sheet.dataset.spineX);
          const sp = Number(sheet.dataset.spine);
          const hinge = Number(sheet.dataset.hinge);
          if (zone === 'spine') {
            if (x0 < sx - TOL || x1 > sx + sp + TOL) problems.push(`${where}: spine text leaves the spine`);
          } else if (x1 > sx - hinge + TOL && x0 < sx + sp + hinge - TOL) problems.push(`${where}: ${zone} text crosses a spine fold`);
          if (x0 < safe - TOL || x1 > tw - safe + TOL) problems.push(`${where}: ${zone} text leaves the safe zone`);
        }
      }
    }
    return problems;
  });
  return { ok: bad.length === 0, note: bad.length ? bad.slice(0, 3).join('; ') : 'text in safe zones, off the gutter and folds' };
}
