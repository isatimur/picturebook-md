// Pictures. The engine reads each image file once and embeds it as a CSS data URI,
// so every output is one self-contained HTML file. A path in the document never
// reaches the HTML; only the file's bytes do, inside a data URI.

import fs from 'node:fs';
import path from 'node:path';

const MIME = { svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp' };
const MAX_BYTES = 8 * 1024 * 1024;

/** Collect every picture the document uses, in first-use order. */
export function imagePaths(doc) {
  const list = [];
  const add = (p) => typeof p === 'string' && !list.includes(p) && list.push(p);
  add(doc.cover?.image);
  for (const page of doc.pages || []) add(page.image);
  return list;
}

/** Read the pictures. Returns { classes: Map(path -> "imN"), css }. */
export function loadImages(doc, baseDir = process.cwd()) {
  const classes = new Map();
  const rules = [];
  for (const rel of imagePaths(doc)) {
    const file = path.resolve(baseDir, rel);
    let buf;
    try {
      const stat = fs.statSync(file);
      if (stat.size > MAX_BYTES) throw new Error(`${rel} is larger than ${MAX_BYTES / 1024 / 1024} MB; resize it`);
      buf = fs.readFileSync(file);
    } catch (e) {
      if (e.code === 'ENOENT') throw new Error(`cannot read picture ${rel}: no such file (paths are relative to ${baseDir})`);
      throw e;
    }
    const mime = MIME[path.extname(file).slice(1).toLowerCase()];
    const cls = `im${classes.size}`;
    classes.set(rel, cls);
    rules.push(`.${cls}{background-image:url("data:${mime};base64,${buf.toString('base64')}")}`);
  }
  return { classes, css: rules.join('\n') };
}
