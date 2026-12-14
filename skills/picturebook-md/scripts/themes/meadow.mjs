// Meadow: a sunny, soft children's book. Round, chunky headline lettering over sky,
// friendly literacy-style text on cream cards, orange as the one bright accent.

const INK = '#5b3523';
const CREAM = '#fff6e5';
const ORANGE = '#ef8a2b';
const SKY = '#bfe3f2';

export default {
  id: 'meadow',
  label: 'Meadow',
  mood: 'Sunny and soft: chunky round lettering, cream caption cards, sky blue and fox orange.',
  fonts: ['Baloo+2:wght@500..800', 'Andika:ital,wght@0,400;0,700;1,400'],
  css: `
.theme-meadow{--paper:${CREAM};--ink:${INK};--accent:${ORANGE};--soft:#cfe8d8;--cover:${SKY};color:${INK}}
.theme-meadow .text{font-family:"Andika","Baloo 2","Noto Naskh Arabic","Noto Sans JP",system-ui,sans-serif;line-height:1.42;color:${INK}}
.theme-meadow .t-over .t,.theme-meadow .t-full .t{background:rgba(255,246,229,.94);border:.5mm solid rgba(239,138,43,.45);border-radius:1em;padding:.5em .9em;box-shadow:0 .25em .7em rgba(91,53,35,.2);text-align:center}
.theme-meadow .t-split{text-align:start;font-size:1.4em;line-height:1.45}
.theme-meadow .t-vignette{font-size:1.3em}
.theme-meadow .vig{border-radius:42% 58% 50% 50% / 46% 44% 56% 54%;border:1.2mm solid #fff;box-shadow:0 1.2mm 4mm rgba(91,53,35,.22)}
.theme-meadow .cv-title h1{font-family:"Baloo 2","Noto Sans Arabic",system-ui,sans-serif;font-weight:800;font-size:3.3em;line-height:.96;color:${INK};-webkit-text-stroke:.28em ${CREAM};paint-order:stroke fill;letter-spacing:-.005em}
.theme-meadow .cv-sub{font-family:"Baloo 2",sans-serif;font-weight:600;font-size:1.25em;margin-top:.35em;color:${INK};-webkit-text-stroke:.3em ${CREAM};paint-order:stroke fill}
.theme-meadow .cv-author{font-family:"Baloo 2",sans-serif;font-weight:700;font-size:1.35em;align-items:flex-end;justify-content:center}
.theme-meadow .cv-author p{display:inline-block;background:${INK};color:${CREAM};padding:.12em 1em .02em;border-radius:2em}
.theme-meadow .cv-author .t{width:auto;margin:0 auto}
.theme-meadow .back{background:${CREAM} radial-gradient(rgba(239,138,43,.22) .25mm,transparent .3mm) 0 0/5mm 5mm}
.theme-meadow .spine{background:${ORANGE}}
.theme-meadow .cv-blurb{font-family:"Andika",sans-serif;font-size:1.2em;line-height:1.45;color:${INK}}
.theme-meadow .cv-age{font-family:"Baloo 2",sans-serif;font-weight:700;font-size:.95em;color:${ORANGE}}
.theme-meadow .cv-spine{font-family:"Baloo 2",sans-serif;font-weight:700;color:#fff;font-size:.9em}
`,
};
