import type { MovementOptions } from './metaBallMovement.js';

/**
 * How the balls of the 3D scene move by default: in a box of about 1.7 × 1.2 × 1.45 units around the origin, which
 * the camera frames. They may leave it a little (`clampToEdges: false`): the edges push them back.
 */
export const DEFAULT_MOVEMENT_3D: Readonly<MovementOptions> = Object.freeze({
  bounceForce: 0.01,
  bounceThreshold: -0.75,
  center: { x: 0, y: 0, z: 0 },
  centeringForce: 0.001,
  clampToEdges: false,
  directionChangeThreshold: 0.75,
  directionSmoothingFactor: 0.3,
  edgeDistanceThreshold: 0.15,
  edgeRepulsionForce: 0.05,
  edges: {
    x: { max: 0.85, min: -0.85 },
    y: { max: 0.6, min: -0.6 },
    z: { max: 0.6, min: -0.85 },
  },
  noiseScale: 0.005,
  speed: 0.001,
});

/**
 * How the blobs of the 2D lamp move by default: in the [0, 1] square of the container (the fraction of its width and
 * height), 100 steps a second.
 */
export const DEFAULT_MOVEMENT_2D: Readonly<MovementOptions> = Object.freeze({
  bounceForce: 1,
  bounceThreshold: 0.25,
  center: { x: 0.5, y: 0.5, z: 0.5 },
  centeringForce: 0.000002,
  clampToEdges: false,
  directionChangeThreshold: 0.75,
  directionSmoothingFactor: 0.3,
  edgeDistanceThreshold: 0.05,
  edgeRepulsionForce: 0.01,
  edges: {
    x: { max: 1, min: 0 },
    y: { max: 1, min: 0 },
    z: { max: 1, min: 0 },
  },
  noiseScale: 0,
  speed: 0.0002,
});

/** Options as a prop takes them: each one optional, and undefined stands for its default. */
export type Overrides<T> = { [K in keyof T]?: T[K] | undefined };

/**
 * The options: the overrides, and the defaults for the keys they leave out or set to undefined.
 * Shallow, like lodash's `defaults`: an object option (such as `edges` or `center`) is replaced as a whole.
 */
export function withDefaults<T extends object>(overrides: Overrides<T> | undefined, defaults: Readonly<T>): T {
  const defined = Object.entries(overrides ?? {}).filter(([, value]) => value !== undefined);
  return { ...defaults, ...(Object.fromEntries(defined) as Partial<T>) };
}

/**
 * The options of a feature that a prop turns on or off: null when off (`false`), the defaults when on (`true` or
 * undefined), the overrides over the defaults for an object.
 */
export function resolveToggle<T extends object>(
  value: boolean | Overrides<T> | undefined,
  defaults: Readonly<T>,
): null | T {
  if (value === false) return null;
  return withDefaults(value === true ? undefined : value, defaults);
}
