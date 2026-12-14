// Trim sizes and paper stocks. All numbers are millimetres.

export const TRIMS = {
  '8x8': { w: 203.2, h: 203.2, label: '8 x 8 in' },
  '8.5x8.5': { w: 215.9, h: 215.9, label: '8.5 x 8.5 in' },
  '10x8': { w: 254, h: 203.2, label: '10 x 8 in' },
  a4l: { w: 297, h: 210, label: 'A4 landscape' },
};
export const TRIM_IDS = Object.keys(TRIMS);
export const DEFAULT_TRIM = '8x8';

// Paper thickness per page (one leaf side), in mm. These are typical print-on-demand
// values (0.002252, 0.0025 and 0.002347 in). Check them against your printer.
export const STOCKS = {
  white: { mm: 0.0572, label: 'White paper' },
  cream: { mm: 0.0635, label: 'Cream paper' },
  premium: { mm: 0.0596, label: 'Premium colour paper' },
};
export const STOCK_IDS = Object.keys(STOCKS);
export const DEFAULT_STOCK = 'cream';

export const DEFAULT_BLEED = 3;
export const MAX_BLEED = 10;
