// Storybook: an old-fashioned fairy-tale volume. Soft-serif lettering, parchment pages,
// gold double rules, midnight blue covers.

const INK = '#2b2340';
const PARCH = '#f4ead2';
const GOLD = '#b8862f';
const NAVY = '#23305e';

export default {
  id: 'storybook',
  label: 'Storybook',
  mood: 'Fairy-tale volume: soft serif lettering, parchment, gold double rules, midnight blue.',
  fonts: ['Fraunces:ital,opsz,wght@0,9..144,500..900;1,9..144,400..700', 'Newsreader:ital,opsz,wght@0,6..72,400..700;1,6..72,400..700'],
  css: `
.theme-storybook{--paper:${PARCH};--ink:${INK};--accent:${GOLD};--soft:#e4d6b4;--cover:${NAVY};color:${INK}}
.theme-storybook .text{font-family:"Newsreader","Iowan Old Style",Georgia,"Noto Naskh Arabic","Noto Serif JP",serif;font-style:italic;font-weight:500;line-height:1.38;color:${INK}}
.theme-storybook .t-over .t,.theme-storybook .t-full .t{background:rgba(244,234,210,.96);border:.45mm solid ${GOLD};outline:.3mm solid ${GOLD};outline-offset:-1.5mm;border-radius:.35em;padding:.65em 1.15em;box-shadow:0 .3em .9em rgba(30,25,60,.28);text-align:center}
.theme-storybook .t-split{text-align:start;font-size:1.42em;line-height:1.45}
.theme-storybook .t-vignette{font-size:1.34em}
.theme-storybook .vig{border-radius:50%;border:.9mm solid ${GOLD};outline:.35mm solid ${GOLD};outline-offset:1.2mm;box-shadow:0 1.2mm 4mm rgba(30,25,60,.3)}
.theme-storybook .cv-title h1{font-family:"Fraunces","Noto Naskh Arabic",Georgia,serif;font-weight:800;font-size:2.9em;line-height:1.02;color:#f9e9b6;-webkit-text-stroke:.3em ${NAVY};paint-order:stroke fill;font-style:normal}
.theme-storybook .cv-sub{font-family:"Newsreader",Georgia,serif;font-style:italic;font-size:1.3em;margin-top:.4em;color:#f9e9b6;-webkit-text-stroke:.3em ${NAVY};paint-order:stroke fill}
.theme-storybook .cv-author{font-family:"Fraunces",Georgia,serif;font-weight:600;font-size:1.3em;letter-spacing:.14em;text-transform:uppercase;align-items:flex-end;justify-content:center}
.theme-storybook .cv-author p{display:inline-block;color:#f9e9b6;background:${NAVY};border:.4mm solid ${GOLD};padding:.2em 1em;border-radius:.2em}
.theme-storybook .cv-author .t{width:auto;margin:0 auto}
.theme-storybook .back{background:${NAVY} radial-gradient(rgba(184,134,47,.5) .25mm,transparent .3mm) 0 0/6mm 6mm}
.theme-storybook .spine{background:${NAVY};border-inline:.5mm solid ${GOLD}}
.theme-storybook .cv-blurb{font-family:"Newsreader",Georgia,serif;font-style:italic;font-size:1.25em;line-height:1.45;color:#f4ead2}
.theme-storybook .cv-age{font-family:"Fraunces",Georgia,serif;font-weight:600;font-size:.85em;letter-spacing:.14em;text-transform:uppercase;color:${GOLD}}
.theme-storybook .cv-spine{font-family:"Fraunces",Georgia,serif;font-weight:700;color:#f9e9b6;font-size:.85em}
`,
};
