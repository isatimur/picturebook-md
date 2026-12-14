// Crayon: loud, wobbly and hand-made. Bubbly lettering, thick ink outlines,
// sticker-style caption boxes with hard shadows, sunshine yellow.

const INK = '#232a3b';
const RED = '#e8473a';
const YELLOW = '#ffd23f';

export default {
  id: 'crayon',
  label: 'Crayon',
  mood: 'Loud and hand-made: bubbly lettering, ink outlines, sticker captions with hard shadows.',
  fonts: ['Chewy', 'Patrick+Hand'],
  css: `
.theme-crayon{--paper:#fffdf6;--ink:${INK};--accent:${RED};--soft:#ffe9a8;--cover:${YELLOW};color:${INK}}
.theme-crayon .text{font-family:"Patrick Hand","Chewy","Noto Naskh Arabic","Noto Sans JP",system-ui,sans-serif;font-size:1.14em;line-height:1.28;color:${INK}}
.theme-crayon .t-over .t,.theme-crayon .t-full .t{background:#fff;border:.8mm solid ${INK};border-radius:1.1em .5em 1.2em .6em / .6em 1.1em .5em 1.2em;padding:.4em .9em;box-shadow:1.4mm 1.5mm 0 ${INK};text-align:center}
.theme-crayon .t-split{text-align:start;font-size:1.55em;line-height:1.28}
.theme-crayon .t-vignette{font-size:1.5em}
.theme-crayon .vig{border-radius:6% 14% 8% 12% / 10% 6% 12% 8%;border:1mm solid ${INK};box-shadow:2.4mm 2.4mm 0 ${RED}}
.theme-crayon .cv-title h1{font-family:"Chewy","Noto Sans Arabic",system-ui,sans-serif;font-weight:400;font-size:3.5em;line-height:.98;color:${RED};-webkit-text-stroke:.3em ${INK};paint-order:stroke fill;text-shadow:.06em .07em 0 ${INK}}
.theme-crayon .cv-sub{font-family:"Patrick Hand",sans-serif;font-size:1.5em;margin-top:.3em;color:${INK};-webkit-text-stroke:.3em #fff;paint-order:stroke fill}
.theme-crayon .cv-author{font-family:"Chewy",sans-serif;font-size:1.5em;align-items:flex-end;justify-content:center}
.theme-crayon .cv-author p{display:inline-block;background:#fff;color:${INK};border:.7mm solid ${INK};border-radius:1em .4em 1em .5em;padding:.05em .9em;box-shadow:1.2mm 1.2mm 0 ${INK}}
.theme-crayon .cv-author .t{width:auto;margin:0 auto}
.theme-crayon .back{background:${YELLOW} repeating-linear-gradient(-45deg,transparent 0 5mm,rgba(255,255,255,.28) 5mm 10mm)}
.theme-crayon .spine{background:${RED};border-inline:.8mm solid ${INK}}
.theme-crayon .cv-blurb{font-family:"Patrick Hand",sans-serif;font-size:1.25em;line-height:1.3;color:${INK};background:#fff;border:.7mm solid ${INK};border-radius:.8em;padding:.5em .8em;box-shadow:1.2mm 1.2mm 0 ${INK};align-items:center}
.theme-crayon .cv-age{font-family:"Chewy",sans-serif;font-size:1.2em;color:${INK}}
.theme-crayon .cv-spine{font-family:"Chewy",sans-serif;color:#fff;font-size:1em}
`,
};
