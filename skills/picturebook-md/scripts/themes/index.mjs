// Theme registry. To add a theme: copy a theme file, give it a new id,
// import it here, and add the id to the "theme" enum in both schema files.

import meadow from './meadow.mjs';
import storybook from './storybook.mjs';
import crayon from './crayon.mjs';
import bedtime from './bedtime.mjs';
import paperboard from './paperboard.mjs';

export const THEMES = Object.fromEntries([meadow, storybook, crayon, bedtime, paperboard].map((t) => [t.id, t]));
export const THEME_IDS = Object.keys(THEMES);
export const DEFAULT_THEME = 'meadow';
