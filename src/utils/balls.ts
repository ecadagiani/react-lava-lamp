import type { LavaLampBall } from '../types.js';

/** The balls drawn when the `balls` prop is left out. */
export const DEFAULT_BALLS: readonly LavaLampBall[] = [{ color: 'indianred' }, { color: 'skyblue' }, { color: 'teal' }];

/** The 3D defaults of a ball: its strength is also its size in the movement maths. */
export const DEFAULT_STRENGTH = 0.4;
export const DEFAULT_SUBTRACT = 15;

/** The width of a 2D blob, in pixels, when the ball has no `size`: between 100 and 300, varied by its index. */
export const getDefaultSize2D = (index: number): number => Math.round(Math.abs(Math.cos(index)) * 200) + 100;
