// Page and cover geometry, in millimetres. The renderer places every text box with
// these numbers, and the tests check them: text stays inside the safe zone and
// never sits on the gutter (the strip next to the binding).

import { STOCKS } from './papers.mjs';

export const SAFE = 10; // text keeps this far from the top, bottom and outer edge
export const GUTTER = 16; // text keeps this far from the binding edge
export const SLUG = 7; // room outside the bleed for trim marks
export const HINGE = 8; // cover text keeps this far from the spine folds
export const SPINE_TEXT_MIN = 6; // narrower spines carry no text
const BAND_GAP = 6;

/** Print-on-demand books need an even page count: a lone leaf has a blank back. */
export const evenPages = (n) => (n % 2 ? n + 1 : n);

/** Spine width in mm: even page count times paper thickness, to 0.01 mm. */
export function spineWidth(pageCount, stock) {
  const s = STOCKS[stock];
  if (!s) throw new Error(`unknown paper stock "${stock}"; use one of: ${Object.keys(STOCKS).join(', ')}`);
  return Math.round(evenPages(pageCount) * s.mm * 100) / 100;
}

/** Which edge of page `index` (1 based) is the binding: 'left' or 'right'. */
export function innerSide(index, rtl) {
  return (index % 2 === 1) !== !!rtl ? 'left' : 'right';
}

/** The safe zone of one page, relative to the trim box. */
export function safeBox(trim, inner) {
  return {
    x0: inner === 'left' ? GUTTER : SAFE,
    x1: trim.w - (inner === 'left' ? SAFE : GUTTER),
    y0: SAFE,
    y1: trim.h - SAFE,
  };
}

const rect = (x, y, w, h) => ({ x, y, w, h });

/** The layout a page gets when the author names none. */
export function layoutOf(page) {
  if (page.layout) return page.layout;
  if (page.text) return page.image ? 'over' : 'vignette';
  return 'full';
}

/**
 * Where the picture and the text go on one page. Rects are relative to the trim box.
 * The picture may reach into the bleed; the text never leaves the safe zone.
 */
export function pageRects(page, trim, inner, { bleed = 0, rtl = false } = {}) {
  const sb = safeBox(trim, inner);
  const W = sb.x1 - sb.x0;
  const H = sb.y1 - sb.y0;
  const layout = layoutOf(page);
  const hasText = !!(page.text && page.text.trim());
  const full = rect(-bleed, -bleed, trim.w + 2 * bleed, trim.h + 2 * bleed);
  const at = page.at || 'bottom';
  if (layout === 'full') {
    const h = H * 0.3;
    return { layout, pic: full, text: hasText ? rect(sb.x0, sb.y1 - h, W, h) : null };
  }
  if (layout === 'over') {
    const h = H * 0.32;
    const y = at === 'top' ? sb.y0 : at === 'middle' ? sb.y0 + (H - h) / 2 : sb.y1 - h;
    return { layout, pic: full, text: hasText ? rect(sb.x0, y, W, h) : null };
  }
  if (layout === 'split') {
    const side = page.side || (rtl ? 'right' : 'left');
    const mid = trim.w / 2;
    if (side === 'left') {
      const x0 = Math.max(sb.x0, mid + BAND_GAP);
      return { layout, pic: rect(-bleed, -bleed, mid + bleed, trim.h + 2 * bleed), text: hasText ? rect(x0, sb.y0, sb.x1 - x0, H) : null };
    }
    const x1 = Math.min(sb.x1, mid - BAND_GAP);
    return { layout, pic: rect(mid, -bleed, mid + bleed, trim.h + 2 * bleed), text: hasText ? rect(sb.x0, sb.y0, x1 - sb.x0, H) : null };
  }
  // vignette: a picture floating on the paper, text below it
  const picH = H * 0.6;
  const picW = Math.min(W, picH * 1.25);
  const pic = page.image ? rect(sb.x0 + (W - picW) / 2, sb.y0, picW, picH) : null;
  const text = hasText ? (pic ? rect(sb.x0, sb.y0 + picH + BAND_GAP, W, H - picH - BAND_GAP) : rect(sb.x0, sb.y0, W, H)) : null;
  return { layout, pic, text };
}

/** The cover wrap: back, spine and front side by side, relative to the trim box. */
export function coverGeometry(trim, spine, rtl = false) {
  const frontX = rtl ? 0 : trim.w + spine;
  const backX = rtl ? trim.w + spine : 0;
  return { W: 2 * trim.w + spine, H: trim.h, spine, spineX: rtl ? trim.w : trim.w, front: rect(frontX, 0, trim.w, trim.h), back: rect(backX, 0, trim.w, trim.h) };
}

/** Text boxes on the cover, relative to the wrap's trim box. */
export function coverRects(trim, spine, rtl = false) {
  const g = coverGeometry(trim, spine, rtl);
  const frontHinge = rtl ? 'right' : 'left';
  const fx0 = g.front.x + (frontHinge === 'left' ? HINGE : SAFE);
  const fx1 = g.front.x + trim.w - (frontHinge === 'left' ? SAFE : HINGE);
  const bx0 = g.back.x + (frontHinge === 'left' ? SAFE : HINGE);
  const bx1 = g.back.x + trim.w - (frontHinge === 'left' ? HINGE : SAFE);
  const H = trim.h - 2 * SAFE;
  const barcode = { w: 52, h: 34 }; // keep-clear zone for the printer's barcode
  return {
    g,
    title: rect(fx0, SAFE, fx1 - fx0, H * 0.4),
    author: rect(fx0, trim.h - SAFE - H * 0.12, fx1 - fx0, H * 0.12),
    blurb: rect(bx0, SAFE, bx1 - bx0, H * 0.5),
    age: rect(bx0, SAFE + H * 0.54, bx1 - bx0, H * 0.1),
    barcode: rect(bx1 - barcode.w, trim.h - SAFE - barcode.h, barcode.w, barcode.h),
    spineText: spine >= SPINE_TEXT_MIN ? rect(g.spineX + 1, 20, spine - 2, trim.h - 40) : null,
  };
}
