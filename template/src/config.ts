import type {ThemeName} from './themes';

/**
 * Pick the look of the whole edit here.
 *
 * tactical | midnight | stadium | inferno | acidlab | mono | royal | arctic
 *
 * Every component reads its colours, border weight, shadow, grain and texture from the
 * active theme, so one line restyles the entire video.
 */
export const ACTIVE_THEME: ThemeName = 'tactical';

/** Surface preset: 'soft' uses centered frosted frames (A-10 standard); 'brutal' uses hard 0px borders. */
export type SurfaceMode = 'soft' | 'brutal';
export const SURFACE_MODE: SurfaceMode = 'soft';

/** Slate tag drawn top-left by Chrome.tsx. Set it to the subject of the video. */
export const SLATE_TAG = 'YOUR SUBJECT HERE';

/** Small label under the bottom hairline (brutal mode). Set it to your channel or topic line. */
export const FOOTER_TAG = 'YOUR CHANNEL // TOPIC';
