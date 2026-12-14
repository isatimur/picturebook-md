// Build the website assets from the real engine. Never hand-draw a sample.
//   site/examples/<example>-<part>.html          every example: interior, cover, reading
//   site/examples/little-fox-<theme>-reading.html the flagship example in every theme
//   site/shots/cover-<theme>.jpg, spread-<theme>.jpg   the flagship example in every theme
//   site/shots/cover-<example>.jpg                the cover of every example
//   site/sitemap.xml                              the home page plus every example page
// Run: npm run site            (shots need Playwright and skill-kit; skip them with --no-shots)
import { readdirSync, readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderInterior, renderCover, renderReading } from '../skills/picturebook-md/scripts/lib/render.mjs';
import { validate } from '../skills/picturebook-md/scripts/lib/validate.mjs';
import { THEME_IDS } from '../skills/picturebook-md/scripts/themes/index.mjs';

const SITE_URL = 'https://isatimur.github.io/picturebook-md/';
const FLAGSHIP = 'little-fox';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const site = path.join(root, 'site');
const exDir = path.join(site, 'examples');
const shotDir = path.join(site, 'shots');
const srcDir = path.join(root, 'examples');
rmSync(exDir, { recursive: true, force: true });
rmSync(shotDir, { recursive: true, force: true });
for (const d of [exDir, shotDir]) mkdirSync(d, { recursive: true });

const files = readdirSync(srcDir).filter((f) => f.endsWith('.json')).sort();
const pages = [];
const emit = (name, html, extra = {}) => {
  const out = path.join(exDir, `${name}.html`);
  writeFileSync(out, html);
  pages.push({ out, name, ...extra });
};
for (const file of files) {
  const name = path.basename(file, '.json');
  const doc = JSON.parse(readFileSync(path.join(srcDir, file), 'utf8'));
  const { errors } = validate(doc);
  if (errors.length) throw new Error(`${file}: ${errors.join('; ')}`);
  const o = { baseDir: srcDir };
  emit(`${name}-interior`, renderInterior(doc, o));
  emit(`${name}-cover`, renderCover(doc, o));
  emit(`${name}-reading`, renderReading(doc, o), { shootCover: name });
  if (name === FLAGSHIP) {
    for (const theme of THEME_IDS) {
      emit(`${name}-${theme}-reading`, renderReading(doc, { ...o, theme }), { shootTheme: theme });
      emit(`${name}-${theme}-cover`, renderCover(doc, { ...o, theme }));
    }
  }
}
console.log(`rendered ${pages.length} pages into site/examples/`);

const today = new Date().toISOString().slice(0, 10);
const urls = [`  <url><loc>${SITE_URL}</loc><lastmod>${today}</lastmod></url>`].concat(
  pages.map((p) => `  <url><loc>${SITE_URL}examples/${path.basename(p.out)}</loc></url>`),
);
writeFileSync(
  path.join(site, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`,
);
console.log(`wrote site/sitemap.xml: ${urls.length} URLs`);

if (!process.argv.includes('--no-shots')) {
  const { withBrowser } = await import('skill-kit');
  await withBrowser(async ({ page, open }) => {
    const shoot = async (selector, index, target) => {
      const el = (await page.$$(selector))[index];
      if (!el) throw new Error(`${selector}[${index}] not found for ${target}`);
      await el.screenshot({ path: path.join(shotDir, target), type: 'jpeg', quality: 84 });
      console.log(`shot site/shots/${target}`);
    };
    for (const p of pages.filter((x) => x.shootTheme || x.shootCover)) {
      await open(p.out);
      const fit = await page.evaluate(() => document.documentElement.dataset.fit);
      if (fit !== 'ok') throw new Error(`${p.out}: the text does not fit the page`);
      if (p.shootTheme) {
        await shoot('.clip', 0, `cover-${p.shootTheme}.jpg`);
        await shoot('.spread', 1, `spread-${p.shootTheme}.jpg`);
        await shoot('.spread', 4, `spread4-${p.shootTheme}.jpg`);
      } else await shoot('.clip', 0, `cover-${p.shootCover}.jpg`);
    }
  }, { viewport: { width: 1700, height: 1000 }, deviceScaleFactor: 1.5 });
}
