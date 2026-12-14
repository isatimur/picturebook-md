// Render a picture book to self-contained HTML, in three parts:
//   interior  every page at trim size plus bleed, with trim marks, one page per sheet
//   cover     the wrap: back, spine and front, with bleed, trim marks and fold marks
//   reading   a screen view: the cover, then spreads
// Every user string is escaped here or in storyHtml. Pictures arrive as CSS data URIs.

import { esc, langDir, storyHtml } from './text.mjs';
import { TRIMS, TRIM_IDS, STOCKS, STOCK_IDS, DEFAULT_TRIM, DEFAULT_STOCK, DEFAULT_BLEED } from './papers.mjs';
import { SAFE, GUTTER, SLUG, HINGE, evenPages, spineWidth, innerSide, pageRects, coverGeometry, coverRects } from './geometry.mjs';
import { loadImages } from './images.mjs';
import { THEMES, THEME_IDS, DEFAULT_THEME } from '../themes/index.mjs';

export const PARTS = ['interior', 'cover', 'reading'];

const BASE_CSS = `
*{box-sizing:border-box;margin:0;padding:0}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact;-webkit-text-size-adjust:100%}
body{background:#d9d3c8;min-height:100vh;padding:28px 16px;display:flex;flex-direction:column;align-items:center;gap:26px;font-family:system-ui,-apple-system,"Segoe UI",sans-serif}
.sheet{position:relative;flex:none;overflow:hidden;background:#fff;font-size:calc(var(--fs)*1mm);box-shadow:0 1px 2px rgba(0,0,0,.1),0 14px 34px rgba(0,0,0,.18)}
.bleedbox,.trim{position:absolute;overflow:visible}
.bleedbox{overflow:hidden;background:var(--paper,#fff)}
.pic{position:absolute;background-size:cover;background-position:center;background-repeat:no-repeat}
.pic.noimg{background-color:var(--soft,#ddd)}
.text{position:absolute;display:flex;align-items:center;overflow:hidden}
.text .t{width:100%;font-size:calc(1em*var(--scale,1))}
.text p+p{margin-top:.5em}
.t-over,.t-full{align-items:flex-end}
.t-over.at-top{align-items:flex-start}
.t-over.at-middle{align-items:center}
.t-over .t,.t-full .t{width:fit-content;max-width:100%;margin-inline:auto}
.t-split,.t-vignette{text-align:center}
.cv-title{align-items:flex-start}
.cv-spine .t{writing-mode:vertical-rl;white-space:nowrap;text-align:center}
.cv-spine{justify-content:center}
.cv-title .t,.cv-author .t,.cv-age .t,.cv-blurb .t{text-align:center}
.spine,.back{position:absolute}
.mk{position:absolute;background:#000;display:block}
.blank-side{background:transparent;box-shadow:none}
.clip{position:relative;overflow:hidden;flex:none;box-shadow:0 1px 2px rgba(0,0,0,.1),0 14px 34px rgba(0,0,0,.18)}
.clip .sheet{position:absolute;top:0;left:0;box-shadow:none}
.spread{position:relative;display:flex;direction:ltr;flex:none;box-shadow:0 14px 34px rgba(0,0,0,.2)}
.spread .sheet{box-shadow:none}
.spread::after{content:"";position:absolute;top:0;bottom:0;left:50%;width:14mm;margin-left:-7mm;pointer-events:none;background:linear-gradient(90deg,transparent,rgba(0,0,0,.16) 46%,rgba(0,0,0,.2) 50%,rgba(0,0,0,.16) 54%,transparent)}
.preview{display:flex;flex-direction:column;align-items:center;gap:12px;width:100%}
.preview .row{display:flex;direction:ltr;gap:6mm;align-items:flex-start;flex:none}
.preview figcaption{font:500 15px/1.3 system-ui,-apple-system,"Segoe UI",sans-serif;color:#26282c}
.preview figcaption span{color:#5f6368;font-weight:400}
@media print{
  html,body{margin:0;padding:0}
  body{background:none;display:block;min-height:0}
  .sheet{box-shadow:none;break-after:page;page-break-after:always;margin:0}
  .sheet:last-child{break-after:auto;page-break-after:auto}
  .zoomme{zoom:1!important}
}`;

// Shrink each text box until its text fits (data-scale per box), then fit big views to the window.
const SCRIPT = `(function(){function fit(){var bad=0,min=1;document.querySelectorAll('.text').forEach(function(t){var s=1;t.style.setProperty('--scale','1');while(t.scrollHeight>t.clientHeight+1&&s>0.4){s=Math.round((s-0.03)*100)/100;t.style.setProperty('--scale',String(s));}t.setAttribute('data-scale',String(s));if(s<min)min=s;if(t.scrollHeight>t.clientHeight+1)bad++;});var r=document.documentElement;r.setAttribute('data-min-scale',String(min));r.setAttribute('data-fit',bad?'overflow':'ok');}
function zoom(){var p=matchMedia('print').matches;document.querySelectorAll('.zoomme').forEach(function(e){var w=parseFloat(e.getAttribute('data-w'))*3.7795;var z=Math.min(1.6,(document.documentElement.clientWidth-32)/w);e.style.zoom=p||!(z>0)?'':String(z);});}
function go(){zoom();fit();}
go();if(document.fonts&&document.fonts.ready)document.fonts.ready.then(go);addEventListener('load',go);addEventListener('resize',zoom);addEventListener('beforeprint',go);addEventListener('afterprint',go);})();`;

const mm = (n) => `${Math.round(n * 1000) / 1000}mm`;
const box = (r) => `left:${mm(r.x)};top:${mm(r.y)};width:${mm(r.w)};height:${mm(r.h)}`;
const AGE_LABEL = { en: 'Ages', pt: 'Idades', es: 'Edades', fr: 'Âges', de: 'Ab', ar: 'الأعمار', it: 'Età', nl: 'Leeftijd' };

function pickTheme(id) {
  const theme = THEMES[id];
  if (!theme) throw new Error(`unknown theme "${id}"; use one of: ${THEME_IDS.join(', ')}`);
  return theme;
}

function fontLink(themes) {
  const families = [...new Set(themes.flatMap((t) => t.fonts || []))];
  if (!families.length) return '';
  return `<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${families.map((f) => `family=${f}`).join('&amp;')}&amp;display=swap">`;
}

/** Everything a render needs, resolved once. */
function makeCtx(doc, o = {}) {
  const trimId = o.trim || doc.trim || DEFAULT_TRIM;
  const stock = o.paper || doc.paper || DEFAULT_STOCK;
  if (!TRIMS[trimId]) throw new Error(`unknown trim "${trimId}"; use one of: ${TRIM_IDS.join(', ')}`);
  if (!STOCKS[stock]) throw new Error(`unknown paper "${stock}"; use one of: ${STOCK_IDS.join(', ')}`);
  const trim = TRIMS[trimId];
  const pages = [...doc.pages];
  while (pages.length % 2) pages.push({});
  const lang = doc.lang || 'en';
  return {
    doc, trim, trimId, stock, pages,
    theme: pickTheme(o.theme || doc.theme || DEFAULT_THEME),
    bleed: o.bleed ?? doc.bleed ?? DEFAULT_BLEED,
    marks: o.marks !== false,
    rtl: langDir(lang) === 'rtl',
    lang,
    spine: spineWidth(doc.pages.length, stock),
    fs: Math.round(Math.min(trim.w, trim.h) * 0.036 * 100) / 100,
    images: loadImages(doc, o.baseDir),
  };
}

/** Trim marks in the four corners, as thin lines in the slug. (tx, ty) is the trim origin on the sheet. */
function marks(tx, ty, tw, th, sw, sh, slug, bleed, extraX = []) {
  if (!slug) return '';
  const len = slug - 1;
  const t = 0.1;
  const out = [];
  const line = (x, y, w, h) => out.push(`<i class="mk" style="left:${mm(x)};top:${mm(y)};width:${mm(w)};height:${mm(h)}"></i>`);
  for (const cx of [tx, tx + tw]) {
    for (const cy of [ty, ty + th]) {
      line(cx < sw / 2 ? 0 : sw - len, cy - t / 2, len, t);
      line(cx - t / 2, cy < sh / 2 ? 0 : sh - len, t, len);
    }
  }
  for (const x of extraX) {
    line(tx + x - t / 2, 0, t, len);
    line(tx + x - t / 2, sh - len, t, len);
  }
  return out.join('');
}

/** One interior page. `print` adds bleed and marks; the reading view shows the trim box only. */
function pageSheet(ctx, page, index, print) {
  const b = print ? ctx.bleed : 0;
  const slug = print && ctx.marks ? SLUG : 0;
  const { trim, theme } = ctx;
  const sw = trim.w + 2 * (b + slug);
  const sh = trim.h + 2 * (b + slug);
  const inner = innerSide(index, ctx.rtl);
  const R = pageRects(page, trim, inner, { bleed: b, rtl: ctx.rtl });
  const blank = !page.text && !page.image && !page.color;
  const cls = page.image ? ctx.images.classes.get(page.image) : '';
  let pic = '';
  if (R.pic && (page.image || R.layout === 'split')) {
    const label = page.alt ? ` role="img" aria-label="${esc(page.alt)}"` : ' aria-hidden="true"';
    pic = `<div class="pic ${cls || 'noimg'}${R.layout === 'vignette' ? ' vig' : ''}"${label} style="${box(R.pic)}"></div>`;
  }
  const text = R.text
    ? `<div class="text t-${R.layout} at-${page.at || 'bottom'}" data-zone="page" style="${box(R.text)}"><div class="t">${storyHtml(page.text)}</div></div>`
    : '';
  const bg = page.color ? `background:${esc(page.color)};` : '';
  return `<section class="sheet zoomme theme-${theme.id} lay-${R.layout}${blank ? ' is-blank' : ''}" id="p${index}" data-w="${sw}" data-page="${index}" data-inner="${inner}" data-tw="${trim.w}" data-th="${trim.h}" data-safe="${SAFE}" data-gutter="${GUTTER}" style="width:${mm(sw)};height:${mm(sh)};--fs:${ctx.fs}">
<div class="bleedbox" style="left:${mm(slug)};top:${mm(slug)};width:${mm(trim.w + 2 * b)};height:${mm(trim.h + 2 * b)};${bg}"><div class="trim" style="left:${mm(b)};top:${mm(b)};width:${mm(trim.w)};height:${mm(trim.h)}">${pic}${text}</div></div>
${marks(slug + b, slug + b, trim.w, trim.h, sw, sh, slug, b)}</section>`;
}

function ageLine(ctx) {
  const { doc } = ctx;
  const label = AGE_LABEL[ctx.lang.toLowerCase().split('-')[0]] || AGE_LABEL.en;
  const parts = [];
  if (doc.age) parts.push(`${esc(label)} <bdi dir="ltr">${esc(doc.age)}</bdi>`);
  if (doc.illustrator) parts.push(esc(doc.illustrator));
  return parts.join(' · ');
}

/** The cover wrap. */
function coverSheet(ctx, print) {
  const b = print ? ctx.bleed : 0;
  const slug = print && ctx.marks ? SLUG : 0;
  const { trim, theme, doc, spine } = ctx;
  const Z = coverRects(trim, spine, ctx.rtl);
  const g = Z.g;
  const sw = g.W + 2 * (b + slug);
  const sh = g.H + 2 * (b + slug);
  const color = doc.cover?.color ? `background:${esc(doc.cover.color)};` : '';
  const img = doc.cover?.image ? ctx.images.classes.get(doc.cover.image) : '';
  const frontX = ctx.rtl ? -b : g.front.x;
  const front = `<div class="pic cv-art ${img || 'noimg'}" role="img" aria-label="${esc(`Cover of ${doc.title}`)}" style="${box({ x: frontX, y: -b, w: trim.w + b, h: g.H + 2 * b })}"></div>`;
  const spineBox = `<div class="spine" style="${box({ x: g.spineX, y: -b, w: spine, h: g.H + 2 * b })}"></div>`;
  const backBox = `<div class="back" style="${box({ x: ctx.rtl ? g.back.x : -b, y: -b, w: trim.w + b, h: g.H + 2 * b })}"></div>`;
  const t = (name, zone, r, inner) => `<div class="text ${name}" data-zone="${zone}" style="${box(r)}"><div class="t">${inner}</div></div>`;
  const sub = doc.subtitle ? `<p class="cv-sub" dir="auto">${esc(doc.subtitle)}</p>` : '';
  const texts = [
    t('cv-title', 'front', Z.title, `<h1 dir="auto">${esc(doc.title)}</h1>${sub}`),
    t('cv-author', 'front', Z.author, `<p dir="auto">${esc(doc.author)}</p>`),
    doc.cover?.blurb ? t('cv-blurb', 'back', Z.blurb, storyHtml(doc.cover.blurb)) : '',
    ageLine(ctx) ? t('cv-age', 'back', Z.age, `<p dir="auto">${ageLine(ctx)}</p>`) : '',
    Z.spineText
      ? t('cv-spine', 'spine', Z.spineText, `<p dir="auto">${esc(doc.title)}<span> · ${esc(doc.author)}</span></p>`)
      : '',
  ].join('');
  return `<section class="sheet zoomme cover theme-${theme.id}" id="cover" data-w="${sw}" data-tw="${g.W}" data-th="${g.H}" data-spine="${spine}" data-spine-x="${g.spineX}" data-hinge="${HINGE}" data-safe="${SAFE}" style="width:${mm(sw)};height:${mm(sh)};--fs:${ctx.fs}">
<div class="bleedbox" style="left:${mm(slug)};top:${mm(slug)};width:${mm(g.W + 2 * b)};height:${mm(g.H + 2 * b)};${color}"><div class="trim" style="left:${mm(b)};top:${mm(b)};width:${mm(g.W)};height:${mm(g.H)}">${backBox}${front}${spineBox}${texts}</div></div>
${marks(slug + b, slug + b, g.W, g.H, sw, sh, slug, b, [g.spineX, g.spineX + spine])}</section>`;
}

/** One cover face (front or back) cut out of the wrap, for the screen. */
function coverFace(ctx, face) {
  const g = coverGeometry(ctx.trim, ctx.spine, ctx.rtl);
  const x = face === 'front' ? g.front.x : g.back.x;
  return `<div class="clip zoomme" data-w="${ctx.trim.w}" style="width:${mm(ctx.trim.w)};height:${mm(ctx.trim.h)}"><div style="position:absolute;left:${mm(-x)};top:0">${coverSheet(ctx, false).replace('sheet zoomme cover', 'sheet cover')}</div></div>`;
}

function spreadList(ctx) {
  const n = ctx.pages.length;
  const out = [];
  const w = ctx.trim.w;
  const blank = `<div class="sheet blank-side" style="width:${mm(w)};height:${mm(ctx.trim.h)}"></div>`;
  const pages = [];
  for (let i = 0; i <= n; i += 2) pages.push([i === 0 ? null : i, i + 1 > n ? null : i + 1]);
  for (const [even, odd] of pages) {
    const sheetOf = (i) => (i ? pageSheet(ctx, ctx.pages[i - 1], i, false).replace('sheet zoomme', 'sheet') : blank);
    const pair = ctx.rtl ? [odd, even] : [even, odd];
    out.push(`<div class="spread zoomme theme-${ctx.theme.id}" data-w="${2 * w}" data-spread="${even ?? 0}">${pair.map(sheetOf).join('')}</div>`);
  }
  return out;
}

function document_({ ctx, themes, body, title, partName }) {
  return `<!doctype html>
<html lang="${esc(ctx.lang)}" dir="${ctx.rtl ? 'rtl' : 'ltr'}" data-fit="pending" data-part="${partName}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
${fontLink(themes)}
<style>
@page{size:${mm(ctx.pageSize.w)} ${mm(ctx.pageSize.h)};margin:0}
${BASE_CSS}
${themes.map((t) => t.css).join('\n')}
${ctx.images.css}
/* Joined scripts: a heavy outline fills the joins and clips the letter shapes. Keep the theme's stroke colour, thin the stroke. */
.cv-title :is(h1,.cv-sub):is(:lang(ar),:lang(fa),:lang(ur),:lang(he),:dir(rtl)){-webkit-text-stroke-width:.1em;text-shadow:none}
</style>
</head>
<body>
${body}
<script>${SCRIPT}</script>
</body>
</html>
`;
}

const webfontsOff = (html, on) => (on ? html : html.replace(/<link rel="(preconnect|stylesheet)"[^>]*>\n?/g, ''));

/** Print-ready interior: one sheet per page, with bleed and trim marks. */
export function renderInterior(doc, o = {}) {
  const ctx = makeCtx(doc, o);
  const slug = ctx.marks ? SLUG : 0;
  ctx.pageSize = { w: ctx.trim.w + 2 * (ctx.bleed + slug), h: ctx.trim.h + 2 * (ctx.bleed + slug) };
  const body = ctx.pages.map((p, i) => pageSheet(ctx, p, i + 1, true)).join('\n');
  return webfontsOff(document_({ ctx, themes: [ctx.theme], body, title: `${doc.title}: interior`, partName: 'interior' }), o.webfonts !== false);
}

/** Cover wrap: back, spine and front, with bleed, trim marks and fold marks. */
export function renderCover(doc, o = {}) {
  const ctx = makeCtx(doc, o);
  const slug = ctx.marks ? SLUG : 0;
  ctx.pageSize = { w: 2 * ctx.trim.w + ctx.spine + 2 * (ctx.bleed + slug), h: ctx.trim.h + 2 * (ctx.bleed + slug) };
  return webfontsOff(document_({ ctx, themes: [ctx.theme], body: coverSheet(ctx, true), title: `${doc.title}: cover`, partName: 'cover' }), o.webfonts !== false);
}

/** Screen view: the front cover, every spread, and the back cover. */
export function renderReading(doc, o = {}) {
  const ctx = makeCtx(doc, o);
  ctx.pageSize = { w: ctx.trim.w, h: ctx.trim.h };
  const body = [coverFace(ctx, 'front'), ...spreadList(ctx), coverFace(ctx, 'back')].join('\n');
  return webfontsOff(document_({ ctx, themes: [ctx.theme], body, title: doc.title, partName: 'reading' }), o.webfonts !== false);
}

/** The same book in several themes side by side: the cover and the first spread of each. */
export function renderPreview(doc, { themes = THEME_IDS.slice(0, 3), ...o } = {}) {
  const list = themes.map(pickTheme);
  let first;
  const figs = list.map((t) => {
    const ctx = makeCtx(doc, { ...o, theme: t.id });
    first ||= ctx;
    const w = 3 * ctx.trim.w + 12;
    const spread = spreadList(ctx)[1] || '';
    return `<figure class="preview"><div class="row zoomme" data-w="${w}">${coverFace(ctx, 'front').replace(' zoomme', '')}${spread.replace(' zoomme', '')}</div><figcaption>${esc(t.id)} <span>· ${esc(t.label)}</span></figcaption></figure>`;
  });
  first.pageSize = { w: first.trim.w, h: first.trim.h };
  return webfontsOff(document_({ ctx: first, themes: list, body: figs.join('\n'), title: `${doc.title}: themes`, partName: 'preview' }), o.webfonts !== false);
}

/** All three parts, by name. */
export function renderBook(doc, o = {}) {
  return { interior: renderInterior(doc, o), cover: renderCover(doc, o), reading: renderReading(doc, o) };
}
