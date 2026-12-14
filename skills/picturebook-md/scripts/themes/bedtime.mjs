// Bedtime: a night-time book. Deep indigo pages, moon-yellow accents,
// round gentle lettering, glowing circle pictures.

const NIGHT = '#1d2447';
const CREAM = '#fdf3d0';
const MOON = '#f6c85f';

export default {
  id: 'bedtime',
  label: 'Bedtime',
  mood: 'Night and quiet: indigo pages, moon-yellow accents, rounded gentle lettering, glowing circles.',
  fonts: ['Comfortaa:wght@500..700', 'Quicksand:wght@500..700'],
  css: `
.theme-bedtime{--paper:${NIGHT};--ink:${CREAM};--accent:${MOON};--soft:#2f3a73;--cover:#141a3d;color:${CREAM}}
.theme-bedtime .text{font-family:"Quicksand","Comfortaa","Noto Naskh Arabic","Noto Sans JP",system-ui,sans-serif;font-weight:600;line-height:1.5;color:${CREAM}}
.theme-bedtime .t-over .t,.theme-bedtime .t-full .t{background:rgba(20,26,61,.9);border:.35mm solid rgba(246,200,95,.65);border-radius:1.2em;padding:.55em 1em;box-shadow:0 0 1.2em rgba(246,200,95,.28);text-align:center}
.theme-bedtime .t-split{text-align:start;font-size:1.4em;line-height:1.5}
.theme-bedtime .t-vignette{font-size:1.3em}
.theme-bedtime .vig{border-radius:50%;border:.6mm solid ${MOON};box-shadow:0 0 7mm rgba(246,200,95,.5)}
.theme-bedtime .cv-title h1{font-family:"Comfortaa","Noto Sans Arabic",system-ui,sans-serif;font-weight:700;font-size:2.8em;line-height:1.05;color:${CREAM};-webkit-text-stroke:.32em ${NIGHT};paint-order:stroke fill}
.theme-bedtime .cv-sub{font-family:"Quicksand",sans-serif;font-weight:600;font-size:1.25em;margin-top:.4em;color:${MOON};-webkit-text-stroke:.32em ${NIGHT};paint-order:stroke fill}
.theme-bedtime .cv-author{font-family:"Comfortaa",sans-serif;font-weight:700;font-size:1.25em;letter-spacing:.06em;align-items:flex-end;justify-content:center}
.theme-bedtime .cv-author p{display:inline-block;background:${NIGHT};color:${MOON};border:.4mm solid ${MOON};padding:.2em 1em;border-radius:2em}
.theme-bedtime .cv-author .t{width:auto;margin:0 auto}
.theme-bedtime .back{background:${NIGHT} radial-gradient(rgba(253,243,208,.55) .3mm,transparent .4mm) 0 0/9mm 9mm}
.theme-bedtime .spine{background:#141a3d;border-inline:.4mm solid ${MOON}}
.theme-bedtime .cv-blurb{font-family:"Quicksand",sans-serif;font-weight:600;font-size:1.18em;line-height:1.5;color:${CREAM}}
.theme-bedtime .cv-age{font-family:"Comfortaa",sans-serif;font-weight:700;font-size:.9em;color:${MOON}}
.theme-bedtime .cv-spine{font-family:"Comfortaa",sans-serif;font-weight:700;color:${MOON};font-size:.85em}
`,
};
