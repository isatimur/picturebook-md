// Validate a picture-book document. Zero dependencies: this mirrors
// schema/picturebook-md.schema.json, and test/engine.test.mjs keeps the two in step.

import { THEME_IDS } from '../themes/index.mjs';
import { TRIM_IDS, STOCK_IDS, MAX_BLEED } from './papers.mjs';
import { charCount } from './text.mjs';

export const LIMITS = { title: 80, subtitle: 90, author: 60, illustrator: 60, blurb: 420, text: 320, alt: 160 };
export const LAYOUTS = ['full', 'split', 'over', 'vignette'];
export const SIDES = ['left', 'right'];
export const AT = ['top', 'middle', 'bottom'];
export const MAX_PAGES = 200;
export const REQUIRED = ['title', 'author', 'pages'];
const FIELDS = ['$schema', 'title', 'subtitle', 'author', 'illustrator', 'age', 'lang', 'theme', 'trim', 'bleed', 'paper', 'cover', 'pages'];
const COVER_FIELDS = ['image', 'color', 'blurb'];
const PAGE_FIELDS = ['text', 'image', 'alt', 'color', 'layout', 'side', 'at'];
export const AGE = /^\d{1,2}(-\d{1,2}|\+)$/;
export const LANG = /^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/;
export const COLOR = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
export const IMAGE = /^[^\0]{1,200}\.(svg|png|jpe?g|webp)$/i;
const LONG_TEXT = 200;
const MIN_PAGES = 24;

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);

function checkText(errors, where, obj, key, max) {
  if (obj[key] === undefined) return;
  if (typeof obj[key] !== 'string') return void errors.push(`${where}"${key}" must be text`);
  if (charCount(obj[key]) > max) errors.push(`${where}"${key}" has ${charCount(obj[key])} characters; the limit is ${max}`);
}

function checkImageAndColor(errors, where, obj) {
  if (obj.image !== undefined && (typeof obj.image !== 'string' || !IMAGE.test(obj.image))) {
    errors.push(`${where}"image" must be a file path ending in .svg, .png, .jpg or .webp`);
  }
  if (obj.color !== undefined && (typeof obj.color !== 'string' || !COLOR.test(obj.color))) {
    errors.push(`${where}"color" must be a hex colour such as #f6e7c8`);
  }
}

/** Check a document. Returns { errors, warnings }; errors block rendering. */
export function validate(doc) {
  const errors = [];
  const warnings = [];
  if (!isObj(doc)) return { errors: ['the file must hold one JSON object'], warnings };
  for (const key of Object.keys(doc)) {
    if (!FIELDS.includes(key)) errors.push(`unknown field "${key}" (allowed: ${FIELDS.slice(1).join(', ')})`);
  }
  for (const key of ['title', 'author']) {
    if (typeof doc[key] !== 'string' || doc[key].trim() === '') errors.push(`"${key}" is required and must be non-empty text`);
  }
  for (const key of ['$schema', 'subtitle', 'illustrator', 'age', 'lang', 'theme', 'trim', 'paper']) {
    if (doc[key] !== undefined && typeof doc[key] !== 'string') errors.push(`"${key}" must be text`);
  }
  for (const key of ['title', 'subtitle', 'author', 'illustrator']) checkText(errors, '', doc, key, LIMITS[key]);
  if (typeof doc.age === 'string' && !AGE.test(doc.age)) errors.push(`"age" is "${doc.age}"; use a band such as "3-5" or "6+"`);
  if (typeof doc.theme === 'string' && !THEME_IDS.includes(doc.theme)) errors.push(`"theme" is "${doc.theme}"; use one of: ${THEME_IDS.join(', ')}`);
  if (typeof doc.trim === 'string' && !TRIM_IDS.includes(doc.trim)) errors.push(`"trim" is "${doc.trim}"; use one of: ${TRIM_IDS.join(', ')}`);
  if (typeof doc.paper === 'string' && !STOCK_IDS.includes(doc.paper)) errors.push(`"paper" is "${doc.paper}"; use one of: ${STOCK_IDS.join(', ')}`);
  if (typeof doc.lang === 'string' && !LANG.test(doc.lang)) errors.push(`"lang" is "${doc.lang}"; use a language tag such as "en", "pt-BR" or "ar"`);
  if (doc.bleed !== undefined && (typeof doc.bleed !== 'number' || !(doc.bleed >= 0 && doc.bleed <= MAX_BLEED))) {
    errors.push(`"bleed" must be a number of millimetres from 0 to ${MAX_BLEED}`);
  }

  if (doc.cover !== undefined) {
    if (!isObj(doc.cover)) errors.push('"cover" must be an object');
    else {
      for (const key of Object.keys(doc.cover)) if (!COVER_FIELDS.includes(key)) errors.push(`cover: unknown field "${key}" (allowed: ${COVER_FIELDS.join(', ')})`);
      checkText(errors, 'cover: ', doc.cover, 'blurb', LIMITS.blurb);
      checkImageAndColor(errors, 'cover: ', doc.cover);
    }
  }

  if (!Array.isArray(doc.pages) || doc.pages.length === 0) {
    errors.push('"pages" is required and must be a list with at least one page');
  } else {
    if (doc.pages.length > MAX_PAGES) errors.push(`"pages" has ${doc.pages.length} pages; the limit is ${MAX_PAGES}`);
    doc.pages.forEach((page, i) => {
      const where = `page ${i + 1}: `;
      if (!isObj(page)) return void errors.push(`${where}must be an object`);
      for (const key of Object.keys(page)) if (!PAGE_FIELDS.includes(key)) errors.push(`${where}unknown field "${key}" (allowed: ${PAGE_FIELDS.join(', ')})`);
      checkText(errors, where, page, 'text', LIMITS.text);
      checkText(errors, where, page, 'alt', LIMITS.alt);
      checkImageAndColor(errors, where, page);
      if (page.layout !== undefined && !LAYOUTS.includes(page.layout)) errors.push(`${where}"layout" is "${page.layout}"; use one of: ${LAYOUTS.join(', ')}`);
      if (page.side !== undefined && !SIDES.includes(page.side)) errors.push(`${where}"side" is "${page.side}"; use left or right`);
      if (page.at !== undefined && !AT.includes(page.at)) errors.push(`${where}"at" is "${page.at}"; use one of: ${AT.join(', ')}`);
      if (!page.text && !page.image && !page.color) warnings.push(`${where}has no text, picture or colour, so it prints blank`);
      if (page.layout === 'split' && !page.image) warnings.push(`${where}the split layout wants a picture`);
      if (typeof page.text === 'string' && charCount(page.text) > LONG_TEXT) {
        warnings.push(`${where}the text has ${charCount(page.text)} characters; picture-book text is short, and long text shrinks to fit`);
      }
    });
    if (doc.pages.length < MIN_PAGES) warnings.push(`the book has ${doc.pages.length} pages; most print-on-demand services want at least ${MIN_PAGES}`);
    if (doc.pages.length % 2) warnings.push(`the book has an odd number of pages; a blank page is added at the end`);
  }
  return { errors, warnings };
}
