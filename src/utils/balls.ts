import type { LavaLampBall } from '../types.js';

/** The balls drawn when the `balls` prop is left out. */
export const DEFAULT_BALLS: readonly LavaLampBall[] = [{ color: 'indianred' }, { color: 'skyblue' }, { color: 'teal' }];

/** The width of a 2D blob, in pixels, when the ball has no `size`: between 100 and 300, varied by its index. */
export const getDefaultSize2D = (index: number): number => Math.round(Math.abs(Math.cos(index)) * 200) + 100;
