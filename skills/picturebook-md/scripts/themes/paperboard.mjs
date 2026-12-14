// Paperboard: a mid-century flat-colour picture book. Chunky soft serif,
// solid teal caption blocks, mustard rules, arch-shaped pictures.

const TEAL = '#12343b';
const MUSTARD = '#e9a820';
const MINT = '#a7d3c9';
const PAPER = '#f6f1e4';

export default {
  id: 'paperboard',
  label: 'Paperboard',
  mood: 'Mid-century flat colour: chunky soft serif, solid teal caption blocks, mustard rules, arch pictures.',
  fonts: ['Young+Serif', 'Figtree:wght@400..800'],
  css: `
.theme-paperboard{--paper:${PAPER};--ink:${TEAL};--accent:${MUSTARD};--soft:${MINT};--cover:${MINT};color:${TEAL}}
.theme-paperboard .text{font-family:"Figtree","Noto Naskh Arabic","Noto Sans JP",system-ui,sans-serif;font-weight:600;line-height:1.4;color:${TEAL}}
.theme-paperboard .t-over .t,.theme-paperboard .t-full .t{background:${TEAL};color:#fbf4df;border-top:1.4mm solid ${MUSTARD};border-radius:.15em;padding:.55em 1em .6em;text-align:center}
.theme-paperboard .t-split{text-align:start;font-size:1.4em;line-height:1.45}
.theme-paperboard .t-vignette{font-size:1.3em}
.theme-paperboard .vig{border-radius:50% 50% 0 0 / 38% 38% 0 0;border:0;box-shadow:0 0 0 1.4mm ${MUSTARD}}
.theme-paperboard .cv-title h1{font-family:"Young Serif","Noto Naskh Arabic",Georgia,serif;font-weight:400;font-size:3em;line-height:1.02;color:${MUSTARD};-webkit-text-stroke:.3em ${TEAL};paint-order:stroke fill}
.theme-paperboard .cv-sub{font-family:"Figtree",sans-serif;font-weight:700;font-size:1.2em;margin-top:.4em;color:#fbf4df;-webkit-text-stroke:.3em ${TEAL};paint-order:stroke fill}
.theme-paperboard .cv-author{font-family:"Figtree",sans-serif;font-weight:800;font-size:1.15em;letter-spacing:.16em;text-transform:uppercase;align-items:flex-end;justify-content:center}
.theme-paperboard .cv-author p{display:inline-block;background:${MUSTARD};color:${TEAL};padding:.3em 1.1em;border-radius:.1em}
.theme-paperboard .cv-author .t{width:auto;margin:0 auto}
.theme-paperboard .back{background:${MINT} repeating-linear-gradient(90deg,transparent 0 11mm,rgba(18,52,59,.07) 11mm 22mm)}
.theme-paperboard .spine{background:${TEAL};border-inline:1mm solid ${MUSTARD}}
.theme-paperboard .cv-blurb{font-family:"Figtree",sans-serif;font-weight:600;font-size:1.18em;line-height:1.45;color:${TEAL}}
.theme-paperboard .cv-age{font-family:"Young Serif",serif;font-size:1em;color:${TEAL}}
.theme-paperboard .cv-spine{font-family:"Young Serif",serif;color:${MUSTARD};font-size:.9em}
`,
};
