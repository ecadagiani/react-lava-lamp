import type { MovementOptions } from './metaBallMovement.js';

/**
 * How the balls of the 3D scene move by default: in a box of 1.7 × 1.2 × 1.45 units around the origin (its `edges`),
 * which the camera frames. They may leave it a little (`clampToEdges: false`): the edges push them back.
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
 * height), 100 steps a second. The maths also move them on a z axis, never drawn: its values (the z of `center`
 * and `edges`) only bend the path on screen, through the pull, the pushes and the bounces. The size of a ball plays
 * no part: it is 0 in the maths, as the size of a blob is in pixels.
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

/** The defaults of the 3D rendering. */
export type Render3DDefaults = {
  /** The 3D defaults of each ball: its strength is also its size in the movement maths. */
  readonly ball: { readonly strength: number; readonly subtract: number };
  /** The device pixel ratio range of the canvas. */
  readonly dpr: readonly [min: number, max: number];
  readonly lightColor: string;
  readonly parallax: { readonly gyroscope: number; readonly pointer: number };
  /** The size of the marching cubes grid, on a desktop and on a phone or a tablet (by its user agent). */
  readonly resolution: { readonly desktop: number; readonly mobile: number };
  readonly roughness: number;
  readonly shadow: { readonly color: string; readonly opacity: number };
};

/**
 * What the 3D props of `LavaLamp` default to. `parallax` and `shadow` are on by default, with these options;
 * `true` stands for them too.
 */
export const DEFAULT_RENDER_3D: Render3DDefaults = Object.freeze({
  ball: Object.freeze({ strength: 0.4, subtract: 15 }),
  dpr: Object.freeze([1, 1.5] as const),
  lightColor: '#ffffff',
  parallax: Object.freeze({ gyroscope: 1, pointer: 0.1 }),
  resolution: Object.freeze({ desktop: 100, mobile: 60 }),
  roughness: 1,
  shadow: Object.freeze({ color: '#251005', opacity: 0.25 }),
});

/** The defaults of the 2D rendering. */
export type Render2DDefaults = {
  /** The `stdDeviation` of the blur of the goo filter. */
  readonly blur: number;
};

/** What the 2D props of `LavaLamp` and `LavaLamp2D` default to. */
export const DEFAULT_RENDER_2D: Render2DDefaults = Object.freeze({ blur: 10 });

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
